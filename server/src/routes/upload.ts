import { Router, Response } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { db } from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { DocumentParser } from '../services/documentParser.js';
import { GeminiService } from '../services/gemini.js';

const router = Router();

// Ensure upload directory exists
const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max limit
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowed = ['.pdf', '.docx', '.doc', '.txt', '.md'];
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, DOCX, TXT, and Markdown files are supported'));
    }
  }
});

router.post('/', authMiddleware, upload.single('file'), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const { path: filePath, originalname, size, mimetype } = req.file;

    // 1. Extract text
    const extractedText = await DocumentParser.extractTextFromFile(filePath, originalname);
    if (!extractedText || extractedText.length < 20) {
      // Clean up file
      try { fs.unlinkSync(filePath); } catch (e) {}
      return res.status(400).json({ error: 'Could not extract readable text from document or document is empty' });
    }

    // 2. Quick AI summary and subject extraction with Gemini
    const wordCount = extractedText.split(/\s+/).length;
    let detectedSubject = path.basename(originalname, path.extname(originalname)).replace(/[-_]/g, ' ');
    let summary = `Educational material with ~${wordCount} words covering ${detectedSubject}.`;

    try {
      const summaryPrompt = `Analyze the beginning of this educational document and output valid JSON:
{
  "detected_subject": "Precise concise subject name (e.g. Linear Algebra, Cellular Biology, Macroeconomics)",
  "summary": "2-3 sentence overview of what the document covers and its core focus areas"
}
DOCUMENT EXCERPT:
${extractedText.slice(0, 4000)}`;

      const sysPrompt = 'You are an educational document analyzer. Return ONLY JSON.';
      const geminiRes = await GeminiService.callGemini(summaryPrompt, sysPrompt, userId, true);
      const parsed = JSON.parse(geminiRes);
      if (parsed.detected_subject) detectedSubject = parsed.detected_subject;
      if (parsed.summary) summary = parsed.summary;
    } catch (err) {
      console.warn('Document AI analysis fallback used:', err);
    }

    // 3. Save into uploaded_materials
    const materialId = `mat_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    db.prepare(`
      INSERT INTO uploaded_materials (
        id, user_id, original_filename, file_type, file_size, extracted_text, summary
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(materialId, userId, originalname, mimetype || path.extname(originalname), size, extractedText, summary);

    // Clean up temporary disk file now that text is stored safely in SQLite
    try { fs.unlinkSync(filePath); } catch (e) {}

    return res.status(201).json({
      materialId,
      filename: originalname,
      fileSize: size,
      wordCount,
      detectedSubject,
      summary,
      previewText: extractedText.slice(0, 600) + (extractedText.length > 600 ? '...' : '')
    });
  } catch (err: any) {
    console.error('File upload error:', err);
    return res.status(500).json({ error: err.message || 'Error processing uploaded file' });
  }
});

export default router;
