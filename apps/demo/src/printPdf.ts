import type { PdfExportRequest, PdfExportResult } from "@nox/ext-pdf/types";

/** Opens the browser's print dialog on the document the desktop app would save, to save it as a PDF. */
export async function printPdf({ html }: PdfExportRequest): Promise<PdfExportResult> {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:100%;width:1px;height:1px;border:0;visibility:hidden";
  frame.srcdoc = html;
  await new Promise((resolve) => {
    frame.onload = resolve;
    document.body.append(frame);
  });
  const page = frame.contentWindow!;
  await page.document.fonts.ready;
  page.addEventListener("afterprint", () => setTimeout(() => frame.remove()));
  page.focus();
  page.print();
  // The print dialog doesn't say whether a file was saved, so the app shouldn't announce one.
  return { canceled: true };
}
