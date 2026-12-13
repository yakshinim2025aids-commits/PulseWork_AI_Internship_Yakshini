import fs from "fs/promises";
import path from "path";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

export async function extractTextFromFile(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  if (extension === ".txt") {
    return await fs.readFile(filePath, "utf-8");
  }

  if (extension === ".docx") {
    const result = await mammoth.extractRawText({
      path: filePath,
    });

    return result.value;
  }

  if (extension === ".pdf") {
    const buffer = await fs.readFile(filePath);

    const parser = new PDFParse({ data: buffer });

    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy();
    }
  }

  throw new Error(
    "Unsupported document type. Please upload a PDF, DOCX, or TXT file."
  );
}