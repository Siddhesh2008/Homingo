import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  Sparkles, 
  ArrowRight, 
  AlertCircle, 
  Calendar, 
  Clock,
  Layers
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface UploadMaterialProps {
  onRoadmapGenerated: (roadmapId: string) => void;
}

export const UploadMaterial: React.FC<UploadMaterialProps> = ({ onRoadmapGenerated }) => {
  const { refreshUserData } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [analyzedData, setAnalyzedData] = useState<{
    materialId: string;
    filename: string;
    fileSize: number;
    wordCount: number;
    detectedSubject: string;
    summary: string;
    previewText: string;
  } | null>(null);

  // Roadmap Configuration
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [dailyMinutes, setDailyMinutes] = useState(30);
  const [subjectTitle, setSubjectTitle] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (file: File) => {
    setSelectedFile(file);
    setError('');
    setUploading(true);

    try {
      const res = await api.uploadMaterial(file);
      setAnalyzedData(res);
      setSubjectTitle(res.detectedSubject || file.name.replace(/\.[^/.]+$/, ''));
    } catch (err: any) {
      setError(err.message || 'Failed to process document');
      setSelectedFile(null);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleGenerateRoadmap = async () => {
    if (!analyzedData) return;
    setGenerating(true);
    setError('');

    try {
      const res = await api.createRoadmap({
        subject: subjectTitle.trim() || analyzedData.detectedSubject,
        deadline_date: deadline,
        daily_study_minutes: dailyMinutes,
        source_material_id: analyzedData.materialId,
      });

      await refreshUserData();
      onRoadmapGenerated(res.roadmapId);
    } catch (err: any) {
      setError(err.message || 'Failed to generate curriculum from document');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Upload Educational Material
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Upload lecture notes, textbooks, study guides, or syllabus documents (PDF, DOCX, TXT). Gemini transforms them into an interactive mastery curriculum.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!analyzedData ? (
        /* Dropzone Card */
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`p-10 sm:p-16 rounded-3xl border-2 border-dashed transition-all cursor-pointer text-center flex flex-col items-center justify-center gap-4 ${
            dragOver
              ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30 scale-[1.01]'
              : 'border-slate-300 dark:border-slate-700 hover:border-brand-400 bg-white dark:bg-slate-900'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".pdf,.docx,.doc,.txt,.md"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFileChange(e.target.files[0]);
              }
            }}
          />

          <div className="w-16 h-16 rounded-3xl bg-brand-50 dark:bg-brand-950/60 text-brand-500 flex items-center justify-center shadow-sm">
            {uploading ? (
              <Sparkles className="w-8 h-8 animate-spin" />
            ) : (
              <UploadCloud className="w-8 h-8" />
            )}
          </div>

          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {uploading ? 'Extracting Text & Analyzing with Gemini...' : 'Click to upload or drag and drop'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Supports PDF, DOCX, TXT, and Markdown files (up to 25 MB)
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-semibold">
            <FileText className="w-3.5 h-3.5" />
            <span>AI will automatically detect topics & prerequisites</span>
          </div>
        </div>
      ) : (
        /* Analysis Review & Confirmation Card */
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md space-y-6">
          <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Document Analyzed Successfully
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {analyzedData.filename} • {Math.round(analyzedData.fileSize / 1024)} KB • ~{analyzedData.wordCount} words
                </p>
              </div>
            </div>

            <button
              onClick={() => { setAnalyzedData(null); setSelectedFile(null); }}
              className="text-xs font-bold text-slate-500 hover:text-rose-600 transition-colors"
            >
              Upload Different File
            </button>
          </div>

          {/* AI Summary Box */}
          <div className="p-4 rounded-2xl bg-brand-50/50 dark:bg-brand-950/20 border border-brand-200/50 dark:border-brand-900/40 space-y-2">
            <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300">
              <Sparkles className="w-4 h-4" />
              <span className="text-xs font-extrabold uppercase tracking-wide">
                Gemini Document Intelligence Overview
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {analyzedData.summary}
            </p>
          </div>

          {/* Roadmap Configuration Fields */}
          <div className="space-y-4 pt-2">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-500" />
              Configure Your Learning Roadmap
            </h4>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Subject Title
              </label>
              <input
                type="text"
                value={subjectTitle}
                onChange={(e) => setSubjectTitle(e.target.value)}
                placeholder="e.g. Molecular Biology Chapter 4"
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-brand-500" />
                  Target Deadline
                </label>
                <input
                  type="date"
                  value={deadline}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-brand-500" />
                  Daily Available Study Time
                </label>
                <select
                  value={dailyMinutes}
                  onChange={(e) => setDailyMinutes(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                >
                  <option value={15}>15 minutes (Casual)</option>
                  <option value={30}>30 minutes (Balanced)</option>
                  <option value={45}>45 minutes (Focused)</option>
                  <option value={60}>60 minutes (Intensive)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Document Preview excerpt */}
          <div className="pt-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
              Extracted Text Preview
            </span>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 font-mono leading-relaxed line-clamp-4">
              {analyzedData.previewText}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button
              onClick={handleGenerateRoadmap}
              disabled={generating}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-brand-600 to-duo-green hover:opacity-95 text-white font-extrabold text-sm shadow-md shadow-brand-500/25 flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  Generating Structured Roadmap...
                </>
              ) : (
                <>
                  <span>Create Interactive Roadmap</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
