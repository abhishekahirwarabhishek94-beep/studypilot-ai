import { describe, expect, it } from "vitest";
import {
  MAX_PDF_BYTES,
  sanitizeFileName,
  validatePdfBuffer,
} from "@/lib/security/pdf-validator";

describe("PDF upload security validator", () => {
  it("accepts a valid PDF buffer with %PDF- signature", () => {
    const buf = Buffer.from("%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF");
    const result = validatePdfBuffer(buf, "application/pdf", "lecture-notes.pdf");
    expect(result.valid).toBe(true);
  });

  it("rejects disguised executables lacking %PDF- magic bytes", () => {
    const fakeExe = Buffer.from("MZ\x90\x00This is not a PDF");
    const result = validatePdfBuffer(fakeExe, "application/pdf", "notes.pdf");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("signature");
  });

  it("rejects non-PDF extensions and oversized buffers", () => {
    const buf = Buffer.from("%PDF-1.4\nhello");
    expect(validatePdfBuffer(buf, "text/plain", "script.sh").valid).toBe(false);

    const huge = Buffer.alloc(MAX_PDF_BYTES + 1);
    huge.write("%PDF-1.4");
    expect(validatePdfBuffer(huge, "application/pdf", "big.pdf").valid).toBe(false);
  });

  it("sanitizes path traversal characters in file names", () => {
    expect(sanitizeFileName("../../etc/passwd.pdf")).toBe("passwd.pdf");
    expect(sanitizeFileName("my notes (final)!.pdf")).toBe("my_notes__final__.pdf");
  });
});
