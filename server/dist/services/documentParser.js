"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentParser = void 0;
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const pdf_parse_1 = __importDefault(require("pdf-parse"));
const mammoth_1 = __importDefault(require("mammoth"));
class DocumentParser {
    /**
     * Extracts clean text from uploaded files (PDF, DOCX, TXT, MD)
     */
    static async extractTextFromFile(filePath, originalFilename) {
        const ext = node_path_1.default.extname(originalFilename).toLowerCase();
        if (ext === '.pdf') {
            const dataBuffer = node_fs_1.default.readFileSync(filePath);
            const pdfData = await (0, pdf_parse_1.default)(dataBuffer);
            return pdfData.text ? pdfData.text.trim() : '';
        }
        if (ext === '.docx' || ext === '.doc') {
            const result = await mammoth_1.default.extractRawText({ path: filePath });
            return result.value ? result.value.trim() : '';
        }
        if (ext === '.txt' || ext === '.md' || ext === '.json' || ext === '.csv') {
            return node_fs_1.default.readFileSync(filePath, 'utf-8').trim();
        }
        // Default fallback try to read as utf-8
        try {
            return node_fs_1.default.readFileSync(filePath, 'utf-8').trim();
        }
        catch (err) {
            throw new Error(`Unsupported document format: ${ext}`);
        }
    }
}
exports.DocumentParser = DocumentParser;
