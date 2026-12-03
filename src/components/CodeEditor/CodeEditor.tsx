import { useEffect, useRef } from 'react';
import { EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state';
import {
  Decoration,
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import {
  HighlightStyle,
  bracketMatching,
  indentOnInput,
  indentUnit,
  syntaxHighlighting,
} from '@codemirror/language';
import { python } from '@codemirror/lang-python';
import { tags } from '@lezer/highlight';

interface Props {
  /** Initial code. To replace it later, remount the editor with a new React `key`. */
  initialValue: string;
  onChange?: (code: string) => void;
  readOnly?: boolean;
  /** Accessible name, e.g. "Code editor" (comes from the translation files). */
  ariaLabel: string;
  /** 1-based line numbers to highlight, e.g. [5] (used by Investigate). */
  highlightLines?: number[];
}

// Highlighted lines: an effect sets them, a field turns them into line decorations.
const setHighlight = StateEffect.define<number[]>();
const highlightField = StateField.define({
  create: () => Decoration.none,
  update(decorations, tr) {
    for (const effect of tr.effects) {
      if (!effect.is(setHighlight)) continue;
      const builder = new RangeSetBuilder<Decoration>();
      for (const n of [...effect.value].sort((a, b) => a - b)) {
        if (n < 1 || n > tr.state.doc.lines) continue;
        const line = tr.state.doc.line(n);
        builder.add(line.from, line.from, Decoration.line({ class: 'cm-hl-line' }));
      }
      return builder.finish();
    }
    return decorations.map(tr.changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});

/** Font size and line height of the editor (also used to size the placeholder before it loads). */
const FONT_PX = 13.5;
const LINE_HEIGHT = 1.65;
const PAD_PX = 20; // .cm-scroller padding, top + bottom
/** The editor grows with its code up to this height, then scrolls inside (docs/TECH.md). */
const MAX_HEIGHT_PX = 640;

/** Height of an editor showing `code`, so the placeholder before it loads does not make the page jump. */
export function editorHeight(code: string): number {
  const lines = code.split('\n').length;
  return Math.min(MAX_HEIGHT_PX, Math.ceil(lines * FONT_PX * LINE_HEIGHT + PAD_PX));
}

// 1. Colours come from the CSS tokens in global.css, so light/dark mode just works.
const theme = EditorView.theme({
  '&': { backgroundColor: 'var(--code)', color: 'var(--ink)', maxHeight: `${MAX_HEIGHT_PX}px` },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': {
    fontFamily: 'var(--font-mono)',
    lineHeight: String(LINE_HEIGHT),
    padding: `${PAD_PX / 2}px 0`,
    overflow: 'auto',
  },
  '.cm-content': { caretColor: 'var(--blue)', padding: '0 14px 0 4px' },
  '.cm-gutters': {
    backgroundColor: 'transparent',
    color: 'color-mix(in srgb, var(--sub) 60%, transparent)',
    border: 'none',
    paddingLeft: '10px',
  },
  '.cm-activeLine, .cm-activeLineGutter': {
    backgroundColor: 'color-mix(in srgb, var(--blue) 6%, transparent)',
  },
  // The selection is blue only while the editor has focus. A selection left behind (e.g. after
  // select-all, then a click elsewhere) used to keep the whole code blue for no visible reason.
  '&.cm-focused .cm-selectionBackground, &.cm-focused ::selection': {
    backgroundColor: 'color-mix(in srgb, var(--blue) 22%, transparent) !important',
  },
  '.cm-selectionBackground': { backgroundColor: 'transparent !important' },
  '.cm-cursor': { borderLeftColor: 'var(--blue)', borderLeftWidth: '2px' },
  '.cm-hl-line': {
    backgroundColor: 'color-mix(in srgb, var(--blue) 16%, transparent)',
    boxShadow: 'inset 3px 0 0 var(--blue)',
  },
});

// 2. Same colours as the prototype: keywords blue, strings red, comments grey.
const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.definitionKeyword, tags.bool, tags.null], color: 'var(--blue)' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--code-string)' },
  { tag: tags.comment, color: 'var(--sub)', fontStyle: 'normal' },
  { tag: tags.number, color: 'var(--code-number)' },
  { tag: [tags.function(tags.variableName), tags.function(tags.definition(tags.variableName))], fontWeight: '600' },
]);

/**
 * Scroll just enough to show a highlighted line, and only vertically: the page must not
 * jump (the lesson's scrollspy would switch tools), and the code must not scroll sideways.
 * Hidden editors (another tool, or the mini copy on large screens) are left alone.
 */
function revealVertically(el: HTMLElement) {
  if (el.offsetParent === null) return;
  let box = el.parentElement;
  while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) {
    box = box.parentElement;
  }
  const r = el.getBoundingClientRect();
  // The page itself: keep clear of the sticky lesson bar (72px).
  const top = box ? box.getBoundingClientRect().top + 8 : 84;
  const bottom = box ? box.getBoundingClientRect().bottom - 8 : window.innerHeight - 8;
  const delta = r.top < top ? r.top - top : r.bottom > bottom ? r.bottom - bottom : 0;
  if (!delta) return;
  if (box) box.scrollTop += delta;
  else window.scrollBy({ top: delta });
}

/**
 * Python code editor (CodeMirror 6). Always LTR, even inside RTL pages.
 * Read-only mode is used for code examples and solutions.
 */
export default function CodeEditor({ initialValue, onChange, readOnly = false, ariaLabel, highlightLines }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!host.current) return;

    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: initialValue,
        extensions: [
          lineNumbers(),
          drawSelection(),
          bracketMatching(),
          python(),
          theme,
          highlightField,
          syntaxHighlighting(highlight),
          indentUnit.of('    '), // Python: 4 spaces
          EditorState.tabSize.of(4),
          EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
          EditorState.readOnly.of(readOnly),
          EditorView.editable.of(!readOnly),
          ...(readOnly
            ? []
            : [
                history(),
                indentOnInput(),
                highlightActiveLine(),
                highlightActiveLineGutter(),
                // Tab indents instead of leaving the editor (Esc then Tab moves focus on).
                keymap.of([...defaultKeymap, ...historyKeymap, indentWithTab]),
                EditorView.updateListener.of((update) => {
                  if (update.docChanged) onChangeRef.current?.(update.state.doc.toString());
                }),
              ]),
        ],
      }),
    });

    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // The editor is created once; a new initialValue means a new `key` from the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update highlighted lines without recreating the editor.
  const highlightKey = (highlightLines ?? []).join(',');
  const firstHighlight = useRef(true);
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const lines = highlightLines ?? [];
    const first = lines.length ? Math.min(...lines) : 0;
    view.dispatch({ effects: setHighlight.of(lines) });
    // Scroll only when the highlight changes later, never on mount (no jump while scrolling in).
    const isFirst = firstHighlight.current;
    firstHighlight.current = false;
    if (!isFirst && first >= 1 && first <= view.state.doc.lines) {
      const { node } = view.domAtPos(view.state.doc.line(first).from);
      const line = (node instanceof Element ? node : node.parentElement)?.closest<HTMLElement>('.cm-line');
      if (line) revealVertically(line);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightKey]);

  return (
    <div
      ref={host}
      dir="ltr"
      className="text-[13.5px]"
    />
  );
}
