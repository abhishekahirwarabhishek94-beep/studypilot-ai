import type { ExtractedPage } from "@/types/database";

export const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_PDF_PAGES = 50;
const PDF_MAGIC_HEADER = Buffer.from("%PDF-");

export interface PdfValidationOutcome {
  valid: boolean;
  error?: string;
}

export function validatePdfBuffer(
  buffer: Buffer,
  mimeType: string,
  fileName: string
): PdfValidationOutcome {
  if (!fileName.toLowerCase().endsWith(".pdf")) {
    return { valid: false, error: "File must have a .pdf extension." };
  }

  if (mimeType && mimeType !== "application/pdf") {
    return { valid: false, error: "Invalid MIME type. Expected application/pdf." };
  }

  if (buffer.byteLength === 0) {
    return { valid: false, error: "Uploaded PDF file is empty." };
  }

  if (buffer.byteLength > MAX_PDF_BYTES) {
    return { valid: false, error: "PDF exceeds maximum allowed size of 10 MB." };
  }

  if (buffer.byteLength < PDF_MAGIC_HEADER.length) {
    return { valid: false, error: "File is not a valid PDF document." };
  }

  const header = buffer.subarray(0, PDF_MAGIC_HEADER.length);
  if (!header.equals(PDF_MAGIC_HEADER)) {
    return { valid: false, error: "Invalid PDF signature (%PDF- header missing)." };
  }

  return { valid: true };
}

export function sanitizeFileName(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? "document.pdf";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "document.pdf";
}

/**
 * Extracts text page-by-page from a validated PDF buffer using pdf-parse.
 */
export async function extractPdfPages(
  buffer: Buffer
): Promise<{ pageCount: number; pages: ExtractedPage[] }> {
  const pages: ExtractedPage[] = [];
  let currentPage = 0;

  // Dynamic import keeps pdf-parse isolated to Node.js runtime
  const pdfParseModule = await import("pdf-parse");
  const pdfParse = pdfParseModule.default;

  const data = await pdfParse(buffer, {
    max: MAX_PDF_PAGES + 1,
    pagerender: async (pageData: {
      getTextContent: () => Promise<{ items: Array<{ str?: string }> }>;
    }) => {
      currentPage += 1;
      const textContent = await pageData.getTextContent();
      const pageText = textContent.items
        .map((item) => item.str ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      pages.push({ page: currentPage, text: pageText });
      return pageText;
    },
  });

  const totalPages = data.numpages || pages.length;
  if (totalPages > MAX_PDF_PAGES) {
    throw new Error(`PDF exceeds maximum page limit of ${MAX_PDF_PAGES} pages.`);
  }

  return {
    pageCount: totalPages,
    pages,
  };
}
