import { useEffect, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { SimulationPreviewData } from './types';
import { previewViews } from './views';

/** A looping, non-interactive preview (e.g. the lesson hero picture). Stays still with reduced motion. */
export default function SimulationPreviewIsland({ data, label }: { data: SimulationPreviewData; label: string }) {
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const View = previewViews[data.view];

  useEffect(() => {
    if (reduceMotion || data.frames.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % data.frames.length), data.intervalMs ?? 2600);
    return () => clearInterval(timer);
  }, [reduceMotion, data.frames.length, data.intervalMs]);

  if (!View) throw new Error(`Unknown preview view "${data.view}"`);

  return (
    <div
      className="card mx-auto mt-11 max-w-[820px] rounded-[28px] px-[clamp(20px,4vw,48px)] py-[clamp(28px,5vw,56px)] text-center"
      role="img"
      aria-label={label}
    >
      <View frame={data.frames[index] as never} frameIndex={index} />
    </div>
  );
}
