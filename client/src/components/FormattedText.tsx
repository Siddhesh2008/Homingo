import React from 'react';

// Common symbol and punctuation cleaner
export function cleanPunctuationAndSymbols(raw: string): string {
  if (!raw) return '';

  let text = raw;

  // 1. Fix Mojibake (UTF-8 bytes misread as Windows-1252 / ISO-8859-1)
  const mojibakeMap: Record<string, string> = {
    'â€”': '—',
    'â€“': '–',
    'â€™': "'",
    'â€˜': "'",
    'â€œ': '"',
    'â€': '"',
    'â€¢': '•',
    'â†’': '→',
    'â†': '←',
    'â‡’': '⇒',
    'â‰¥': '≥',
    'â‰¤': '≤',
    'â‰ ': '≠',
    'âˆš': '√',
    'âˆž': '∞',
    'âˆ': '∈',
    'Â ': ' ',
    'Â': '',
    '&nbsp;': ' ',
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&times;': '×',
    '&divide;': '÷',
    '&plusmn;': '±',
    '&le;': '≤',
    '&ge;': '≥',
    '&ne;': '≠',
    '&approx;': '≈'
  };

  for (const [bad, good] of Object.entries(mojibakeMap)) {
    text = text.split(bad).join(good);
  }

  // 2. Convert common LaTeX / Math notation to clean Unicode symbols
  const latexSymbols: [RegExp, string][] = [
    [/\\times\b/g, '×'],
    [/\\cdot\b/g, '·'],
    [/\\div\b/g, '÷'],
    [/\\pm\b/g, '±'],
    [/\\mp\b/g, '∓'],
    [/\\leq?\b/g, '≤'],
    [/\\geq?\b/g, '≥'],
    [/\\neq\b/g, '≠'],
    [/\\approx\b/g, '≈'],
    [/\\equiv\b/g, '≡'],
    [/\\infty\b/g, '∞'],
    [/\\in\b/g, '∈'],
    [/\\notin\b/g, '∉'],
    [/\\subset\b/g, '⊂'],
    [/\\subseteq\b/g, '⊆'],
    [/\\cup\b/g, '∪'],
    [/\\cap\b/g, '∩'],
    [/\\forall\b/g, '∀'],
    [/\\exists\b/g, '∃'],
    [/\\to\b|\\rightarrow\b/g, '→'],
    [/\\leftarrow\b/g, '←'],
    [/\\Rightarrow\b|\\implies\b/g, '⇒'],
    [/\\Leftrightarrow\b|\\iff\b/g, '⇔'],
    [/\\partial\b/g, '∂'],
    [/\\nabla\b/g, '∇'],
    [/\\sum\b/g, '∑'],
    [/\\prod\b/g, '∏'],
    [/\\int\b/g, '∫'],
    // Greek letters
    [/\\alpha\b/g, 'α'],
    [/\\beta\b/g, 'β'],
    [/\\gamma\b/g, 'γ'],
    [/\\delta\b/g, 'δ'],
    [/\\epsilon\b|\\varepsilon\b/g, 'ε'],
    [/\\zeta\b/g, 'ζ'],
    [/\\eta\b/g, 'η'],
    [/\\theta\b/g, 'θ'],
    [/\\lambda\b/g, 'λ'],
    [/\\mu\b/g, 'μ'],
    [/\\nu\b/g, 'ν'],
    [/\\xi\b/g, 'ξ'],
    [/\\pi\b/g, 'π'],
    [/\\rho\b/g, 'ρ'],
    [/\\sigma\b/g, 'σ'],
    [/\\tau\b/g, 'τ'],
    [/\\phi\b|\\varphi\b/g, 'φ'],
    [/\\chi\b/g, 'χ'],
    [/\\psi\b/g, 'ψ'],
    [/\\omega\b/g, 'ω'],
    [/\\Gamma\b/g, 'Γ'],
    [/\\Delta\b/g, 'Δ'],
    [/\\Theta\b/g, 'Θ'],
    [/\\Lambda\b/g, 'Λ'],
    [/\\Sigma\b/g, 'Σ'],
    [/\\Phi\b/g, 'Φ'],
    [/\\Psi\b/g, 'Ψ'],
    [/\\Omega\b/g, 'Ω']
  ];

  for (const [regex, replacement] of latexSymbols) {
    text = text.replace(regex, replacement);
  }

  // Fractions: \frac{a}{b} -> (a / b)
  text = text.replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '($1 / $2)');

  // Square roots: \sqrt{x} -> √(x)
  text = text.replace(/\\sqrt\s*\{([^}]+)\}/g, '√($1)');

  // Text inside math: \text{something} -> something
  text = text.replace(/\\text\s*\{([^}]+)\}/g, '$1');
  text = text.replace(/\\mathbf\s*\{([^}]+)\}/g, '$1');
  text = text.replace(/\\mathit\s*\{([^}]+)\}/g, '$1');
  text = text.replace(/\\mathrm\s*\{([^}]+)\}/g, '$1');

  // Common superscripts
  const superscripts: Record<string, string> = {
    '^0': '⁰', '^1': '¹', '^2': '²', '^3': '³', '^4': '⁴',
    '^5': '⁵', '^6': '⁶', '^7': '⁷', '^8': '⁸', '^9': '⁹',
    '^+': '⁺', '^-': '⁻', '^n': 'ⁿ', '^x': 'ˣ', '^t': 'ᵗ', '^T': 'ᵀ'
  };
  for (const [sup, glyph] of Object.entries(superscripts)) {
    text = text.split(sup).join(glyph);
  }

  // Common subscripts
  const subscripts: Record<string, string> = {
    '_0': '₀', '_1': '₁', '_2': '₂', '_3': '₃', '_4': '₄',
    '_5': '₅', '_6': '₆', '_7': '₇', '_8': '₈', '_9': '₉',
    '_i': 'ᵢ', '_j': 'ⱼ', '_k': 'ₖ', '_n': 'ₙ', '_x': 'ₓ'
  };
  for (const [sub, glyph] of Object.entries(subscripts)) {
    text = text.split(sub).join(glyph);
  }

  // Remove surrounding math dollar signs: $x + y = z$ -> x + y = z
  text = text.replace(/\$\$([^$]+)\$\$/g, '$1');
  text = text.replace(/\$([^$]+)\$/g, '$1');

  // Clean trailing backslashes or unmatched escape symbols
  text = text.replace(/\\([^\w\s])/g, '$1');

  return text;
}

