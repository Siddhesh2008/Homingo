import fs from 'node:fs';
import path from 'node:path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export class DocumentParser {
  /**
   * Extracts clean text from uploaded files (PDF, DOCX, TXT, MD)
   */
  public static async extractTextFromFile(filePath: string, originalFilename: string): Promise<string> {
    const ext = path.extname(originalFilename).toLowerCase();

    if (ext === '.pdf') {
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdfParse(dataBuffer);
      return pdfData.text ? pdfData.text.trim() : '';
    }

    if (ext === '.docx' || ext === '.doc') {
      const result = await mammoth.extractRawText({ path: filePath });
      return result.value ? result.value.trim() : '';
    }

    if (ext === '.txt' || ext === '.md' || ext === '.json' || ext === '.csv') {
      return fs.readFileSync(filePath, 'utf-8').trim();
    }

    // Default fallback try to read as utf-8
    try {
      return fs.readFileSync(filePath, 'utf-8').trim();
    } catch (err) {
      throw new Error(`Unsupported document format: ${ext}`);
    }
  }
}
