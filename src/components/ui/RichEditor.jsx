import { useEffect, useRef } from 'react';
import { Icon } from './RoomIcon.jsx';
import { RICH_FONTS, RICH_SIZES, richOf, fromEditor, sanitizeRich, textToRich } from '../../lib/richText.js';

const TOOLS = [
  { cmd: 'bold', icon: 'Bold', label: 'Bold (Ctrl+B)' },
  { cmd: 'italic', icon: 'Italic', label: 'Italic (Ctrl+I)' },
  { cmd: 'underline', icon: 'Underline', label: 'Underline (Ctrl+U)' },
  { cmd: 'strikeThrough', icon: 'Strikethrough', label: 'Strike through' },
  { cmd: 'insertUnorderedList', icon: 'List', label: 'Bulleted list' },
  { cmd: 'insertOrderedList', icon: 'ListOrdered', label: 'Numbered list' },
  { cmd: 'formatBlock', arg: 'blockquote', icon: 'TextQuote', label: 'Quote' },
  { cmd: 'formatBlock', arg: 'h3', icon: 'Heading', label: 'Small heading' },
];

const exec = (cmd, arg = null) => {
  try {
    document.execCommand('styleWithCSS', false, false);
    document.execCommand(cmd, false, arg);
  } catch {
    /* Older browsers: the words stay, only the formatting is skipped. */
  }
};

/**
 * A writing box with simple formatting: font, size, bold, italic, underline, strike, lists,
 * quote and a small heading. `value` is a record ({ body, rich }); `onChange` gets { body, rich }.
 * It keeps its own text while she types, so give it a new `key` to load different words.
 */
export default function RichEditor({ id, label, value, onChange, onBlur, className = '', minHeight = '14rem', autoFocus = false, placeholder = '' }) {
  const ref = useRef(null);
  const range = useRef(null);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.innerHTML = richOf(value);
    if (autoFocus) ref.current.focus();
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {
      /* not supported: the browser's own default is fine */
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const emit = () => ref.current && onChange?.(fromEditor(ref.current.innerHTML));

  // Remember where the cursor was, so the font and size menus can format that selection.
  const keep = () => {
    const sel = window.getSelection?.();
    if (sel?.rangeCount && ref.current?.contains(sel.anchorNode)) range.current = sel.getRangeAt(0).cloneRange();
  };
  const restore = () => {
    ref.current?.focus();
    const sel = window.getSelection?.();
    if (range.current && sel) {
      sel.removeAllRanges();
      sel.addRange(range.current);
    }
  };
  const run = (cmd, arg) => {
    restore();
    exec(cmd, arg);
    keep();
    emit();
  };

  return (
    <div className={`rounded-xl border border-line bg-surface-2 focus-within:ring-2 focus-within:ring-ring ${className}`}>
      <div role="toolbar" aria-label={`Formatting for ${label}`} className="flex items-center gap-1 overflow-x-auto border-b border-line p-1 sm:flex-wrap [&>*]:shrink-0">
        <label className="sr-only" htmlFor={`${id}-font`}>
          Font
        </label>
        <select
          id={`${id}-font`}
          className="min-h-11 rounded-lg border border-line px-2 text-sm"
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) run('fontName', e.target.value);
            e.target.value = '';
          }}
        >
          <option value="">Font</option>
          {RICH_FONTS.map((f) => (
            <option key={f.id} value={f.face}>
              {f.label}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor={`${id}-size`}>
          Size
        </label>
        <select
          id={`${id}-size`}
          className="min-h-11 rounded-lg border border-line px-2 text-sm"
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) run('fontSize', e.target.value);
            e.target.value = '';
          }}
        >
          <option value="">Size</option>
          {RICH_SIZES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        {TOOLS.map((t) => (
          <button
            key={t.label}
            type="button"
            title={t.label}
            aria-label={t.label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(t.cmd, t.arg)}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-ink hover:bg-line"
          >
            <Icon name={t.icon} size={16} />
          </button>
        ))}
        <button
          type="button"
          title="Clear formatting"
          aria-label="Clear formatting"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            run('removeFormat');
            run('formatBlock', 'p');
          }}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted hover:bg-line"
        >
          <Icon name="RemoveFormatting" size={16} />
        </button>
      </div>
      <div
        id={id}
        ref={ref}
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        data-placeholder={placeholder}
        className="rich-text rich-edit px-4 py-3 font-heading text-lg leading-relaxed text-ink focus:outline-none"
        style={{ minHeight }}
        onInput={emit}
        onKeyUp={keep}
        onMouseUp={keep}
        onBlur={() => {
          keep();
          emit();
          onBlur?.();
        }}
        onPaste={(e) => {
          // Pasted text keeps simple formatting only; web styles, links and pictures are left behind.
          const html = e.clipboardData?.getData('text/html');
          const text = e.clipboardData?.getData('text/plain');
          if (!html && !text) return;
          e.preventDefault();
          exec('insertHTML', html ? sanitizeRich(html) : textToRich(text));
          emit();
        }}
      />
    </div>
  );
}
