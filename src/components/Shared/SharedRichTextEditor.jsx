import React, { useState, useRef, useEffect, useMemo, useCallback, memo } from 'react';
import PropTypes from 'prop-types';
import {
  Save,
  Trash2,
  Eye,
  Code2,
  CheckCircle2,
  Copy,
  PenTool,
  Loader2,
  Sparkles,
  AlertCircle,
  Info,
  X,
  Maximize2,
  Minimize2,
  Printer,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  Quote,
  Minus,
  Table,
  Link,
  Unlink,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  IndentIncrease,
  IndentDecrease,
  Subscript,
  Superscript,
  Palette,
  Highlighter,
  RemoveFormatting,
  RotateCcw,
  RotateCw,
  Image as ImageIcon,
  Upload,
} from 'lucide-react';

/* ============================================================================
 * CONSTANTS
 * ========================================================================== */

const VIEW_MODES = Object.freeze({
  EDITOR: 'editor',
  PREVIEW: 'preview',
  HTML: 'html',
});

const TOAST_DURATION_MS = 3200;
const READING_WORDS_PER_MIN = 200;
const DEFAULT_TITLE = 'Untitled Document';

const STATUS = Object.freeze({
  IDLE: 'idle',
  SAVING: 'saving',
  SAVED: 'saved',
  ERROR: 'error',
});

/* ============================================================================
 * SELF-CONTAINED LOCAL IMAGE PROCESSOR (NO BACKEND UPLOAD REQUIRED)
 * Resizes & compresses local raster images via HTML5 Canvas into clean DataURLs
 * so images embed directly in HTML and work across any project out of the box.
 * ========================================================================== */

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

async function processLocalImageFile(
  file,
  { maxSizeMB = 10, maxWidth = 1200, quality = 0.82 } = {}
) {
  if (!file) throw new Error('No file provided.');

  const fileName = String(file.name || '').toLowerCase();
  const isSvg = fileName.endsWith('.svg') || file.type === 'image/svg+xml';
  const isGif = fileName.endsWith('.gif') || file.type === 'image/gif';
  const isIco = fileName.endsWith('.ico') || file.type === 'image/x-icon';

  if (!file.type?.startsWith('image/') && !isSvg && !isIco) {
    throw new Error('Please choose a valid image file (PNG, JPG, WEBP, SVG, GIF).');
  }

  if (file.size > maxSizeMB * 1024 * 1024) {
    throw new Error(`Image must be ${maxSizeMB} MB or smaller.`);
  }

  const originalDataUrl = await readFileAsDataUrl(file);

  // Preserve vector SVG, animated GIF, and ICO directly without rasterizing
  if (isSvg || isGif || isIco || typeof document === 'undefined') {
    return originalDataUrl;
  }

  return await new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      try {
        let targetWidth = img.naturalWidth || img.width;
        let targetHeight = img.naturalHeight || img.height;

        if (!targetWidth || !targetHeight) {
          resolve(originalDataUrl);
          return;
        }

        if (targetWidth > maxWidth) {
          targetHeight = Math.round((targetHeight * maxWidth) / targetWidth);
          targetWidth = maxWidth;
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(originalDataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        // Prefer WebP when supported for significantly smaller DataURLs; fallback to JPEG
        const webpDataUrl = canvas.toDataURL('image/webp', quality);
        const compressed = webpDataUrl.startsWith('data:image/webp')
          ? webpDataUrl
          : canvas.toDataURL('image/jpeg', quality);

        resolve(compressed.length < originalDataUrl.length ? compressed : originalDataUrl);
      } catch {
        resolve(originalDataUrl);
      }
    };
    img.onerror = () => resolve(originalDataUrl);
    img.src = originalDataUrl;
  });
}

/* ============================================================================
 * PASTE & HTML SANITIZATION HELPERS
 * Preserves exact pasted visual formatting (colors, fonts, sizes, alignment,
 * tables, lists, spacing, indentation, code) while removing unsafe/junk tags.
 * ========================================================================== */

function plainTextToPreservedHtml(text) {
  const escaped = String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return escaped
    .split(/\r?\n/)
    .map((line) => {
      // Preserve tabs and consecutive spaces exactly as copied
      let formatted = line.replace(/\t/g, '&nbsp;&nbsp;&nbsp;&nbsp;');
      formatted = formatted.replace(/^ +/g, (spaces) => '&nbsp;'.repeat(spaces.length));
      formatted = formatted.replace(/ {2,}/g, (spaces) => ` ${'&nbsp;'.repeat(spaces.length - 1)}`);
      return formatted || '<br>';
    })
    .join('<br>')
    .replace(/(<br>){2,}/g, '<br><br>');
}

function sanitizePastedHtml(rawHtml) {
  if (!rawHtml) return '';

  // Strip MS Word / browser fragment markers
  let html = String(rawHtml)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?o:p[^>]*>/gi, '')
    .replace(/<\/?(w|m|v):[^>]*>/gi, '');

  if (typeof DOMParser === 'undefined') return html;

  const doc = new DOMParser().parseFromString(html, 'text/html');

  // Remove dangerous or non-content tags
  doc.querySelectorAll('script, style, meta, link, title, iframe, object, embed, noscript, xml').forEach((el) => {
    el.remove();
  });

  // Clean inline attributes while keeping visual presentation intact
  doc.body.querySelectorAll('*').forEach((el) => {
    // Strip inline event handlers (onclick, onerror, etc.)
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name.toLowerCase().startsWith('on')) {
        el.removeAttribute(attr.name);
      }
      if ((attr.name === 'href' || attr.name === 'src') && /^\s*javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    });

    // Clean only MS Word `mso-*` and fixed/absolute positioning that can break layout
    const inlineStyle = el.getAttribute('style');
    if (inlineStyle) {
      const cleanedDecls = inlineStyle
        .split(';')
        .map((d) => d.trim())
        .filter((d) => {
          if (!d) return false;
          const prop = d.split(':')[0]?.trim().toLowerCase();
          if (!prop) return false;
          if (prop.startsWith('mso-') || prop === 'position' || prop === 'z-index') {
            return false;
          }
          return true;
        });

      if (cleanedDecls.length > 0) {
        el.setAttribute('style', cleanedDecls.join('; '));
      } else {
        el.removeAttribute('style');
      }
    }
  });

  return doc.body.innerHTML;
}

/* ============================================================================
 * HOOKS
 * ========================================================================== */

