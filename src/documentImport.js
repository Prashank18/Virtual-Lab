import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export async function extractPracticalDocument(file) {
  if (!file) throw new Error("Choose a document first.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("This document is larger than the 15 MB upload limit.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "txt" || extension === "md") return (await file.text()).slice(0, 18000);
  if (extension === "docx") {
    const mammothModule = await import("mammoth/mammoth.browser.js");
    const mammoth = mammothModule.default ?? mammothModule;
    const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value.slice(0, 18000);
  }
  if (extension === "pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 30); pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => `${item.str}${item.hasEOL ? "\n" : " "}`).join("").replace(/[ \t]+\n/g, "\n"));
      if (pages.join("\n").length >= 18000) break;
    }
    const text = pages.join("\n").slice(0, 18000);
    if (!text.trim()) throw new Error("No selectable PDF text was found. Scanned-image PDFs need OCR and are not supported yet.");
    return text;
  }
  throw new Error("Supported formats are PDF, DOCX, TXT, and Markdown.");
}
