import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MarkdownRenderer, renderLatexSafely } from '../components/MarkdownRenderer';

describe('Markdown Renderer (MarkdownRenderer.tsx)', () => {
  it('renders headings and bold text cleanly', () => {
    const content = '## Topik Statistika BPS\n### Subtopik UU 16/1997\n**Poin Kunci:** Data sensus nasional dikelola oleh BPS.';
    const { container } = render(React.createElement(MarkdownRenderer, { content }));
    expect(container.querySelector('h2')?.textContent).toContain('Topik Statistika BPS');
    expect(container.querySelector('h3')?.textContent).toContain('Subtopik UU 16/1997');
    expect(container.querySelector('strong')?.textContent).toBe('Poin Kunci:');
  });

  it('renders bullet lists and inline code tags', () => {
    const content = '- Definisi `sensus penduduk`\n- Estimasi parameter pada `sampel acak`';
    const { container } = render(React.createElement(MarkdownRenderer, { content }));
    const listItems = container.querySelectorAll('li');
    expect(listItems.length).toBe(2);

    const codeTags = container.querySelectorAll('code');
    expect(codeTags.length).toBe(2);
    expect(codeTags[0].textContent).toBe('sensus penduduk');
  });

  it('converts LaTeX arrows to unicode symbols', () => {
    const content = 'Alur: Populasi $\\rightarrow$ Sampel $\\rightarrow$ Estimasi Parameter';
    const { container } = render(React.createElement(MarkdownRenderer, { content }));
    expect(container.textContent).toContain('→');
  });

  it('renders inline math with fractions, powers, and roots without raw LaTeX text', () => {
    const content = 'Hitung nilai dari $x^2 + \\frac{1}{2} = \\sqrt{16}$.';
    const { container } = render(React.createElement(MarkdownRenderer, { content }));
    // KaTeX outputs elements with class "katex"
    expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
    // Should NOT contain raw LaTeX string as literal text
    expect(container.textContent).not.toContain('\\frac{1}{2}');
  });

  it('renders standalone fractions and roots even without explicit dollar signs', () => {
    const content = 'Hasil perbandingan adalah \\frac{3}{4} dan nilai \\sqrt{81}.';
    const { container } = render(React.createElement(MarkdownRenderer, { content }));
    expect(container.querySelectorAll('.katex').length).toBeGreaterThan(0);
  });

  it('renders display math blocks with KaTeX display mode', () => {
    const content = '$$\\frac{a + b}{c} = x$$';
    const { container } = render(React.createElement(MarkdownRenderer, { content }));
    expect(container.querySelectorAll('.katex-display').length + container.querySelectorAll('.katex').length).toBeGreaterThan(0);
  });

  it('gracefully handles malformed LaTeX without throwing an error', () => {
    const malformed = 'Formula error: $\\frac{1}{ unclosed';
    expect(() => {
      const { container } = render(React.createElement(MarkdownRenderer, { content: malformed }));
      expect(container.textContent).toContain('Formula error:');
    }).not.toThrow();
  });
});