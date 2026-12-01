import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';

const turndown = new TurndownService({
  headingStyle: 'atx',
  hr: '---',
  bulletListMarker: '-',
  codeBlockStyle: 'fenced',
  fence: '```',
  emDelimiter: '*',
  strongDelimiter: '**',
  linkStyle: 'inlined',
  br: '  ',
  blankReplacement: (content, node) => (node.isBlock ? '\n\n' : ''),
});
turndown.use(gfm);

// Math is atomic: recover the original TeX from the stamp the renderer left.
turndown.addRule('math', {
  filter: (node) => node.classList?.contains('math'),
  replacement: (_content, node) => {
    const tex = node.getAttribute('data-math') ?? '';
    return node.classList.contains('math-block') ? `\n\n$$\n${tex}\n$$\n\n` : `$${tex}$`;
  },
});

// Raw HTML blocks round-trip verbatim rather than through the markdown grammar.
turndown.addRule('rawHtml', {
  filter: (node) => node.classList?.contains('raw-html'),
  replacement: (_content, node) => `\n\n${node.innerHTML.trim()}\n\n`,
});

// Footnote references keep their original label instead of the printed number.
turndown.addRule('footnoteRef', {
  filter: (node) => node.classList?.contains('footnote-ref'),
  replacement: (_content, node) => `[^${node.getAttribute('data-footnote-label') ?? node.textContent.replace(/[[\]]/g, '')}]`,
});

// Images keep the path as authored, not the resolved jmd-file:// URL.
turndown.addRule('image', {
  filter: 'img',
  replacement: (_content, node) => {
    const alt = node.getAttribute('alt') ?? '';
    const src = node.getAttribute('data-src') || node.getAttribute('src') || '';
    const title = node.getAttribute('title');
    return src ? `![${alt}](${src}${title ? ` "${title}"` : ''})` : '';
  },
});

// Task checkboxes are UI controls with no textual HTML content. Put their
// Markdown marker back before converting an edited list item to source.
turndown.addRule('taskCheckbox', {
  filter: (node) => node.nodeName === 'INPUT' && node.classList?.contains('task-checkbox'),
  replacement: (_content, node) => {
    // The rendered checkbox is already followed by the space that separates it
    // from the item text; supply one only when the DOM has lost it.
    const next = node.nextSibling;
    const spaced = next?.nodeType === Node.TEXT_NODE && /^[\s\u00a0]/.test(next.data);
    return `[${node.checked ? 'x' : ' '}]${spaced ? '' : ' '}`;
  },
});

// Fenced code: use the raw text, never the syntax-highlighted markup.
turndown.addRule('fencedCode', {
  filter: (node) => node.nodeName === 'PRE',
  replacement: (_content, node) => {
    const code = node.querySelector('code');
    const text = (code ?? node).textContent.replace(/\n$/, '');
    const className = code?.getAttribute('class') ?? '';
    const lang = /language-([\w+#-]+)/.exec(className)?.[1] ?? '';
    const fence = '`'.repeat(Math.max(3, longestBacktickRun(text) + 1));
    return `\n\n${fence}${lang}\n${text}\n${fence}\n\n`;
  },
});

// Turndown indents list items as `-   item`. Emit the conventional `- item`
// instead, so a list that gets touched still looks like the rest of the file.
turndown.addRule('listItem', {
  filter: 'li',
  replacement: (content, node, options) => {
    const parent = node.parentNode;
    let prefix = `${options.bulletListMarker} `;
    if (parent.nodeName === 'OL') {
      const start = Number(parent.getAttribute('start'));
      const index = Array.prototype.indexOf.call(parent.children, node);
      prefix = `${(Number.isFinite(start) && start ? start : 1) + index}. `;
    }
    const body = content
      .replace(/^\n+/, '')
      .replace(/\n+$/, '\n')
      .replace(/\n/gm, `\n${' '.repeat(prefix.length)}`);
    return prefix + body + (node.nextSibling && !/\n$/.test(body) ? '\n' : '');
  },
});

function longestBacktickRun(text) {
  let longest = 0;
  for (const match of text.matchAll(/`+/g)) longest = Math.max(longest, match[0].length);
  return longest;
}

/**
 * contenteditable inserts U+00A0 to keep spaces from collapsing while typing.
 * Those are an artefact of the editing surface, not something the author typed,
 * so they become ordinary spaces on the way back into the source.
 */
function tidy(markdown) {
  // Trailing double spaces are left alone: those are markdown hard breaks.
  return markdown.replace(/[\u200b\u00a0]/g, (char) => char === '\u00a0' ? ' ' : '')
    // ...but a line holding nothing except quote markers has no text to break.
    .replace(/^((?:[ \t]*>)+)[ \t]+$/gm, '$1')
    .replace(/\n{3,}/g, '\n\n').trim();
}

export function convertHtmlToMarkdown(html) {
  return tidy(turndown.turndown(html));
}