interface FormattedTextProps {
  content: string;
  className?: string;
  inline?: boolean;
}

export const FormattedText: React.FC<FormattedTextProps> = ({
  content,
  className = '',
  inline = false
}) => {
  if (!content) return null;

  const cleaned = cleanPunctuationAndSymbols(content);

  if (inline) {
    return <span className={`inline-text ${className}`}>{renderInlineFormatting(cleaned)}</span>;
  }

  // Parse multi-line blocks: code blocks, headings, lists, paragraphs
  const lines = cleaned.split('\n');
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLang = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code block fences
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        // End of code block
        elements.push(
          <div key={`code-${i}`} className="my-3 rounded-xl overflow-hidden bg-slate-900 border border-slate-800 text-slate-100 font-mono text-xs">
            {codeLang && (
              <div className="px-4 py-1.5 bg-slate-800/80 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700/50">
                {codeLang}
              </div>
            )}
            <pre className="p-4 overflow-x-auto leading-relaxed">
              <code>{codeBuffer.join('\n')}</code>
            </pre>
          </div>
        );
        codeBuffer = [];
        codeLang = '';
        inCodeBlock = false;
      } else {
        // Start of code block
        inCodeBlock = true;
        codeLang = line.trim().replace(/^```/, '').trim();
        codeBuffer = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(line);
      continue;
    }

    const trimmed = line.trim();

    // Empty lines
    if (!trimmed) {
      elements.push(<div key={`sp-${i}`} className="h-2" />);
      continue;
    }

    // Headings
    if (trimmed.startsWith('#### ')) {
      elements.push(
        <h4 key={`h4-${i}`} className="text-sm font-extrabold text-slate-900 dark:text-white mt-4 mb-1">
          {renderInlineFormatting(trimmed.substring(5))}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith('### ')) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-base font-black text-slate-900 dark:text-white mt-5 mb-2 flex items-center gap-2">
          <span className="w-1.5 h-4 bg-brand-500 rounded-full inline-block" />
          {renderInlineFormatting(trimmed.substring(4))}
        </h3>
      );
      continue;
    }

    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const headingText = trimmed.replace(/^#+\s*/, '');
      elements.push(
        <h2 key={`h2-${i}`} className="text-lg font-black text-slate-900 dark:text-white mt-6 mb-2">
          {renderInlineFormatting(headingText)}
        </h2>
      );
      continue;
    }

    // Bullet points
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      const bulletText = trimmed.replace(/^[-*•]\s+/, '');
      elements.push(
        <div key={`li-${i}`} className="flex items-start gap-2.5 my-1.5 pl-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 mt-2 shrink-0" />
          <span className="flex-1">{renderInlineFormatting(bulletText)}</span>
        </div>
      );
      continue;
    }

    // Numbered lists: 1. Item
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      elements.push(
        <div key={`num-${i}`} className="flex items-start gap-2.5 my-1.5 pl-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[10px] shrink-0 mt-0.5">
            {numMatch[1]}
          </span>
          <span className="flex-1">{renderInlineFormatting(numMatch[2])}</span>
        </div>
      );
      continue;
    }

    // Regular paragraph
    elements.push(
      <p key={`p-${i}`} className="my-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
        {renderInlineFormatting(line)}
      </p>
    );
  }

  return <div className={`formatted-content space-y-1 ${className}`}>{elements}</div>;
};

// Helper to parse inline Markdown (bold, italic, code pills)
function renderInlineFormatting(text: string): React.ReactNode {
  if (!text) return null;

  // Split by code pills first: `code`
  const codeParts = text.split(/(`[^`]+`)/g);

  return codeParts.map((part, pIdx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      const code = part.slice(1, -1);
      return (
        <code key={pIdx} className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-brand-600 dark:text-brand-400 font-semibold">
          {code}
        </code>
      );
    }

    // Process bold (**text** or __text__) and italic (*text* or _text_)
    const formattedParts: React.ReactNode[] = [];
    // Tokenize bold and italic
    const tokenRegex = /(\*\*[^*]+\*\*|__[^_]+__|(?<!\*)\*[^*]+(?!\*)|(?<!_)_[^_]+(?!_))/g;
    const tokens = part.split(tokenRegex);

    for (let t = 0; t < tokens.length; t++) {
      const token = tokens[t];
      if (!token) continue;

      if ((token.startsWith('**') && token.endsWith('**') && token.length > 4) ||
          (token.startsWith('__') && token.endsWith('__') && token.length > 4)) {
        formattedParts.push(
          <strong key={`${pIdx}-${t}`} className="font-extrabold text-slate-900 dark:text-white">
            {token.slice(2, -2)}
          </strong>
        );
      } else if ((token.startsWith('*') && token.endsWith('*') && token.length > 2) ||
                 (token.startsWith('_') && token.endsWith('_') && token.length > 2)) {
        formattedParts.push(
          <em key={`${pIdx}-${t}`} className="italic text-slate-800 dark:text-slate-200">
            {token.slice(1, -1)}
          </em>
        );
      } else {
        formattedParts.push(token);
      }
    }

    return <React.Fragment key={pIdx}>{formattedParts}</React.Fragment>;
  });
}
