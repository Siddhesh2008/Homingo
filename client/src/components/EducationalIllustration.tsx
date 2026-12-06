import React, { useState } from 'react';
import { Sparkles, Maximize2, Compass, Layers, Info } from 'lucide-react';

interface EducationalIllustrationProps {
  topicTitle: string;
  conceptSummary: string;
  className?: string;
}

export const EducationalIllustration: React.FC<EducationalIllustrationProps> = ({
  topicTitle,
  conceptSummary,
  className = ''
}) => {
  const [activeTab, setActiveTab] = useState<'diagram' | 'visual'>('diagram');

  const titleLower = topicTitle.toLowerCase();
  const summaryLower = conceptSummary.toLowerCase();

  // Determine the best visual type based on topic keywords
  const isVectorOrMath = titleLower.includes('vector') || titleLower.includes('matrix') || titleLower.includes('linear algebra') || titleLower.includes('eigen') || titleLower.includes('scalar');
  const isNeuralOrML = titleLower.includes('neural') || titleLower.includes('machine learning') || titleLower.includes('ai') || titleLower.includes('regression') || titleLower.includes('network');
  const isCalculusOrPhysics = titleLower.includes('calculus') || titleLower.includes('derivative') || titleLower.includes('integral') || titleLower.includes('physics') || titleLower.includes('force');

  // Curated high quality educational photography/diagram imagery
  const getSubjectPhotoUrl = () => {
    if (isVectorOrMath) {
      return 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1000&q=80'; // Geometric mathematical visualization
    }
    if (isNeuralOrML) {
      return 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1000&q=80'; // Neural AI nodes
    }
    if (isCalculusOrPhysics) {
      return 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1000&q=80'; // Mathematical physics curves
    }
    return 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1000&q=80'; // Science network abstract
  };

  return (
    <div className={`rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm ${className}`}>
      {/* Header bar */}
      <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/40">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-brand-500" />
          <span className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
            Interactive Concept Visualizer
          </span>
        </div>

        <div className="flex rounded-xl bg-slate-200/70 dark:bg-slate-700/60 p-0.5">
          <button
            type="button"
            onClick={() => setActiveTab('diagram')}
            className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all ${
              activeTab === 'diagram'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            Schematic Diagram
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('visual')}
            className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all ${
              activeTab === 'visual'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            Educational Image
          </button>
        </div>
      </div>

      {/* Diagram View */}
      {activeTab === 'diagram' ? (
        <div className="p-6 bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950 flex flex-col items-center justify-center">
          {/* Mathematical / Vector Diagram */}
          {isVectorOrMath && (
            <div className="w-full max-w-lg aspect-video relative flex items-center justify-center">
              <svg viewBox="0 0 400 240" className="w-full h-full drop-shadow-md">
                <defs>
                  <linearGradient id="vectorGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#22c55e" />
                    <stop offset="100%" stopColor="#16a34a" />
                  </linearGradient>
                  <linearGradient id="vectorGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#8b5cf6" />
                  </linearGradient>
                  <linearGradient id="sumGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#ea580c" />
                  </linearGradient>
                  <marker id="arrowGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#22c55e" />
                  </marker>
                  <marker id="arrowIndigo" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#6366f1" />
                  </marker>
                  <marker id="arrowGold" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                  </marker>
                </defs>

                {/* Coordinate Grid Lines */}
                <g stroke="#94a3b8" strokeWidth="0.5" strokeOpacity="0.25">
                  {[40, 80, 120, 160, 200, 240, 280, 320, 360].map(x => (
                    <line key={`gx-${x}`} x1={x} y1="20" x2={x} y2="220" />
                  ))}
                  {[40, 80, 120, 160, 200].map(y => (
                    <line key={`gy-${y}`} x1="20" y1={y} x2="380" y2={y} />
                  ))}
                </g>

                {/* Axes */}
                <line x1="40" y1="200" x2="370" y2="200" stroke="#64748b" strokeWidth="1.5" markerEnd="url(#arrowGreen)" />
                <line x1="60" y1="220" x2="60" y2="30" stroke="#64748b" strokeWidth="1.5" markerEnd="url(#arrowGreen)" />
                <text x="365" y="215" fill="#64748b" fontSize="11" fontWeight="bold">X Axis</text>
                <text x="45" y="35" fill="#64748b" fontSize="11" fontWeight="bold">Y Axis</text>

                {/* Vector U */}
                <line x1="60" y1="200" x2="200" y2="120" stroke="url(#vectorGrad1)" strokeWidth="3.5" markerEnd="url(#arrowGreen)" />
                <text x="120" y="145" fill="#16a34a" fontSize="12" fontWeight="bold">Vector u</text>

                {/* Vector V */}
                <line x1="200" y1="120" x2="310" y2="60" stroke="url(#vectorGrad2)" strokeWidth="3.5" markerEnd="url(#arrowIndigo)" />
                <text x="265" y="80" fill="#6366f1" fontSize="12" fontWeight="bold">Vector v</text>

                {/* Vector Sum (u + v) */}
                <line x1="60" y1="200" x2="310" y2="60" stroke="url(#sumGrad)" strokeWidth="2.5" strokeDasharray="4,4" markerEnd="url(#arrowGold)" />
                <text x="170" y="115" fill="#f59e0b" fontSize="12" fontWeight="extrabold">u + v (Resultant)</text>

                {/* Origin Marker */}
                <circle cx="60" cy="200" r="4" fill="#64748b" />
                <text x="48" y="215" fill="#64748b" fontSize="10" fontWeight="bold">O (0,0)</text>
              </svg>
            </div>
          )}

          {/* Machine Learning / Neural Diagram */}
          {isNeuralOrML && (
            <div className="w-full max-w-lg aspect-video relative flex items-center justify-center">
              <svg viewBox="0 0 400 220" className="w-full h-full drop-shadow-md">
                <defs>
                  <linearGradient id="nodeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#1d4ed8" />
                  </linearGradient>
                </defs>
                {/* Connecting lines */}
                {[50, 110, 170].map(y1 => (
                  [40, 90, 140, 190].map(y2 => (
                    <line key={`c-${y1}-${y2}`} x1="80" y1={y1} x2="200" y2={y2} stroke="#cbd5e1" strokeWidth="1" strokeOpacity="0.4" />
                  ))
                ))}
                {[40, 90, 140, 190].map(y1 => (
                  [80, 140].map(y2 => (
                    <line key={`c2-${y1}-${y2}`} x1="200" y1={y1} x2="320" y2={y2} stroke="#cbd5e1" strokeWidth="1" strokeOpacity="0.4" />
                  ))
                ))}
                {/* Input Layer */}
                {[50, 110, 170].map((y, idx) => (
                  <g key={`in-${y}`}>
                    <circle cx="80" cy={y} r="14" fill="#22c55e" />
                    <text x="80" y={y + 4} textAnchor="middle" fill="white" fontSize="9" fontWeight="bold">x{idx + 1}</text>
                  </g>
                ))}
                {/* Hidden Layer */}
                {[40, 90, 140, 190].map((y, idx) => (
                  <g key={`hid-${y}`}>
                    <circle cx="200" cy={y} r="14" fill="#6366f1" />
                    <text x="200" y={y + 4} textAnchor="middle" fill="white" fontSize="9" fontWeight="bold">h{idx + 1}</text>
                  </g>
                ))}
                {/* Output Layer */}
                {[80, 140].map((y, idx) => (
                  <g key={`out-${y}`}>
                    <circle cx="320" cy={y} r="14" fill="#f59e0b" />
                    <text x="320" y={y + 4} textAnchor="middle" fill="white" fontSize="9" fontWeight="bold">y{idx + 1}</text>
                  </g>
                ))}
                {/* Column Labels */}
                <text x="80" y="210" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="bold">Input Features</text>
                <text x="200" y="210" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="bold">Hidden Representation</text>
                <text x="320" y="210" textAnchor="middle" fill="#64748b" fontSize="10" fontWeight="bold">Prediction Output</text>
              </svg>
            </div>
          )}

          {/* General Concept Relationship Flowchart */}
          {!isVectorOrMath && !isNeuralOrML && (
            <div className="w-full max-w-lg aspect-video relative flex items-center justify-center">
              <svg viewBox="0 0 400 200" className="w-full h-full drop-shadow-md">
                {/* Box 1: Core Axiom */}
                <rect x="30" y="70" width="95" height="55" rx="12" fill="#dcfce7" stroke="#22c55e" strokeWidth="2" />
                <text x="77" y="95" textAnchor="middle" fill="#15803d" fontSize="10" fontWeight="extrabold">Fundamental</text>
                <text x="77" y="110" textAnchor="middle" fill="#15803d" fontSize="9">Premise</text>

                {/* Arrow 1 */}
                <path d="M 125 97 L 160 97" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#arrowGreen)" />

                {/* Box 2: Transformation Rule */}
                <rect x="165" y="70" width="100" height="55" rx="12" fill="#e0e7ff" stroke="#6366f1" strokeWidth="2" />
                <text x="215" y="95" textAnchor="middle" fill="#4338ca" fontSize="10" fontWeight="extrabold">Transformation</text>
                <text x="215" y="110" textAnchor="middle" fill="#4338ca" fontSize="9">Mechanic</text>

                {/* Arrow 2 */}
                <path d="M 265 97 L 300 97" stroke="#94a3b8" strokeWidth="2" markerEnd="url(#arrowGreen)" />

                {/* Box 3: Mastered Result */}
                <rect x="305" y="70" width="85" height="55" rx="12" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2" />
                <text x="347" y="95" textAnchor="middle" fill="#b45309" fontSize="10" fontWeight="extrabold">Expected</text>
                <text x="347" y="110" textAnchor="middle" fill="#b45309" fontSize="9">Outcome</text>

                {/* Feedback loop arrow */}
                <path d="M 347 125 C 347 170, 77 170, 77 125" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3,3" />
                <text x="212" y="180" textAnchor="middle" fill="#94a3b8" fontSize="9" fontWeight="bold">Iterative Mastery & Feedback</text>
              </svg>
            </div>
          )}

          <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 mt-2 font-medium">
            Figure 1.1: Intuitive visual mapping of <span className="font-semibold text-slate-700 dark:text-slate-300">{topicTitle}</span>
          </p>
        </div>
      ) : (
        /* Curated Educational Visual Image View */
        <div className="relative aspect-video max-h-72 overflow-hidden bg-slate-900">
          <img
            src={getSubjectPhotoUrl()}
            alt={topicTitle}
            className="w-full h-full object-cover opacity-90 transition-transform duration-500 hover:scale-105"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-5 text-white">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-brand-400">
              Visual Conceptual Illustration
            </span>
            <h4 className="font-bold text-sm sm:text-base leading-snug drop-shadow-sm">
              {topicTitle} in Applied Systems
            </h4>
          </div>
        </div>
      )}
    </div>
  );
};
