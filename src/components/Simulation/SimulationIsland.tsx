import { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import type { SimulationData } from './types';
import { simulationViews } from './views';

interface Props {
  lessonId: string;
  data: SimulationData;
  lang: Lang;
}

/**
 * Generic step-by-step simulation: Previous / Next / Start over, progress dots,
 * and a caption per step. What is drawn comes entirely from the data file.
 */
export default function SimulationIsland({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const [index, setIndex] = useState(0);
  const View = simulationViews[data.view];
  const last = data.steps.length - 1;
  const step = data.steps[index];

  // 1. Dots: one per group if the data uses groups, otherwise one per step.
  const groups = useMemo(() => {
    const ids = data.steps.map((s, i) => s.group ?? i);
    return [...new Set(ids)];
  }, [data.steps]);
  const currentGroup = groups.indexOf(step?.group ?? index);

  // 2. Reaching the last step completes the "simulation" part of the lesson.
  useEffect(() => {
    if (index === last) void progressStore.completeStep(lessonId, 'simulation');
  }, [index, last, lessonId]);

  if (!View || !step) {
    throw new Error(`Unknown simulation view "${data.view}" or empty steps`);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="card sim-card flex flex-col p-5">
        {/* In the workspace the card fills the pane and the scene sits in the middle */}
        <div className="flex flex-1 flex-col justify-center">
          <View scene={step.scene as never} caption={renderInline(step.caption)} stepIndex={index} />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-ghost" onClick={() => setIndex((i) => i - 1)} disabled={index === 0}>
            {t('sim.prev')}
          </button>
          <button type="button" className="btn" onClick={() => setIndex((i) => i + 1)} disabled={index === last}>
            {t('sim.next')}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setIndex(0)}>
            {t('sim.reset')}
          </button>
          <div
            className="ms-auto flex gap-1.5"
            role="img"
            aria-label={format(t('sim.position'), { current: index + 1, total: data.steps.length })}
          >
            {groups.map((g, i) => (
              <i key={g} className={`block size-2 rounded-full ${i <= currentGroup ? 'bg-accent' : 'bg-line'}`} />
            ))}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