function useDocumentStats(html) {
  return useMemo(() => {
    const plain = String(html || '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const words = plain ? plain.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const charCount = plain.length;
    const readingTime = Math.max(wordCount === 0 ? 0 : 1, Math.ceil(wordCount / READING_WORDS_PER_MIN));

    return {
      wordCount,
      charCount,
      readingTime,
      readingTimeLabel: `${readingTime} min read`,
      isEmpty: plain.length === 0,
    };
  }, [html]);
}

function useKeyboardShortcuts(map, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    const handler = (e) => {
      const isMod = e.metaKey || e.ctrlKey;
      const combo = isMod ? `mod+${e.key.toLowerCase()}` : e.key.toLowerCase();
      const fn = map[combo];
      if (fn) {
        e.preventDefault();
        fn(e);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [map, enabled]);
}

function useCopyToClipboard(resetMs = 2000) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);

  const copy = useCallback(
    async (text) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          const el = document.createElement('textarea');
          el.value = text;
          el.setAttribute('readonly', '');
          el.style.position = 'absolute';
          el.style.left = '-9999px';
          document.body.appendChild(el);
          el.select();
          document.execCommand('copy');
          document.body.removeChild(el);
        }
        setCopied(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setCopied(false), resetMs);
        return true;
      } catch (err) {
        console.error('[RTE] Clipboard write failed:', err);
        return false;
      }
    },
    [resetMs]
  );

  return { copied, copy };
}

/* ============================================================================
 * SUB-COMPONENTS
 * ========================================================================== */

const EditorStats = memo(function EditorStats({ wordCount, charCount, readingTimeLabel }) {
  return (
    <div className="flex items-center gap-2.5 mt-1 text-xs text-slate-500 dark:text-zinc-400">
      <span className="font-medium text-slate-700 dark:text-zinc-300">
        {wordCount} {wordCount === 1 ? 'word' : 'words'}
      </span>
      <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">
        •
      </span>
      <span>{charCount.toLocaleString()} characters</span>
      <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">
        •
      </span>
      <span>~{readingTimeLabel}</span>
    </div>
  );
});

EditorStats.propTypes = {
  wordCount: PropTypes.number.isRequired,
  charCount: PropTypes.number.isRequired,
  readingTimeLabel: PropTypes.string.isRequired,
};

const ActiveSwitch = memo(function ActiveSwitch({
  active,
  onChange,
  disabled = false,
  labels = { on: 'Published', off: 'Draft' },
}) {
  const id = 'rte-active-switch';

  return (
    <div className="inline-flex items-center gap-2 select-none">
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={active}
        disabled={disabled}
        onClick={() => !disabled && onChange?.(!active)}
        aria-label={`Document status: ${active ? labels.on : labels.off}`}
        className={[
          'relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:cursor-not-allowed disabled:opacity-50',
          active ? 'bg-teal-600' : 'bg-slate-300 dark:bg-zinc-700',
        ].join(' ')}
      >
        <span
          className={[
            'pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out',
            active ? 'translate-x-4' : 'translate-x-0',
          ].join(' ')}
        />
      </button>
      <label
        htmlFor={id}
        className={[
          'text-[11px] font-semibold uppercase tracking-wide cursor-pointer transition-colors',
          active ? 'text-teal-600 dark:text-teal-400' : 'text-slate-400 dark:text-zinc-500',
        ].join(' ')}
      >
        {active ? labels.on : labels.off}
      </label>
    </div>
  );
});

const VIEW_TABS = [
  { id: VIEW_MODES.EDITOR, label: 'Editor', icon: PenTool, shortcut: '1' },
  { id: VIEW_MODES.PREVIEW, label: 'Preview', icon: Eye, shortcut: '2' },
  { id: VIEW_MODES.HTML, label: 'Source', icon: Code2, shortcut: '3' },
];

