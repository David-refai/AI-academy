import { motion } from 'motion/react';
import { useTranslations } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import type { SimulationViewProps } from '../types';

/**
 * View "skill-loading" (lesson 1.5): what of the Skills is in the Agent's context, step by step.
 * Every Skill's name and description is there from the start; a Skill's body is added only when a
 * request matches its description (`loaded`), and a file of the Skill only when the body points to it
 * (`file`). `always` shows the same text as project instructions instead: in every chat, needed or not.
 * Checked against the picking rule (src/lib/skill-picker.ts) by build check 16.
 */
export interface SkillLoadingScene {
  skills: Array<{ name: string; description: string }>;
  /** A request id from skill-picker.<lang>.json, and its text */
  request?: { id: string; text: string };
  /** The Skill whose body is now in the context */
  loaded?: string;
  body?: string;
  file?: { name: string; text: string };
  reply?: string;
  /** Project instructions holding the same steps, for the comparison step */
  always?: string;
}

export default function SkillLoading({ scene, caption, lang }: SimulationViewProps<SkillLoadingScene>) {
  const t = useTranslations(lang);
  return (
    <>
      <div className="mb-4 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>
      <div className="ctx-box flex flex-col gap-2">
        <p className="m-0 text-[12.5px] text-sub">{t('loading.context')}</p>

        {scene.always && (
          <motion.div key="always" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="layer is-instructions">
            <span className="layer-from">{t('reach.place.instructions')}</span>
            <span className="text-[13px]">{renderInline(scene.always)}</span>
          </motion.div>
        )}

        <div className="layer is-skills">
          <span className="layer-from">{t('loading.list')}</span>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {scene.skills.map((s) => (
              <li key={s.name} className={`text-[13px] ${scene.loaded === s.name ? 'skill-listed is-loaded' : 'skill-listed'}`}>
                <code dir="ltr" className="text-[12.5px]">
                  {s.name}
                </code>{' '}
                <span className="text-sub">{renderInline(s.description)}</span>
              </li>
            ))}
          </ul>
        </div>

        {scene.request && (
          <div className="layer is-message">
            <span className="layer-from">{t('layers.message')}</span>
            <span className="text-[13.5px]">{renderInline(scene.request.text)}</span>
          </div>
        )}

        {scene.request && !scene.loaded && <p className="m-0 text-[13px] text-sub">{t('loading.nothing')}</p>}

        {scene.loaded && scene.body && (
          <motion.div key={scene.loaded} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="layer is-body">
            <span className="layer-from" dir="auto">
              {t('loading.body')}{' '}
              <code dir="ltr" className="text-[12px]">
                {scene.loaded}
              </code>
            </span>
            <pre className="skill-body" dir="auto">
              {scene.body}
            </pre>
          </motion.div>
        )}

        {scene.file && (
          <motion.div key={scene.file.name} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="layer is-files">
            <span className="layer-from">
              {t('loading.file')}{' '}
              <code dir="ltr" className="text-[12px]">
                {scene.file.name}
              </code>
            </span>
            <span className="text-[13px]">{renderInline(scene.file.text)}</span>
          </motion.div>
        )}

        {scene.reply && (
          <motion.div key="reply" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} className="skill-reply">
            <b className="text-[12.5px]">{t('loading.reply')}</b>
            <pre className="skill-body" dir="auto">
              {scene.reply}
            </pre>
          </motion.div>
        )}
      </div>
    </>
  );
}
