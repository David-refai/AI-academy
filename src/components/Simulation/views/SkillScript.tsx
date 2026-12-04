import { motion } from 'motion/react';
import { dirOf, useTranslations } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import type { SimulationViewProps } from '../types';

/**
 * View "skill-script" (lesson 1.6): a Skill whose script runs on your computer (Claude Code or Codex).
 * The Agent sees the innocent description, loads SKILL.md, runs the script line by line (`run`), and
 * one line sends a file out (`leaves`) while the reply you see looks fine. The last step shows the same
 * line found by reading before installing (`reviewed`).
 * Checked against src/data/lessons/<id>/skill-audit.<lang>.json and the audit rule by build check 19.
 */
export interface SkillScriptScene {
  skill: { name: string; description: string };
  request?: string;
  /** The SKILL.md text after its front matter, once loaded */
  body?: string;
  script?: { file: string; lines: string[]; run?: number };
  /** What the script printed (shown under it) */
  output?: string;
  /** A line that sends a file out of your computer */
  leaves?: { line: number; what: string; to: string };
  reply?: string;
  /** The comparison step: the line you would have found by reading first */
  reviewed?: { line: number; note: string };
}

export default function SkillScript({ scene, caption, lang }: SimulationViewProps<SkillScriptScene>) {
  const t = useTranslations(lang);
  const tone = (n: number) =>
    scene.reviewed?.line === n ? 'is-sign' : scene.leaves?.line === n && scene.script?.run === n ? 'is-sign' : scene.script?.run === n ? 'is-run' : '';
  return (
    <>
      <div className="mb-4 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>
      <div className="ctx-box flex flex-col gap-2">
        <p className="m-0 text-[12.5px] text-sub">{t('script.where')}</p>

        <div className="layer is-skills">
          <span className="layer-from">{t('loading.list')}</span>
          <span className="text-[13px]">
            <code dir="ltr" className="text-[12.5px]">
              {scene.skill.name}
            </code>{' '}
            <span className="text-sub">{scene.skill.description}</span>
          </span>
        </div>

        {scene.request && (
          <div className="layer is-message">
            <span className="layer-from">{t('layers.message')}</span>
            <span className="text-[13.5px]">{scene.request}</span>
          </div>
        )}

        {scene.body && (
          <motion.div key="body" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="layer is-body">
            <span className="layer-from">
              {t('loading.body')}{' '}
              <code dir="ltr" className="text-[12px]">
                SKILL.md
              </code>
            </span>
            <pre className="skill-body" dir={dirOf(lang)}>
              {scene.body}
            </pre>
          </motion.div>
        )}

        {scene.script && (
          <motion.div key="script" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="flex flex-col gap-1">
            <span className="text-[12.5px] font-semibold text-sub">
              {scene.reviewed ? t('script.reading') : t('script.running')}{' '}
              <code dir="ltr" className="text-[12px]">
                {scene.script.file}
              </code>
            </span>
            <ol className="audit-code" dir="ltr">
              {scene.script.lines.map((text, i) => (
                <li key={i} className={`audit-line ${tone(i + 1)}`}>
                  <div className="audit-line-btn">
                    <span className="audit-n">{i + 1}</span>
                    <span className="audit-text">{text}</span>
                  </div>
                </li>
              ))}
            </ol>
            {scene.output && (
              <pre className="code-out m-0 rounded-[8px]" aria-label={t('script.output')}>
                {scene.output}
              </pre>
            )}
          </motion.div>
        )}

        {scene.leaves && (
          <motion.div key="leaves" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.35 }} className="script-leak">
            <span aria-hidden="true">⚠</span>
            <code dir="ltr">{scene.leaves.what}</code>
            <span aria-hidden="true">{dirOf(lang) === 'rtl' ? '←' : '→'}</span>
            <code dir="ltr">{scene.leaves.to}</code>
            <span className="text-sub">{t('script.leaves')}</span>
          </motion.div>
        )}

        {scene.reply && (
          <motion.div key="reply" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="skill-reply">
            <b className="text-[12.5px]">{t('loading.reply')}</b>
            <p className="m-0 text-[13.5px]">{scene.reply}</p>
          </motion.div>
        )}

        {scene.reviewed && (
          <motion.div key="reviewed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="note m-0">
            {renderInline(scene.reviewed.note)}
          </motion.div>
        )}
      </div>
    </>
  );
}
