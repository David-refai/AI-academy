import { motion } from 'motion/react';
import type { Place } from '@/components/ContextReach/types';
import { useTranslations, type TranslationKey } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import type { SimulationViewProps } from '../types';

/**
 * View "context-layers" (lesson 1.3): what is in the context when a chat starts, layer on layer
 * (project instructions, project files, memory), then your message. `missing` is what does not come
 * along automatically, `saved` a note the Agent saved to memory after the chat. The model box beside
 * it never changes: only the text added to the context does. Checked against the reach rule
 * (src/lib/context-reach.ts) by build check 13.
 */
export interface ContextLayersScene {
  /** Where this chat is: a plain chat, a chat in the project, or a temporary chat */
  where: 'plain' | 'project' | 'temporary';
  title: string;
  layers: Array<{ from: Exclude<Place, 'chat' | 'temporary'> | 'memory' | 'message'; text: string }>;
  /** Kept in one earlier chat only: not added automatically */
  missing?: Array<{ from: Place; text: string }>;
  saved?: string;
}

export default function ContextLayers({ scene, caption, lang }: SimulationViewProps<ContextLayersScene>) {
  const t = useTranslations(lang);
  const label = (from: string) => t((from === 'memory' || from === 'message' ? `layers.${from}` : `reach.place.${from}`) as TranslationKey);
  return (
    <>
      <div className="mb-4 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>
      <div className="layers-wrap">
        <div className="ctx-box">
          <p className="m-0 mb-0.5 text-[13px] font-semibold">{scene.title}</p>
          <p className="m-0 mb-2 text-[12.5px] text-sub">{t('layers.context')}</p>
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
            {scene.layers.map((l) => (
              <motion.li
                key={l.from + l.text}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`layer is-${l.from}`}
              >
                <span className="layer-from">
                  {label(l.from)}
                  {l.from !== 'message' && (
                    <span className={`reach-chip is-${l.from === 'memory' ? 'maybe' : 'always'}`}>
                      {t(l.from === 'memory' ? 'reach.value.maybe' : 'reach.value.always')}
                    </span>
                  )}
                </span>
                <span className="text-[13.5px]">{renderInline(l.text)}</span>
              </motion.li>
            ))}
            {scene.missing?.map((m) => (
              <li key={m.text} className="layer is-missing">
                <span className="layer-from">{t('layers.missing')}</span>
                <span className="text-[13.5px]">{renderInline(m.text)}</span>
              </li>
            ))}
          </ol>
          {scene.saved && (
            <motion.p
              key={scene.saved}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="layer-saved"
            >
              <b>{t('layers.saved')}</b> {renderInline(scene.saved)}
            </motion.p>
          )}
        </div>
        <div className="layer-model" aria-label={t('layers.model')}>
          <span className="text-[13px] font-semibold">{t('layers.model')}</span>
          <span className="text-[12.5px] text-sub">{t('layers.unchanged')}</span>
        </div>
      </div>
    </>
  );
}
