import { motion } from 'motion/react';
import { AccessChip, OutcomeChip } from '@/components/ToolPermissions/ToolPermissionsIsland';
import type { Access, Outcome, Setting } from '@/components/ToolPermissions/types';
import { format, useTranslations, type TranslationKey } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import type { SimulationViewProps } from '../types';

type Stop = 'you' | 'agent' | 'tool' | 'result';

/**
 * View "request-journey" (lesson 1.4): a request travels you → the Agent → a tool → the result.
 * `call` is a tool call with its setting and what happens (src/lib/tool-permissions.ts); an approval
 * card shows what you decided. `read` is what a tool brought back into the context, with any text
 * hidden in it. `route: "browser"` is the same journey through a browser Agent: the tool is the page.
 * Checked against the permission rule and the lesson's tools by build check 14.
 */
export interface RequestJourneyScene {
  route: 'connector' | 'browser';
  active: Stop[];
  request: string;
  call?: { tool: string; access: Access; setting: Setting; outcome: Outcome; args?: string; decision?: 'approved' | 'declined' };
  read?: { from: string; text: string; hidden?: string };
  /** One line per tool call of the story so far (`tool` lets build check 14 compare it with the rule) */
  log?: Array<{ tool: string; text: string; outcome: Outcome; decision?: 'approved' | 'declined' }>;
}

const STOPS: Stop[] = ['you', 'agent', 'tool', 'result'];

export default function RequestJourney({ scene, caption, lang }: SimulationViewProps<RequestJourneyScene>) {
  const t = useTranslations(lang);
  const stopName = (s: Stop) => t(`journey.${scene.route === 'browser' && (s === 'tool' || s === 'result') ? `browser.${s}` : s}` as TranslationKey);
  const decision = (d: 'approved' | 'declined') => (
    <span className={`journey-decision is-${d}`}>{t(`journey.${d}` as TranslationKey)}</span>
  );
  return (
    <>
      <div className="mb-4 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>
      <ol className="journey" aria-label={t('journey.label')}>
        {STOPS.map((s, i) => (
          <li key={s} className="flex items-center">
            {i > 0 && (
              <span aria-hidden="true" className="journey-arrow">
                ←
              </span>
            )}
            <span className={`journey-stop ${scene.active.includes(s) ? 'is-active' : ''}`}>{stopName(s)}</span>
          </li>
        ))}
      </ol>
      <div className="ctx-box mt-3 flex flex-col gap-2">
        <p className="m-0 text-[13.5px]">
          <b>{t('journey.request')}</b> {renderInline(scene.request)}
        </p>

        {scene.read && (
          <motion.div key={scene.read.text} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="layer">
            <span className="layer-from">{format(t('journey.readFrom'), { from: scene.read.from })}</span>
            <span className="text-[13.5px]">{renderInline(scene.read.text)}</span>
            {scene.read.hidden && (
              <span className="journey-hidden">
                <b>{t(scene.route === 'browser' ? 'journey.hiddenPage' : 'journey.hidden')}</b> {renderInline(scene.read.hidden)}
              </span>
            )}
          </motion.div>
        )}

        {scene.call && (
          <motion.div key={scene.call.tool + scene.call.outcome} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="journey-call">
            <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
              <code dir="ltr" className="text-[13px]">
                {scene.call.tool}
              </code>
              <AccessChip value={scene.call.access} lang={lang} />
              <span className={`setting-chip is-${scene.call.setting}`}>{t(`perm.setting.${scene.call.setting}` as TranslationKey)}</span>
              <span aria-hidden="true">←</span>
              <OutcomeChip value={scene.call.outcome} lang={lang} />
            </p>
            {scene.call.args && <p className="mt-1 mb-0 text-[13px] text-sub">{renderInline(scene.call.args)}</p>}
            {scene.call.decision && (
              <div className="journey-approval">
                <span className="text-[12.5px] font-semibold">{t('journey.approval')}</span>
                {decision(scene.call.decision)}
              </div>
            )}
          </motion.div>
        )}

        {scene.log && (
          <div>
            <p className="m-0 mb-1 text-[12.5px] font-semibold text-sub">{t('journey.log')}</p>
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {scene.log.map((l) => (
                <li key={l.text} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px]">
                  <OutcomeChip value={l.outcome} lang={lang} />
                  {l.decision && decision(l.decision)}
                  <span>{renderInline(l.text)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}

