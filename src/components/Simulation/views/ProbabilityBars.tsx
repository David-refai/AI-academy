import { motion } from 'motion/react';
import type { SimulationViewProps } from '../types';

/**
 * View "probability-bars": a text being written, with candidate next words
 * as horizontal bars (lesson 1.1, and any "model picks among options" scene).
 */
export interface ProbabilityBarsScene {
  /** The text so far, e.g. "أحب أن أشرب" */
  text: string;
  /** Word just added to the text (highlighted), or null */
  added?: string | null;
  /** Candidates with their probability in percent */
  bars: Array<{ label: string; value: number }>;
  /** Show the bars (false = the model is still reading) */
  showBars: boolean;
  /** Index of the chosen bar, or null if nothing is chosen yet */
  pick?: number | null;
}

export default function ProbabilityBars({ scene, caption }: SimulationViewProps<ProbabilityBarsScene>) {
  const pick = scene.pick ?? null;
  return (
    <>
      <div className="min-h-[1.6em] text-[26px] leading-[1.4] font-semibold">
        {scene.text}
        {scene.added && <span className="text-accent"> {scene.added}</span>}
      </div>
      <div className="mt-2 mb-5 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>
      <div className="grid gap-2.5">
        {scene.bars.map((bar, i) => {
          const picked = pick === i;
          const dimmed = pick !== null && !picked;
          return (
            <div
              key={`${i}-${bar.label}`}
              className={[
                'grid grid-cols-[5.5em_minmax(0,1fr)_3em] items-center gap-3 text-[14.5px] transition-opacity duration-400',
                picked && 'font-semibold text-accent',
                // While the model reads, the empty tracks stay in place (no blank card)
                !scene.showBars ? 'opacity-60' : dimmed ? 'opacity-35' : 'opacity-100',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-hidden={!scene.showBars}
            >
              <span className={scene.showBars ? '' : 'invisible'}>{bar.label}</span>
              <div className="h-[28px] overflow-hidden rounded-[8px] bg-alt">
                <motion.div
                  className="h-full rounded-[8px]"
                  style={{ background: picked ? 'var(--blue)' : 'color-mix(in srgb, var(--blue) 30%, transparent)' }}
                  initial={{ width: 0 }}
                  animate={{ width: scene.showBars ? `${bar.value}%` : 0 }}
                  transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
                />
              </div>
              <span className={`text-left text-sub tabular-nums ${scene.showBars ? '' : 'invisible'}`}>{bar.value}%</span>
            </div>
          );
        })}
      </div>
    </>
  );
}
