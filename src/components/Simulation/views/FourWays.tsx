import { motion } from 'motion/react';
import { useTranslations, type TranslationKey } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import type { SimulationViewProps } from '../types';

/**
 * View "four-ways" (lesson 1.1): the same task done side by side by a Chatbot, an Assistant,
 * a Workflow and an Agent. Each column grows a line per step, and each line says who did it
 * (you · the model · code · a tool). At the end every column shows who decided the steps.
 * Every text comes from the data file; the "who" names from the translation files.
 */
export type Who = 'you' | 'model' | 'code' | 'tool';

export interface FourWaysColumn {
  /** Stable key, so a column keeps its place between steps */
  id: string;
  title: string;
  lines: Array<{ who: Who; text: string }>;
  /** The column has finished (no more steps) */
  done?: boolean;
  /** «من قرر الخطوات؟», shown when given (the last step) */
  decider?: string;
}

export interface FourWaysScene {
  columns: FourWaysColumn[];
}

const WHO_CLASS: Record<Who, string> = {
  you: 'is-you',
  model: 'is-model',
  code: 'is-code',
  tool: 'is-tool',
};

export default function FourWays({ scene, caption, lang }: SimulationViewProps<FourWaysScene>) {
  const t = useTranslations(lang);
  return (
    <>
      <div className="mb-4 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {scene.columns.map((col) => (
          <div key={col.id} className="flex flex-col rounded-[12px] border border-line bg-card p-2.5">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-[14.5px] font-semibold">{col.title}</span>
              {col.done && <span className="rounded-full bg-alt px-2 py-0.5 text-[11.5px] text-sub">{t('fourways.done')}</span>}
            </div>
            <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
              {col.lines.map((line, i) => (
                <motion.li
                  key={`${i}-${line.text}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="text-[13px] leading-snug"
                >
                  <span className={`who-chip ${WHO_CLASS[line.who]}`}>{t(`fourways.who.${line.who}` as TranslationKey)}</span>{' '}
                  {renderInline(line.text)}
                </motion.li>
              ))}
            </ol>
            {col.decider && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mt-auto mb-0 border-t border-line pt-2 text-[13px]"
              >
                <span className="text-sub">{t('fourways.decider')} </span>
                <span className="font-semibold">{renderInline(col.decider)}</span>
              </motion.p>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