const ViewSwitcher = memo(function ViewSwitcher({ activeTab, onChange }) {
  return (
    <div
      role="tablist"
      aria-label="Editor view modes"
      className="inline-flex p-1 bg-slate-100 dark:bg-zinc-800/90 rounded-xl border border-slate-200/60 dark:border-zinc-700/60"
    >
      {VIEW_TABS.map(({ id, label, icon: Icon, shortcut }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={active}
            aria-controls={`rte-panel-${id}`}
            id={`rte-tab-${id}`}
            onClick={() => onChange(id)}
            title={`${label} (Ctrl/⌘ + ${shortcut})`}
            className={[
              'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-1 dark:focus-visible:ring-offset-zinc-900',
              active
                ? 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white',
            ].join(' ')}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
});

ViewSwitcher.propTypes = {
  activeTab: PropTypes.oneOf(Object.values(VIEW_MODES)).isRequired,
  onChange: PropTypes.func.isRequired,
};

const EmptyState = memo(function EmptyState({ message }) {
  return (
    <div className="min-h-[420px] flex flex-col items-center justify-center text-slate-400 dark:text-zinc-600 gap-2.5">
      <Sparkles className="w-8 h-8 stroke-[1.5]" aria-hidden="true" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
});

EmptyState.propTypes = { message: PropTypes.string.isRequired };

const TOAST_ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };
const TOAST_COLORS = {
  success: 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200',
  error: 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200',
  info: 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-900 text-blue-800 dark:text-blue-200',
};

function Toast({ open, message, variant = 'info', onClose, duration = TOAST_DURATION_MS }) {
  useEffect(() => {
    if (!open || duration <= 0) return undefined;
    const t = setTimeout(() => onClose?.(), duration);
    return () => clearTimeout(t);
  }, [open, duration, onClose]);

  if (!open) return null;

  const Icon = TOAST_ICONS[variant] || Info;
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'fixed top-4 right-4 z-[10000] flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg',
        'backdrop-blur-sm animate-in fade-in slide-in-from-top-2 duration-200',
        TOAST_COLORS[variant] || TOAST_COLORS.info,
      ].join(' ')}
    >
      <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" aria-hidden="true" />
      <span className="text-sm font-medium pr-2">{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="opacity-60 hover:opacity-100 transition-opacity cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

Toast.propTypes = {
  open: PropTypes.bool.isRequired,
  message: PropTypes.string,
  variant: PropTypes.oneOf(['success', 'error', 'info']),
  onClose: PropTypes.func,
  duration: PropTypes.number,
};

function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) {
  useEffect(() => {
    if (!open) return undefined;
    const handler = (e) => e.key === 'Escape' && onCancel?.();
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rte-confirm-title"
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-9 h-9 rounded-full bg-rose-100 dark:bg-rose-950/60 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="flex-1">
            <h3 id="rte-confirm-title" className="text-sm font-semibold text-slate-900 dark:text-white">
              {title}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">{message}</p>
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 transition-colors cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

ConfirmDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  message: PropTypes.string.isRequired,
  confirmLabel: PropTypes.string,
  cancelLabel: PropTypes.string,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

/* ============================================================================
 * STYLES
 * ========================================================================== */

const EditorStyles = memo(function EditorStyles({ minHeight }) {
  return (
    <style>{`
      .rte-prose-editor {
        min-height: ${minHeight};
        outline: none;
        tab-size: 4;
        word-break: break-word;
      }
      .rte-prose-editor:empty:before {
        content: attr(data-placeholder);
        color: #94a3b8;
        pointer-events: none;
        display: block;
      }
      .dark .rte-prose-editor:empty:before {
        color: #64748b;
      }
      .ck-content h1, .rte-prose-editor h1 {
        font-size: 1.95rem;
        font-weight: 800;
        margin-top: 1.25rem;
        margin-bottom: 0.7rem;
        color: inherit;
        letter-spacing: -0.025em;
        line-height: 1.25;
      }
      .ck-content h2, .rte-prose-editor h2 {
        font-size: 1.5rem;
        font-weight: 700;
        margin-top: 1.15rem;
        margin-bottom: 0.55rem;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 0.35rem;
        color: inherit;
        line-height: 1.3;
      }
      .dark .ck-content h2, .dark .rte-prose-editor h2 {
        border-bottom-color: #27272a;
      }
      .ck-content h3, .rte-prose-editor h3 {
        font-size: 1.25rem;
        font-weight: 600;
        margin-top: 1rem;
        margin-bottom: 0.45rem;
        color: inherit;
        line-height: 1.35;
      }
      .ck-content h4, .rte-prose-editor h4 {
        font-size: 1.08rem;
        font-weight: 600;
        margin-top: 0.9rem;
        margin-bottom: 0.4rem;
        color: inherit;
      }
      .ck-content p, .rte-prose-editor p {
        margin: 0.5rem 0;
        line-height: 1.75;
      }
      .ck-content strong, .ck-content b, .rte-prose-editor strong, .rte-prose-editor b {
        font-weight: 700;
      }
      .ck-content em, .ck-content i, .rte-prose-editor em, .rte-prose-editor i {
        font-style: italic;
      }
      .ck-content u, .rte-prose-editor u {
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .ck-content s, .ck-content del, .rte-prose-editor s, .rte-prose-editor del {
        text-decoration: line-through;
      }
      .ck-content mark, .rte-prose-editor mark {
        background-color: #fef08a;
        color: #0f172a;
        padding: 0.1em 0.3em;
        border-radius: 4px;
      }
      .ck-content sub, .ck-content sup, .rte-prose-editor sub, .rte-prose-editor sup {
        font-size: 0.75em;
        line-height: 0;
        position: relative;
        vertical-align: baseline;
      }
      .ck-content sup, .rte-prose-editor sup { top: -0.5em; }
      .ck-content sub, .rte-prose-editor sub { bottom: -0.25em; }
      .ck-content blockquote, .rte-prose-editor blockquote {
        border-left: 4px solid #0d9488;
        background: #f0fdfa;
        padding: 0.75rem 1.25rem;
        margin: 1rem 0;
        font-style: italic;
        border-radius: 0 8px 8px 0;
        color: #0f766e;
      }
      .dark .ck-content blockquote, .dark .rte-prose-editor blockquote {
        background: #042f2e;
        border-left-color: #14b8a6;
        color: #99f6e4;
      }
      .ck-content pre, .rte-prose-editor pre {
        background: #0f172a;
        color: #e2e8f0;
        padding: 1rem;
        border-radius: 10px;
        margin: 1rem 0;
        overflow-x: auto;
        white-space: pre-wrap;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 13px;
        line-height: 1.65;
      }
      .ck-content code, .rte-prose-editor code {
        background: #f1f5f9;
        color: #be185d;
        padding: 2px 6px;
        border-radius: 6px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 0.88em;
        border: 1px solid #e2e8f0;
      }
      .dark .ck-content code, .dark .rte-prose-editor code {
        background: #18181b;
        color: #f472b6;
        border-color: #27272a;
      }
      .ck-content pre code, .rte-prose-editor pre code {
        background: transparent;
        color: inherit;
        padding: 0;
        border: none;
        font-size: inherit;
      }
      .ck-content table, .rte-prose-editor table {
        width: 100%;
        border-collapse: collapse;
        margin: 1rem 0;
      }
      .ck-content th, .ck-content td, .rte-prose-editor th, .rte-prose-editor td {
        border: 1px solid #cbd5e1;
        padding: 8px 12px;
        text-align: left;
      }
      .dark .ck-content th, .dark .ck-content td, .dark .rte-prose-editor th, .dark .rte-prose-editor td {
        border-color: #3f3f46;
      }
      .ck-content th, .rte-prose-editor th {
        background: #f8fafc;
        font-weight: 600;
      }
      .dark .ck-content th, .dark .rte-prose-editor th {
        background: #18181b;
      }
      .ck-content ul, .rte-prose-editor ul {
        list-style-type: disc;
        padding-left: 1.5rem;
        margin: 0.75rem 0;
      }
      .ck-content ol, .rte-prose-editor ol {
        list-style-type: decimal;
        padding-left: 1.5rem;
        margin: 0.75rem 0;
      }
      .ck-content li, .rte-prose-editor li {
        margin: 0.25rem 0;
      }
      .ck-content hr, .rte-prose-editor hr {
        border: none;
        border-top: 1px solid #cbd5e1;
        margin: 1.5rem 0;
      }
      .dark .ck-content hr, .dark .rte-prose-editor hr {
        border-top-color: #3f3f46;
      }
      .ck-content img, .rte-prose-editor img {
        max-width: 100%;
        height: auto;
        border-radius: 12px;
        margin: 0.75rem 0;
      }
      .ck-content figure, .rte-prose-editor figure {
        margin: 1rem 0;
      }
      .ck-content figcaption, .rte-prose-editor figcaption {
        font-size: 0.8rem;
        color: #64748b;
        font-style: italic;
        margin-top: 0.35rem;
      }
      .ck-content a, .rte-prose-editor a {
        color: #0d9488;
        text-decoration: underline;
      }
      @media print {
        body * {
          visibility: hidden !important;
        }
        .unified-editor, .unified-editor * {
          visibility: visible !important;
        }
        .unified-editor {
          position: absolute !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          border: none !important;
          box-shadow: none !important;
        }
        .unified-editor .border-b,
        .unified-editor button,
        .unified-editor .shrink-0 {
          display: none !important;
        }
      }
    `}</style>
  );
});

EditorStyles.propTypes = { minHeight: PropTypes.string.isRequired };

/* ============================================================================
 * MAIN COMPONENT — SharedRichTextEditor
 * ========================================================================== */

export const SharedRichTextEditor = ({
  initialTitle = '',
  initialValue = '',
  initialActive = true,
  defaultTab = VIEW_MODES.EDITOR,
  initialViewMode,
  placeholder = 'Start drafting your content here...',
  titlePlaceholder = 'Document Title...',
  submitButtonText = 'Publish Blog',
  minHeight = '480px',
  className = '',
  maxWords = 0,
  disabled = false,
  status = STATUS.IDLE,
  onSubmit,
  onChange,
  onActiveChange,
  onImageUpload,
  maxImageSizeMB = 10,
  maxImageWidth = 1200,
  imageQuality = 0.82,
}) => {
  const resolvedDefaultTab = initialViewMode || defaultTab || VIEW_MODES.EDITOR;
  const [docTitle, setDocTitle] = useState(initialTitle);
  const [editorData, setEditorData] = useState(initialValue);
  const [isActive, setIsActive] = useState(initialActive);
  const [activeTab, setActiveTab] = useState(resolvedDefaultTab);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [pastePlainText, setPastePlainText] = useState(false);
  const [textColor, setTextColor] = useState('#0f172a');
  const [highlightColor, setHighlightColor] = useState('#fef08a');
  const [toast, setToast] = useState({ open: false, message: '', variant: 'info' });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [imageCaptionDraft, setImageCaptionDraft] = useState('');
  const [imageWidthDraft, setImageWidthDraft] = useState('100%');
  const [imageAlignDraft, setImageAlignDraft] = useState('center');
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isDraggingModalImage, setIsDraggingModalImage] = useState(false);

  const editableRef = useRef(null);
  const modalFileInputRef = useRef(null);
  const savedRangeRef = useRef(null);
  const initialSnapshotRef = useRef({ title: initialTitle, data: initialValue, active: initialActive });

  const stats = useDocumentStats(editorData);
  const { copied, copy } = useCopyToClipboard();

  const resolveImageSource = useCallback(
    async (file) => {
      if (typeof onImageUpload === 'function') {
        try {
          const uploadedUrl = await onImageUpload(file);
          if (uploadedUrl) return uploadedUrl;
        } catch (err) {
          console.warn('[RTE] External onImageUpload failed, falling back to local embed:', err);
        }
      }
      return await processLocalImageFile(file, {
        maxSizeMB: maxImageSizeMB,
        maxWidth: maxImageWidth,
        quality: imageQuality,
      });
    },
    [onImageUpload, maxImageSizeMB, maxImageWidth, imageQuality]
  );

  useEffect(() => {
    setDocTitle(initialTitle);
    setEditorData(initialValue);
    setIsActive(initialActive);
    setActiveTab(resolvedDefaultTab);
    initialSnapshotRef.current = { title: initialTitle, data: initialValue, active: initialActive };
    if (editableRef.current && editableRef.current.innerHTML !== initialValue) {
      editableRef.current.innerHTML = initialValue;
    }
  }, [initialTitle, initialValue, initialActive, resolvedDefaultTab]);

  // Keep DOM synchronized whenever returning to Editor view from Preview/Source
  useEffect(() => {
    if (activeTab === VIEW_MODES.EDITOR && editableRef.current) {
      if (editableRef.current.innerHTML !== editorData) {
        editableRef.current.innerHTML = editorData || '';
      }
    }
  }, [activeTab]);

  const isDirty =
    docTitle !== initialSnapshotRef.current.title ||
    editorData !== initialSnapshotRef.current.data ||
    isActive !== initialSnapshotRef.current.active;

  const isSubmitting = status === STATUS.SAVING;
  const isSavedSuccess = status === STATUS.SAVED;

  const showToast = useCallback((message, variant = 'info') => setToast({ open: true, message, variant }), []);
  const closeToast = useCallback(() => setToast((t) => ({ ...t, open: false })), []);

  const handleActiveToggle = useCallback(
    (nextActive) => {
      setIsActive(nextActive);
      onActiveChange?.(nextActive);
    },
    [onActiveChange]
  );

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    if (editableRef.current && savedRangeRef.current) {
      editableRef.current.focus();
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(savedRangeRef.current);
    }
  };

  const handleFormat = (command, value = null, shouldFocus = true) => {
    if (shouldFocus && editableRef.current) {
      editableRef.current.focus();
    }
    document.execCommand(command, false, value);
    if (editableRef.current) {
      setEditorData(editableRef.current.innerHTML);
    }
  };

  const handleFontSizeChange = (sizePx) => {
    if (!sizePx || !editableRef.current) return;
    restoreSelection();
    editableRef.current.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    if (range.collapsed) {
      const span = document.createElement('span');
      span.style.fontSize = sizePx;
      span.innerHTML = '&#8203;';
      range.insertNode(span);
      range.setStart(span.firstChild, 1);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    } else {
      document.execCommand('fontSize', false, '7');
      editableRef.current.querySelectorAll('font[size="7"]').forEach((fontEl) => {
        const span = document.createElement('span');
        span.style.fontSize = sizePx;
        span.innerHTML = fontEl.innerHTML;
        fontEl.replaceWith(span);
      });
    }
    setEditorData(editableRef.current.innerHTML);
  };

  const handleInlineCode = () => {
    if (!editableRef.current) return;
    editableRef.current.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    const text = selection.toString();
    if (!text) return;
    const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    document.execCommand('insertHTML', false, `<code>${escaped}</code>`);
    setEditorData(editableRef.current.innerHTML);
  };

  const handlePaste = async (e) => {
    const clipboard = e.clipboardData;
    if (!clipboard) return;

    // 1. Handle direct pasted image files (e.g. screenshots copied to clipboard)
    const imageFile = Array.from(clipboard.files || []).find((f) =>
      f.type?.startsWith('image/')
    );
    if (imageFile) {
      e.preventDefault();
      setIsProcessingImage(true);
      try {
        const src = await resolveImageSource(imageFile);
        const safeAlt = String(imageFile.name || 'Pasted image').replace(/"/g, '&quot;');
        document.execCommand(
          'insertHTML',
          false,
          `<p><img src="${src}" alt="${safeAlt}" style="max-width:100%;height:auto;border-radius:12px;margin:12px 0;" /></p>`
        );
        if (editableRef.current) {
          setEditorData(editableRef.current.innerHTML);
        }
        showToast('Image inserted.', 'success');
      } catch (err) {
        showToast(err?.message || 'Could not process pasted image.', 'error');
      } finally {
        setIsProcessingImage(false);
      }
      return;
    }

    e.preventDefault();
    const rawHtml = clipboard.getData('text/html');
    const rawText = clipboard.getData('text/plain');

    let htmlToInsert = '';
    if (!pastePlainText && rawHtml && rawHtml.trim()) {
      htmlToInsert = sanitizePastedHtml(rawHtml);
    } else if (rawText) {
      htmlToInsert = plainTextToPreservedHtml(rawText);
    }

    if (htmlToInsert) {
      document.execCommand('insertHTML', false, htmlToInsert);
      if (editableRef.current) {
        setEditorData(editableRef.current.innerHTML);
      }
    }
  };

  const handleEditorKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertHTML', false, '&nbsp;&nbsp;&nbsp;&nbsp;');
      if (editableRef.current) {
        setEditorData(editableRef.current.innerHTML);
      }
    }
  };

  const handleInsertTable = () => {
    const tableHtml = `
      <table class="border border-slate-300 dark:border-zinc-700 w-full my-4">
        <thead>
          <tr><th class="border p-2 bg-slate-100 dark:bg-zinc-800">Header 1</th><th class="border p-2 bg-slate-100 dark:bg-zinc-800">Header 2</th></tr>
        </thead>
        <tbody>
          <tr><td class="border p-2">Cell 1</td><td class="border p-2">Cell 2</td></tr>
        </tbody>
      </table>
    `;
    document.execCommand('insertHTML', false, tableHtml);
    if (editableRef.current) {
      setEditorData(editableRef.current.innerHTML);
    }
  };

  const handleInsertLink = () => {
    const url = prompt('Enter link URL:');
    if (url) {
      handleFormat('createLink', url);
    }
  };

  const insertHtmlAtCursor = (html) => {
    if (!editableRef.current) return;
    editableRef.current.focus();
    const selection = window.getSelection();
    if (
      savedRangeRef.current &&
      editableRef.current.contains(savedRangeRef.current.commonAncestorContainer)
    ) {
      selection?.removeAllRanges();
      selection?.addRange(savedRangeRef.current);
      savedRangeRef.current = null;
    } else if (selection) {
      // Place cursor at the end of editor content if no prior selection existed
      const range = document.createRange();
      range.selectNodeContents(editableRef.current);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    document.execCommand('insertHTML', false, html);
    setEditorData(editableRef.current.innerHTML);
  };

  const buildImageHtml = (url, alt = '', width = '100%', align = 'center') => {
    const safeUrl = String(url).replace(/"/g, '&quot;');
    const safeAlt = String(alt || 'Article image').replace(/"/g, '&quot;');
    const marginStyle =
      align === 'center'
        ? 'margin:14px auto;display:block;'
        : align === 'right'
        ? 'margin:14px 0 14px auto;display:block;'
        : 'margin:14px auto 14px 0;display:block;';
    const imgStyle = `width:${width};max-width:100%;height:auto;border-radius:12px;${marginStyle}`;

    if (alt && alt.trim()) {
      const escapedCaption = alt
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      return `<figure style="margin:16px 0;text-align:${align};"><img src="${safeUrl}" alt="${safeAlt}" style="${imgStyle}" /><figcaption style="font-size:12px;color:#64748b;font-style:italic;margin-top:6px;">${escapedCaption}</figcaption></figure><p><br></p>`;
    }
    return `<p style="text-align:${align};"><img src="${safeUrl}" alt="${safeAlt}" style="${imgStyle}" /></p><p><br></p>`;
  };

  const handleOpenImageModal = () => {
    saveSelection();
    setImageUrlDraft('');
    setImageCaptionDraft('');
    setImageWidthDraft('100%');
    setImageAlignDraft('center');
    setImageModalOpen(true);
  };

  const handleConfirmInsertImage = (e) => {
    e?.preventDefault?.();
    const trimmedUrl = imageUrlDraft.trim();
    if (!trimmedUrl) {
      showToast('Please upload an image or enter a valid image URL.', 'error');
      return;
    }
    const html = buildImageHtml(trimmedUrl, imageCaptionDraft, imageWidthDraft, imageAlignDraft);
    setImageModalOpen(false);
    setTimeout(() => {
      insertHtmlAtCursor(html);
    }, 30);
  };

  const handleModalImageFile = async (file) => {
    if (!file) return;
    setIsProcessingImage(true);
    try {
      const src = await resolveImageSource(file);
      setImageUrlDraft(src);
      if (!imageCaptionDraft && file.name) {
        setImageCaptionDraft(file.name.replace(/\.[^/.]+$/, ''));
      }
      showToast('Image ready to insert.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to read image.', 'error');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleEditorDrop = async (e) => {
    const imageFiles = Array.from(e.dataTransfer?.files || []).filter(
      (f) => f.type?.startsWith('image/') || f.name?.toLowerCase().endsWith('.svg')
    );
    if (imageFiles.length === 0) return;

    e.preventDefault();
    setIsProcessingImage(true);
    try {
      const urls = [];
      for (const file of imageFiles) {
        const src = await resolveImageSource(file);
        urls.push(src);
      }
      const combinedHtml = urls
        .map((src, idx) => buildImageHtml(src, imageFiles[idx]?.name || 'Article image'))
        .join('');
      insertHtmlAtCursor(combinedHtml);
      showToast(
        urls.length === 1 ? 'Image inserted!' : `${urls.length} images inserted!`,
        'success'
      );
    } catch (err) {
      showToast(err?.message || 'Failed to embed dropped image(s).', 'error');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleSubmit = useCallback(
    async (e) => {
      e?.preventDefault?.();
      if (disabled || isSubmitting) return;

      if (maxWords > 0 && stats.wordCount > maxWords) {
        showToast(
          `Document exceeds the ${maxWords.toLocaleString()}-word limit (currently ${stats.wordCount.toLocaleString()}).`,
          'error'
        );
        return;
      }

      const payload = {
        title: docTitle.trim() || DEFAULT_TITLE,
        contentHtml: editorData,
        content: editorData,
        isActive,
        published: isActive,
        wordCount: stats.wordCount,
        charCount: stats.charCount,
        readingTimeMinutes: stats.readingTime,
        readTime: stats.readingTimeLabel,
        updatedAt: new Date().toISOString(),
      };

      try {
        await onSubmit?.(payload);
        if (status !== STATUS.ERROR) {
          initialSnapshotRef.current = { title: docTitle, data: editorData, active: isActive };
        }
      } catch (err) {
        console.error('[RTE] onSubmit handler threw:', err);
        showToast(err?.message || 'Failed to save document.', 'error');
      }
    },
    [disabled, isSubmitting, maxWords, stats, docTitle, editorData, isActive, onSubmit, showToast, status]
  );

  const requestClear = useCallback(() => {
    if (!editorData && !docTitle) return;
    setConfirmOpen(true);
  }, [editorData, docTitle]);

  const confirmClear = useCallback(() => {
    setEditorData('');
    setDocTitle('');
    if (editableRef.current) {
      editableRef.current.innerHTML = '';
    }
    setConfirmOpen(false);
    showToast('Content cleared.', 'info');
  }, [showToast]);

  const handleViewChange = useCallback((view) => {
    setActiveTab(view);
  }, []);

  const shortcuts = useMemo(
    () => ({
      'mod+s': () => handleSubmit(),
      'mod+1': () => handleViewChange(VIEW_MODES.EDITOR),
      'mod+2': () => handleViewChange(VIEW_MODES.PREVIEW),
      'mod+3': () => handleViewChange(VIEW_MODES.HTML),
    }),
    [handleSubmit, handleViewChange]
  );
  useKeyboardShortcuts(shortcuts, !disabled);

  useEffect(() => {
    onChange?.({ title: docTitle, contentHtml: editorData, content: editorData, isActive, ...stats });
  }, [docTitle, editorData, isActive]);

  const handlePrintDocument = useCallback(() => {
    const printFrame = document.createElement('iframe');
    printFrame.style.position = 'fixed';
    printFrame.style.top = '-9999px';
    printFrame.style.left = '-9999px';
    printFrame.style.width = '0px';
    printFrame.style.height = '0px';
    printFrame.style.border = 'none';

    document.body.appendChild(printFrame);

    const doc = printFrame.contentDocument || printFrame.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(printFrame);
      return;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title></title>
          <style>
            @page {
              size: auto;
              margin: 0mm; /* Disables browser-generated default header (date, title) & footer (URL, page number) */
            }
            html {
              margin: 0;
              padding: 0;
              background: #ffffff;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
              color: #0f172a;
              background: #ffffff;
              line-height: 1.75;
              padding: 12mm 14mm; /* Clean, minimal document padding without wasting space */
              margin: 0;
              tab-size: 4;
              word-break: break-word;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            h1.doc-title {
              font-size: 1.75rem;
              font-weight: 800;
              margin: 0 0 1rem 0;
              padding-bottom: 0.5rem;
              border-bottom: 1.5px solid #e2e8f0;
              color: #0f172a;
              line-height: 1.25;
            }
            h1 { font-size: 1.5rem; font-weight: 700; margin: 1rem 0 0.4rem; }
            h2 { font-size: 1.25rem; font-weight: 700; margin: 0.9rem 0 0.35rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.2rem; }
            h3 { font-size: 1.1rem; font-weight: 600; margin: 0.75rem 0 0.3rem; }
            h4 { font-size: 1rem; font-weight: 600; margin: 0.65rem 0 0.25rem; }
            p { margin: 0.4rem 0; }
            u { text-decoration: underline; text-underline-offset: 3px; }
            s, del { text-decoration: line-through; }
            mark { background-color: #fef08a; color: #0f172a; padding: 0.1em 0.25em; border-radius: 3px; }
            sub, sup { font-size: 0.75em; line-height: 0; position: relative; vertical-align: baseline; }
            sup { top: -0.5em; }
            sub { bottom: -0.25em; }
            code {
              background: #f1f5f9;
              color: #be185d;
              padding: 1px 5px;
              border-radius: 4px;
              font-family: monospace;
              font-size: 0.88em;
            }
            pre code { background: transparent; color: inherit; padding: 0; }
            hr { border: none; border-top: 1px solid #cbd5e1; margin: 1rem 0; }
            blockquote {
              border-left: 3.5px solid #0d9488;
              background: #f0fdfa;
              padding: 0.5rem 1rem;
              margin: 0.75rem 0;
              font-style: italic;
              color: #0f766e;
              border-radius: 0 6px 6px 0;
            }
            pre {
              background: #0f172a;
              color: #e2e8f0;
              padding: 0.75rem 1rem;
              border-radius: 6px;
              overflow-x: auto;
              font-family: monospace;
              font-size: 11px;
              margin: 0.75rem 0;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 0.75rem 0;
              font-size: 13px;
            }
            th, td {
              border: 1px solid #cbd5e1;
              padding: 6px 10px;
              text-align: left;
            }
            th {
              background: #f8fafc;
              font-weight: 600;
            }
            ul { list-style-type: disc; padding-left: 1.35rem; margin: 0.5rem 0; }
            ol { list-style-type: decimal; padding-left: 1.35rem; margin: 0.5rem 0; }
            li { margin: 0.2rem 0; }
            a { color: #0d9488; text-decoration: underline; }
            img { max-width: 100%; height: auto; margin: 0.5rem 0; }
          </style>
        </head>
        <body>
          <div class="content-body">
            ${editorData || '<p>No content to print.</p>'}
          </div>
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      try {
        printFrame.contentWindow?.focus();
        printFrame.contentWindow?.print();
      } catch (err) {
        console.error('[RTE] Error triggering print dialog:', err);
      } finally {
        setTimeout(() => {
          if (document.body.contains(printFrame)) {
            document.body.removeChild(printFrame);
          }
        }, 1000);
      }
    }, 250);
  }, [docTitle, editorData]);

  const buttonLabel = isSubmitting ? 'Saving...' : isSavedSuccess ? 'Saved!' : submitButtonText;

  return (
    <div className={`text-slate-900 dark:text-zinc-100 ${className}`}>
      <EditorStyles minHeight={minHeight} />

      <div
        className={[
          'unified-editor bg-white dark:bg-zinc-900 shadow-sm transition-all',
          isFullscreen
            ? 'fixed inset-0 z-[9999] w-screen h-screen overflow-hidden flex flex-col rounded-none border-0 bg-white dark:bg-zinc-950'
            : 'w-full rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden',
        ].join(' ')}
      >
        {/* Header Bar */}
        <div className="px-6 py-3 border-b border-slate-200 dark:border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/95 dark:bg-zinc-900/95 backdrop-blur shrink-0 z-10">
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder={titlePlaceholder}
              className="w-full text-base font-bold bg-transparent border-none outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:ring-0 px-0"
            />
            <div className="flex items-center gap-2">
              <EditorStats
                wordCount={stats.wordCount}
                charCount={stats.charCount}
                readingTimeLabel={stats.readingTimeLabel}
              />
              {isDirty && !isSubmitting && (
                <span
                  className="inline-flex items-center gap-1 mt-1 text-[10px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400"
                  title="Unsaved changes"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Unsaved
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 self-start md:self-center flex-wrap">
            <ActiveSwitch active={isActive} onChange={handleActiveToggle} disabled={disabled} />
            <ViewSwitcher activeTab={activeTab} onChange={handleViewChange} />

            <button
              type="button"
              onClick={handlePrintDocument}
              title="Print Document"
              className="inline-flex items-center gap-1.5 p-1.5 px-2.5 text-xs font-semibold text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-800/80 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer border border-slate-200/60 dark:border-zinc-700/60"
            >
              <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-zinc-300" />
              <span className="hidden sm:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              className="inline-flex items-center gap-1 p-1.5 px-2 text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-800/80 hover:bg-slate-200 dark:hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer border border-slate-200/60 dark:border-zinc-700/60"
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={requestClear}
              disabled={disabled || (!editorData && !docTitle)}
              title="Clear Document"
              className="p-2 text-slate-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || disabled}
              className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:pointer-events-none text-white inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl shadow-sm transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin text-white" />
              ) : isSavedSuccess ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {buttonLabel}
            </button>
          </div>
        </div>

        {/* Toolbar (Only visible in Editor view) */}
        {activeTab === VIEW_MODES.EDITOR && (
          <div className="px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleFormat('undo')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Undo"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('redo')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Redo"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <span className="w-px h-4 bg-slate-300 dark:bg-zinc-700 mx-1" />

            {/* Block Style & Font Size Selectors */}
            <select
              aria-label="Block Format"
              defaultValue=""
              onMouseDown={saveSelection}
              onChange={(e) => {
                if (e.target.value) {
                  restoreSelection();
                  handleFormat('formatBlock', e.target.value);
                  e.target.value = '';
                }
              }}
              className="px-2 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="" disabled>
                Format
              </option>
              <option value="<p>">Paragraph</option>
              <option value="<h1>">Heading 1</option>
              <option value="<h2>">Heading 2</option>
              <option value="<h3>">Heading 3</option>
              <option value="<h4>">Heading 4</option>
              <option value="<blockquote>">Quote</option>
              <option value="<pre>">Code Block</option>
            </select>

            <select
              aria-label="Font Size"
              defaultValue=""
              onMouseDown={saveSelection}
              onChange={(e) => {
                if (e.target.value) {
                  handleFontSizeChange(e.target.value);
                  e.target.value = '';
                }
              }}
              className="px-2 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="" disabled>
                Size
              </option>
              <option value="12px">12px (Small)</option>
              <option value="14px">14px (Normal)</option>
              <option value="16px">16px (Medium)</option>
              <option value="18px">18px (Large)</option>
              <option value="22px">22px (XL)</option>
              <option value="28px">28px (2XL)</option>
            </select>

            <button
              type="button"
              onClick={() => handleFormat('formatBlock', '<h1>')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Heading 1"
            >
              <Heading1 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('formatBlock', '<h2>')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Heading 2"
            >
              <Heading2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('formatBlock', '<h3>')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Heading 3"
            >
              <Heading3 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('formatBlock', '<h4>')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Heading 4"
            >
              <Heading4 className="w-4 h-4" />
            </button>
            <span className="w-px h-4 bg-slate-300 dark:bg-zinc-700 mx-1" />

            <button
              type="button"
              onClick={() => handleFormat('bold')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300 font-bold"
              title="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('italic')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300 italic"
              title="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('underline')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300 underline"
              title="Underline"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('strikeThrough')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300 line-through"
              title="Strikethrough"
            >
              <Strikethrough className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('subscript')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Subscript"
            >
              <Subscript className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('superscript')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Superscript"
            >
              <Superscript className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleInlineCode}
              className="px-1.5 py-1 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-[11px] font-mono font-bold text-slate-700 dark:text-zinc-300"
              title="Inline Code"
            >
              {'`c`'}
            </button>
            <button
              type="button"
              onClick={() => handleFormat('formatBlock', '<pre>')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Code Block"
            >
              <Code className="w-3.5 h-3.5" />
            </button>

            {/* Text Color & Highlight Picker */}
            <label
              title="Text Color"
              onMouseDown={saveSelection}
              className="inline-flex items-center gap-1 p-1 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300 cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
              <input
                type="color"
                value={textColor}
                onChange={(e) => {
                  setTextColor(e.target.value);
                  restoreSelection();
                  handleFormat('foreColor', e.target.value, false);
                }}
                className="w-3.5 h-3.5 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>
            <label
              title="Highlight Color"
              onMouseDown={saveSelection}
              className="inline-flex items-center gap-1 p-1 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300 cursor-pointer"
            >
              <Highlighter className="w-3.5 h-3.5" />
              <input
                type="color"
                value={highlightColor}
                onChange={(e) => {
                  setHighlightColor(e.target.value);
                  restoreSelection();
                  handleFormat('hiliteColor', e.target.value, false);
                }}
                className="w-3.5 h-3.5 p-0 border-0 bg-transparent cursor-pointer"
              />
            </label>
            <button
              type="button"
              onClick={() => handleFormat('removeFormat')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Clear Formatting"
            >
              <RemoveFormatting className="w-3.5 h-3.5" />
            </button>
            <span className="w-px h-4 bg-slate-300 dark:bg-zinc-700 mx-1" />

            <button
              type="button"
              onClick={() => handleFormat('insertUnorderedList')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Bullet List"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('insertOrderedList')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Numbered List"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('outdent')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Decrease Indent"
            >
              <IndentDecrease className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('indent')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Increase Indent"
            >
              <IndentIncrease className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('formatBlock', '<blockquote>')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Quote"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('insertHorizontalRule')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Horizontal Line"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-px h-4 bg-slate-300 dark:bg-zinc-700 mx-1" />

            <button
              type="button"
              onClick={handleInsertLink}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Insert Link"
            >
              <Link className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('unlink')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Remove Link"
            >
              <Unlink className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleInsertTable}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Insert Table"
            >
              <Table className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={isProcessingImage}
              onClick={handleOpenImageModal}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 hover:bg-teal-50 dark:hover:bg-teal-950/50 rounded-lg text-xs font-semibold text-teal-700 dark:text-teal-300 border border-teal-200/80 dark:border-teal-800/80 bg-teal-50/60 dark:bg-teal-950/30 disabled:opacity-50 cursor-pointer transition-colors"
              title="Insert Image (Local File, Drag & Drop, or URL)"
            >
              {isProcessingImage ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-600" />
              ) : (
                <ImageIcon className="w-3.5 h-3.5" />
              )}
              <span>Add Image</span>
            </button>
            <span className="w-px h-4 bg-slate-300 dark:bg-zinc-700 mx-1" />

            <button
              type="button"
              onClick={() => handleFormat('justifyLeft')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Align Left"
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('justifyCenter')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Align Center"
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('justifyRight')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Align Right"
            >
              <AlignRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleFormat('justifyFull')}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded text-slate-700 dark:text-zinc-300"
              title="Justify"
            >
              <AlignJustify className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setPastePlainText((prev) => !prev)}
              title={
                pastePlainText
                  ? 'Plain Text Paste active (click to preserve exact rich formatting on paste)'
                  : 'Rich Paste active (preserves exact copied formatting; click to paste plain text only)'
              }
              className={`ml-auto px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                pastePlainText
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                  : 'bg-teal-50 dark:bg-teal-950/50 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300'
              }`}
            >
              {pastePlainText ? 'Paste: Plain Text' : 'Paste: Keep Style'}
            </button>
          </div>
        )}

        {/* Work Area */}
        <div className={isFullscreen ? 'flex-1 overflow-y-auto' : ''}>
          {activeTab === VIEW_MODES.EDITOR && (
            <div className="bg-slate-50/50 dark:bg-zinc-950/50 p-4 sm:p-6">
              <div
                ref={editableRef}
                contentEditable={!disabled}
                suppressContentEditableWarning
                onInput={(e) => setEditorData(e.currentTarget.innerHTML)}
                onPaste={handlePaste}
                onDragOver={(e) => {
                  if (e.dataTransfer?.types?.includes('Files')) {
                    e.preventDefault();
                  }
                }}
                onDrop={handleEditorDrop}
                onKeyDown={handleEditorKeyDown}
                data-placeholder={placeholder}
                className="rte-prose-editor ck-content w-full max-w-4xl mx-auto bg-white dark:bg-[#0f0f11] text-slate-900 dark:text-zinc-100 p-8 rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm leading-relaxed"
              />
            </div>
          )}

          {activeTab === VIEW_MODES.PREVIEW && (
            <div className="bg-slate-100 dark:bg-zinc-950 p-6 min-h-[480px]">
              {editorData.trim() ? (
                <div className="w-full max-w-4xl mx-auto bg-white dark:bg-[#0f0f11] text-slate-900 dark:text-zinc-100 rounded-2xl shadow-sm border border-slate-200 dark:border-zinc-800 p-8">
                  <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-4">
                    {docTitle || 'Untitled Blog Post'}
                  </h1>
                  <div
                    className="ck-content select-text leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: editorData }}
                  />
                </div>
              ) : (
                <EmptyState message="Document is empty. Switch to the Editor tab to start drafting." />
              )}
            </div>
          )}

          {activeTab === VIEW_MODES.HTML && (
            <div className="bg-slate-950 dark:bg-black text-slate-100 p-6 font-mono text-xs overflow-x-auto min-h-[480px] flex flex-col">
              <div className="flex justify-between items-center mb-4 text-slate-400 border-b border-slate-800 pb-3">
                <span className="font-semibold text-slate-300 tracking-wide">
                  HTML SOURCE EDITOR (LIVE SYNC)
                </span>
                <button
                  type="button"
                  onClick={() => copy(editorData || '')}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-slate-300 hover:text-white bg-slate-800/70 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy Code
                    </>
                  )}
                </button>
              </div>
              <textarea
                value={editorData || ''}
                onChange={(e) => setEditorData(e.target.value)}
                disabled={disabled}
                spellCheck={false}
                placeholder="<!-- Enter or paste raw HTML here -->"
                className="w-full flex-1 min-h-[400px] bg-transparent text-slate-100 font-mono text-xs leading-relaxed outline-none resize-y border border-slate-800 rounded-xl p-4 focus:border-teal-500"
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-2.5 bg-slate-50 dark:bg-zinc-900/60 border-t border-slate-200/80 dark:border-zinc-800 text-xs text-slate-400 dark:text-zinc-500 flex items-center justify-between">
          <span className="hidden sm:inline">
            Press <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 font-sans text-[10px]">Ctrl/⌘ S</kbd> to save
          </span>
          <span className="sm:hidden">RichText Studio</span>
          <span>
            Status:{' '}
            <span className={isDirty ? 'text-amber-500 font-medium' : ''}>
              {isSubmitting ? 'Saving…' : isDirty ? 'Drafting' : stats.isEmpty ? 'Empty' : 'Saved'}
            </span>
          </span>
        </div>
      </div>

      <Toast open={toast.open} message={toast.message} variant={toast.variant} onClose={closeToast} />

      <ConfirmDialog
        open={confirmOpen}
        title="Clear this document?"
        message="This will remove the title and all content. This action cannot be undone."
        confirmLabel="Clear"
        cancelLabel="Cancel"
        onConfirm={confirmClear}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Insert Image Modal */}
      {imageModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm"
          onClick={() => setImageModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Insert Image into Article
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setImageModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Self-Contained Image Picker / Drag & Drop / Direct URL */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Select Local Image or Paste Image URL
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingModalImage(true);
                }}
                onDragLeave={() => setIsDraggingModalImage(false)}
                onDrop={async (e) => {
                  e.preventDefault();
                  setIsDraggingModalImage(false);
                  const file = e.dataTransfer?.files?.[0];
                  await handleModalImageFile(file);
                }}
                className={`rounded-2xl border p-3.5 transition-all bg-slate-50/70 dark:bg-zinc-950/60 ${
                  isDraggingModalImage
                    ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/30 ring-2 ring-teal-500/20'
                    : 'border-slate-200 dark:border-zinc-800'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-center gap-3.5">
                  <div className="relative w-24 h-20 rounded-xl shrink-0 overflow-hidden border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 flex items-center justify-center">
                    {isProcessingImage ? (
                      <Loader2 className="w-5 h-5 text-teal-500 animate-spin" />
                    ) : imageUrlDraft ? (
                      <>
                        <img
                          src={imageUrlDraft}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setImageUrlDraft('')}
                          title="Clear image"
                          className="absolute top-1 right-1 p-0.5 rounded-full bg-slate-900/75 text-white hover:bg-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-400 opacity-60" />
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={modalFileInputRef}
                        type="file"
                        accept="image/*,.svg,.ico"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          await handleModalImageFile(file);
                        }}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={isProcessingImage}
                        onClick={() => modalFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white cursor-pointer disabled:opacity-60"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {isProcessingImage
                          ? 'Processing...'
                          : imageUrlDraft
                          ? 'Replace File'
                          : 'Choose Image File'}
                      </button>
                      <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                        {onImageUpload ? 'or drag & drop' : 'auto-compressed locally (no server upload needed)'}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={imageUrlDraft}
                      onChange={(e) => setImageUrlDraft(e.target.value)}
                      placeholder="Or paste any image URL (https://...)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs text-slate-900 dark:text-zinc-100 outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Caption / Alt Text (Optional)
              </label>
              <input
                type="text"
                value={imageCaptionDraft}
                onChange={(e) => setImageCaptionDraft(e.target.value)}
                placeholder="Describe this image or diagram..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-slate-900 dark:text-zinc-100 outline-none focus:border-teal-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Image Width
                </label>
                <select
                  value={imageWidthDraft}
                  onChange={(e) => setImageWidthDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-slate-900 dark:text-zinc-100 outline-none focus:border-teal-500"
                >
                  <option value="100%">Full Width (100%)</option>
                  <option value="75%">Large (75%)</option>
                  <option value="50%">Medium (50%)</option>
                  <option value="35%">Compact (35%)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                  Alignment
                </label>
                <select
                  value={imageAlignDraft}
                  onChange={(e) => setImageAlignDraft(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs text-slate-900 dark:text-zinc-100 outline-none focus:border-teal-500"
                >
                  <option value="center">Center</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setImageModalOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmInsertImage}
                className="px-4 py-2 text-xs font-semibold rounded-xl text-white bg-teal-600 hover:bg-teal-700 cursor-pointer shadow-xs"
              >
                Insert Image
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

SharedRichTextEditor.propTypes = {
  initialTitle: PropTypes.string,
  initialValue: PropTypes.string,
  initialActive: PropTypes.bool,
  defaultTab: PropTypes.oneOf(Object.values(VIEW_MODES)),
  initialViewMode: PropTypes.oneOf(Object.values(VIEW_MODES)),
  placeholder: PropTypes.string,
  titlePlaceholder: PropTypes.string,
  submitButtonText: PropTypes.string,
  minHeight: PropTypes.string,
  className: PropTypes.string,
  maxWords: PropTypes.number,
  disabled: PropTypes.bool,
  status: PropTypes.oneOf(Object.values(STATUS)),
  onSubmit: PropTypes.func,
  onChange: PropTypes.func,
  onActiveChange: PropTypes.func,
  onImageUpload: PropTypes.func,
  maxImageSizeMB: PropTypes.number,
  maxImageWidth: PropTypes.number,
  imageQuality: PropTypes.number,
};

export { VIEW_MODES, STATUS };
export default SharedRichTextEditor;
