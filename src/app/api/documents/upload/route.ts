import { randomUUID } from "node:crypto";
import { apiError, apiSuccess, requireAuthContext } from "@/lib/api/helpers";
import {
  extractPdfPages,
  sanitizeFileName,
  validatePdfBuffer,
} from "@/lib/security/pdf-validator";
import { TIER_LIMITS } from "@/lib/security/quotas";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuthContext();
  if (!auth.ok) return auth.response;

  if (!TIER_LIMITS[auth.planTier].allowPdfQa) {
    return apiError(
      "PDF Upload & Question Answering is a Premium feature. Please upgrade your plan.",
      403
    );
  }

  const burst = checkRateLimit(`pdf-upload:${auth.user.id}`, 5, 60_000);
  if (!burst.allowed) {
    return apiError("Upload rate limit exceeded. Please wait a minute.", 429);
  }

  const { count } = await auth.supabase
    .from("documents")
    .select("*", { count: "exact", head: true })
    .eq("user_id", auth.user.id);

  const maxDocs = TIER_LIMITS[auth.planTier].maxStoredPdfs;
  if ((count ?? 0) >= maxDocs) {
    return apiError(
      `Document storage limit (${maxDocs}) reached. Delete older PDFs to upload more.`,
      403
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return apiError("Invalid multipart form upload.", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return apiError("No PDF file provided under field 'file'.", 400);
  }

  const safeName = sanitizeFileName(file.name);
  const buffer = Buffer.from(await file.arrayBuffer());

  const validation = validatePdfBuffer(buffer, file.type, safeName);
  if (!validation.valid) {
    return apiError(validation.error ?? "Invalid PDF file.", 400);
  }

  let extracted: { pageCount: number; pages: { page: number; text: string }[] };
  try {
    extracted = await extractPdfPages(buffer);
  } catch (err) {
    return apiError(
      err instanceof Error ? err.message : "Failed to extract text from PDF.",
      400
    );
  }

  const docId = randomUUID();
  const storagePath = `${auth.user.id}/${docId}.pdf`;

  const { error: uploadErr } = await auth.supabase.storage
    .from("user-pdfs")
    .upload(storagePath, buffer, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (uploadErr) {
    return apiError(`Storage upload failed: ${uploadErr.message}`, 500);
  }

  const { data: doc, error: dbErr } = await auth.supabase
    .from("documents")
    .insert({
      id: docId,
      user_id: auth.user.id,
      file_name: safeName,
      storage_path: storagePath,
      file_size_bytes: buffer.byteLength,
      mime_type: "application/pdf",
      page_count: extracted.pageCount,
      extracted_pages: extracted.pages,
      extraction_status: "ready",
    })
    .select("id, file_name, file_size_bytes, page_count, extraction_status, created_at")
    .single();

  if (dbErr) {
    await auth.supabase.storage.from("user-pdfs").remove([storagePath]);
    return apiError(dbErr.message, 500);
  }

  return apiSuccess({ document: doc }, 201);
}
