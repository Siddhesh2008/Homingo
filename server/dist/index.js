"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const db_js_1 = require("./db.js");
const auth_js_1 = __importDefault(require("./routes/auth.js"));
const roadmaps_js_1 = __importDefault(require("./routes/roadmaps.js"));
const learning_js_1 = __importDefault(require("./routes/learning.js"));
const upload_js_1 = __importDefault(require("./routes/upload.js"));
const analytics_js_1 = __importDefault(require("./routes/analytics.js"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// Initialize relational SQLite database
(0, db_js_1.initDatabase)();
app.use((0, cors_1.default)({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express_1.default.json({ limit: '20mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '20mb' }));
// Health Check
app.get('/api/health', (_req, res) => {
    res.json({
        status: 'online',
        platform: 'C3 — A Tutor for Every Learner',
        time: new Date().toISOString(),
        aiEngine: 'Google Gemini Flash'
    });
});
// Mount modular API routes
app.use('/api/auth', auth_js_1.default);
app.use('/api/roadmaps', roadmaps_js_1.default);
app.use('/api/learning', learning_js_1.default);
app.use('/api/upload', upload_js_1.default);
app.use('/api/analytics', analytics_js_1.default);
// Serve client build if available
const clientDistPath = node_path_1.default.resolve(process.cwd(), 'client', 'dist');
if (node_fs_1.default.existsSync(clientDistPath)) {
    app.use(express_1.default.static(clientDistPath));
    app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
            return next();
        }
        res.sendFile(node_path_1.default.join(clientDistPath, 'index.html'));
    });
}
// Error Handling Middleware
app.use((err, _req, res, _next) => {
    console.error('Unhandled Server Error:', err);
    res.status(err.status || 500).json({
        error: err.message || 'An unexpected internal error occurred'
    });
});
app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`  🚀 C3 Tutor Backend API Running on Port ${PORT}`);
    console.log(`  🔗 Health Check: http://localhost:${PORT}/api/health`);
    console.log(`====================================================`);
});
