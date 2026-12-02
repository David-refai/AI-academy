import { useEffect, useState } from 'react';
import type { PreviewViewProps } from '../types';

/**
 * Preview view "candidates": a sentence with a blinking caret and the
 * candidate next words floating above it. The top one lights up after a moment.
 */
export interface CandidatesFrame {
  text: string;
  candidates: Array<{ label: string; value: string }>;
}

export default function Candidates({ frame, frameIndex }: PreviewViewProps<CandidatesFrame>) {
  const [highlight, setHighlight] = useState(false);

  useEffect(() => {
    setHighlight(false);
    const timer = setTimeout(() => setHighlight(true), 900);
    return () => clearTimeout(timer);
  }, [frameIndex]);

  return (
    <>
      <div className="mb-6.5 flex flex-wrap justify-center gap-2.5">
        {frame.candidates.map((c, i) => {
          const top = highlight && i === 0;
          return (
            <div
              key={`${frameIndex}-${i}`}
              className={[
                'rounded-[14px] px-4 py-2.5 text-[17px] transition-all duration-500',
                top ? '-translate-y-1 bg-accent/12 font-semibold text-accent opacity-100' : 'bg-alt opacity-55',
              ].join(' ')}
            >
              {c.label}
              <small className="block text-[13px] text-sub">{c.value}</small>
            </div>
          );
        })}
      </div>
      <div className="text-[clamp(26px,4.5vw,42px)] leading-[1.3] font-semibold">
        <span>{frame.text}</span>
        <span className="caret" aria-hidden="true" />
      </div>
    </>
  );
}
