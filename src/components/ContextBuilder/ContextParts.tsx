import { motion } from 'motion/react';
import { format, useTranslations, type Lang, type TranslationKey } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { replyText, wordCount } from '@/lib/context-builder';
import type { ContextKind, ContextLine } from './types';

/** A small colored label for the element a line came from (lesson 1.2). */
export function KindChip({ kind, lang }: { kind: ContextKind; lang: Lang }) {
  const t = useTranslations(lang);
  return <span className={`ctx-chip is-${kind}`}>{t(`ctx.kind.${kind}` as TranslationKey)}</span>;
}

/** «كل ما يعرفه الـ Agent الآن»: the prompt, one line per element. */
export function PromptBox({ lines, lang }: { lines: ContextLine[]; lang: Lang }) {
  const t = useTranslations(lang);
  return (
    <div className="ctx-box">
      <p className="m-0 mb-1.5 text-[12.5px] text-sub">{t('ctx.sees')}</p>
      <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
        {lines.map((line) => (
          <motion.li
            key={line.text}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="text-[13.5px] leading-snug"
          >
            {line.kind && (
              <>
                <KindChip kind={line.kind} lang={lang} />{' '}
              </>
            )}
            {renderInline(line.text)}
          </motion.li>
        ))}
      </ol>
    </div>
  );
}

/** The reply, each paragraph marked with the element it came from, its word count, and the note beside it. */
export function ReplyBox({ lines, note, lang }: { lines: ContextLine[]; note?: string; lang: Lang }) {
  const t = useTranslations(lang);
  return (
    <div className="ctx-reply">
      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px] text-sub">
        <span>{t('ctx.reply')}</span>
        <span>{format(t('ctx.words'), { n: wordCount(replyText(lines)) })}</span>
      </div>
      {lines.map((line) => (
        <motion.p
          key={line.text}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className={`ctx-para ${line.kind ? `is-${line.kind}` : ''}`}
        >
          {renderInline(line.text)}
        </motion.p>
      ))}
      {note && <p className="mt-2 mb-0 text-[12.5px] text-sub">{renderInline(note)}</p>}
    </div>
  );
}
