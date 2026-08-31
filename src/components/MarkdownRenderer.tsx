import React from 'react';
import katex from 'katex';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Safely render LaTeX string using KaTeX.
 * Handles displayMode and graceful fallback on malformed input without throwing.
 */
export function renderLatexSafely(latex: string, displayMode = false): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      output: 'html',
    });
  } catch {
    return `<span class="katex-fallback font-data-mono text-xs text-secondary">[Math: ${escapeHtml(latex)}]</span>`;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  if (!content) return null;

  // Pre-process common symbol shorthand if not in math mode
  const cleanContent = content
    .replace(/\$\\rightarrow\$/g, '→')
    .replace(/\\rightarrow/g, '→')
    .replace(/\$\\leftarrow\$/g, '←')
    .replace(/\\leftarrow/g, '←')
    .replace(/\$\\leftrightarrow\$/g, '↔')
    .replace(/\\leftrightarrow/g, '↔');

  const renderInline = (text: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    let current = text;
    let keyIdx = 0;

    // Matches:
    // 1. Display math $$...$$
    // 2. Inline math $...$
    // 3. Inline math \(...\)
    // 4. Standalone LaTeX: \frac{...}{...}, \sqrt{...}, \sqrt[...]{...}
    // 5. Inline code `...`
    // 6. Bold **...** or __...__
    // 7. Italic *...* or _..._
    const regex = /(\$\$[^\$]+\$\$|\$[^\$\n]+\$|\\\([^\)]+\\\)|\\frac\{[^{}]*\}\{[^{}]*\}|\\sqrt(?:\[[^\]]*\])?\{[^{}]*\}|`[^`]+`|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/g;
    let match: RegExpExecArray | null;
    let lastIndex = 0;

    while ((match = regex.exec(current)) !== null) {
      if (match.index > lastIndex) {
        parts.push(current.substring(lastIndex, match.index));
      }

      const raw = match[0];

      if (raw.startsWith('$$') && raw.endsWith('$$')) {
        // Display math
        const tex = raw.slice(2, -2).trim();
        const html = renderLatexSafely(tex, true);
        parts.push(
          <span
            key={`math-disp-${keyIdx++}`}
            className="katex-display-inline my-1 block overflow-x-auto text-center"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } else if (raw.startsWith('$') && raw.endsWith('$')) {
        // Inline math
        const tex = raw.slice(1, -1).trim();
        const html = renderLatexSafely(tex, false);
        parts.push(
          <span
            key={`math-inline-${keyIdx++}`}
            className="katex-inline inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } else if (raw.startsWith('\\(') && raw.endsWith('\\)')) {
        // \( ... \) inline math
        const tex = raw.slice(2, -2).trim();
        const html = renderLatexSafely(tex, false);
        parts.push(
          <span
            key={`math-paren-${keyIdx++}`}
            className="katex-inline inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } else if (raw.startsWith('\\frac') || raw.startsWith('\\sqrt')) {
        // Standalone formula
        const html = renderLatexSafely(raw, false);
        parts.push(
          <span
            key={`math-standalone-${keyIdx++}`}
            className="katex-inline inline-block align-middle"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } else if (raw.startsWith('`') && raw.endsWith('`')) {
        // Inline code
        parts.push(
          <code
            key={`code-${keyIdx++}`}
            className="px-1.5 py-0.5 bg-surface-container text-on-surface font-data-mono text-[0.9em] rounded border border-surface-border font-semibold"
          >
            {raw.slice(1, -1)}
          </code>
        );
      } else if ((raw.startsWith('**') && raw.endsWith('**')) || (raw.startsWith('__') && raw.endsWith('__'))) {
        // Bold
        parts.push(
          <strong key={`bold-${keyIdx++}`} className="font-bold text-on-surface">
            {raw.slice(2, -2)}
          </strong>
        );
      } else if ((raw.startsWith('*') && raw.endsWith('*')) || (raw.startsWith('_') && raw.endsWith('_'))) {
        // Italic
        parts.push(
          <em key={`italic-${keyIdx++}`} className="italic text-on-surface">
            {raw.slice(1, -1)}
          </em>
        );
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < current.length) {
      parts.push(current.substring(lastIndex));
    }

    return parts.length > 0 ? parts : [text];
  };

  const lines = cleanContent.split('\n');
  const elements: React.ReactNode[] = [];
  let currentList: { type: 'ul' | 'ol'; items: React.ReactNode[] } | null = null;
  let elementKey = 0;

  const flushList = () => {
    if (!currentList) return;
    if (currentList.type === 'ul') {
      elements.push(
        <ul key={`list-${elementKey++}`} className="list-disc pl-5 space-y-1 my-1.5">
          {currentList.items.map((it, idx) => (
            <li key={idx} className="leading-relaxed">{it}</li>
          ))}
        </ul>
      );
    } else {
      elements.push(
        <ol key={`list-${elementKey++}`} className="list-decimal pl-5 space-y-1 my-1.5">
          {currentList.items.map((it, idx) => (
            <li key={idx} className="leading-relaxed">{it}</li>
          ))}
        </ol>
      );
    }
    currentList = null;
  };

  lines.forEach((line) => {
    const trimmed = line.trim();

    if (!trimmed) {
      flushList();
      elements.push(<div key={`spacer-${elementKey++}`} className="h-1.5" />);
      return;
    }

    // Display Math Block \[ ... \]
    if (trimmed.startsWith('\\[') && trimmed.endsWith('\\]')) {
      flushList();
      const tex = trimmed.slice(2, -2).trim();
      const html = renderLatexSafely(tex, true);
      elements.push(
        <div
          key={`math-block-${elementKey++}`}
          className="my-3 text-center overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
      return;
    }

    // Display Math Block $$ ... $$
    if (trimmed.startsWith('$$') && trimmed.endsWith('$$') && trimmed.length > 4) {
      flushList();
      const tex = trimmed.slice(2, -2).trim();
      const html = renderLatexSafely(tex, true);
      elements.push(
        <div
          key={`math-block-dollar-${elementKey++}`}
          className="my-3 text-center overflow-x-auto"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
      return;
    }

    // Horizontal Rule ---
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      flushList();
      elements.push(<hr key={`hr-${elementKey++}`} className="border-t border-surface-border my-2.5" />);
      return;
    }

    // Headings
    if (trimmed.startsWith('#### ')) {
      flushList();
      elements.push(
        <h4 key={`h4-${elementKey++}`} className="font-headline-sm text-[0.9em] font-bold text-on-surface mt-2.5 mb-1 uppercase tracking-wider font-label-caps">
          {renderInline(trimmed.substring(5))}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith('### ')) {
      flushList();
      elements.push(
        <h3 key={`h3-${elementKey++}`} className="font-headline-md text-[1em] font-bold text-on-surface mt-2.5 mb-1">
          {renderInline(trimmed.substring(4))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith('## ')) {
      flushList();
      elements.push(
        <h2 key={`h2-${elementKey++}`} className="font-display-lg text-[1.1em] font-bold text-on-surface mt-3 mb-1 border-b border-surface-border pb-0.5">
          {renderInline(trimmed.substring(3))}
        </h2>
      );
      return;
    }

    if (trimmed.startsWith('# ')) {
      flushList();
      elements.push(
        <h1 key={`h1-${elementKey++}`} className="font-display-lg text-[1.3em] font-bold text-on-surface mt-3.5 mb-1.5">
          {renderInline(trimmed.substring(2))}
        </h1>
      );
      return;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      flushList();
      elements.push(
        <blockquote
          key={`quote-${elementKey++}`}
          className="border-l-4 border-primary/40 bg-surface-container-low/50 pl-3 py-1.5 my-2 rounded-r italic text-on-surface-variant text-[0.95em]"
        >
          {renderInline(trimmed.substring(2))}
        </blockquote>
      );
      return;
    }

    // Bullet List (*, -, •)
    if (/^(\*|-|•)\s+/.test(trimmed)) {
      const itemText = trimmed.replace(/^(\*|-|•)\s+/, '');
      if (!currentList || currentList.type !== 'ul') {
        flushList();
        currentList = { type: 'ul', items: [] };
      }
      currentList.items.push(renderInline(itemText));
      return;
    }

    // Numbered List (1., 2., etc.)
    if (/^\d+\.\s+/.test(trimmed)) {
      const itemText = trimmed.replace(/^\d+\.\s+/.test(trimmed) ? '' : '', '');
      const cleanNum = trimmed.replace(/^\d+\.\s+/, '');
      if (!currentList || currentList.type !== 'ol') {
        flushList();
        currentList = { type: 'ol', items: [] };
      }
      currentList.items.push(renderInline(cleanNum));
      return;
    }

    // Standard Paragraph
    flushList();
    elements.push(
      <p key={`p-${elementKey++}`} className="leading-relaxed my-0.5">
        {renderInline(trimmed)}
      </p>
    );
  });

  flushList();

  return <div className={`text-inherit leading-relaxed ${className}`}>{elements}</div>;
};
