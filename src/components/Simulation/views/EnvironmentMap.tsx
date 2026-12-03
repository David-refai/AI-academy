import { motion } from 'motion/react';
import { renderInline } from '@/lib/inline-markup';
import type { SimulationViewProps } from '../types';

/**
 * View "environment-map" (lesson 0.0, «أين يعيش كل شيء»): your computer as a frame with boxes
 * inside (system Python, .venv, Ollama…), an optional box outside it (a home server, dashed),
 * and the path a request takes as a row of chips. Every text comes from the data file.
 */
export interface EnvBox {
  /** Stable key, so a box keeps its place between steps */
  id: string;
  label: string;
  /** Second line, e.g. a path or an address (shown left to right) */
  sub?: string;
  /** "active" = what this step is about; "dim" = there, but not the point now */
  state?: 'active' | 'normal' | 'dim';
}

export interface EnvironmentMapScene {
  /** Name of the frame, e.g. "جهازك" */
  computer: string;
  boxes: EnvBox[];
  /** A box outside the computer (dashed: optional) */
  outside?: EnvBox | null;
  /** The path of a command or request, e.g. ["check_setup.py", ".venv", "localhost:11434", "Ollama"] */
  flow?: string[];
}

const boxClass = (state: EnvBox['state'] = 'normal') =>
  [
    'rounded-[12px] border px-3 py-2.5 transition-[opacity,border-color,background-color] duration-300',
    state === 'active' ? 'border-accent bg-[color-mix(in_srgb,var(--blue)_10%,transparent)]' : 'border-line bg-card',
    state === 'dim' ? 'opacity-40' : 'opacity-100',
  ].join(' ');

function Box({ box, dashed = false }: { box: EnvBox; dashed?: boolean }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35 }}
      className={`${boxClass(box.state)} ${dashed ? 'border-dashed' : ''}`}
    >
      <div className="text-[14.5px] font-semibold">{renderInline(box.label)}</div>
      {box.sub && (
        <div dir="ltr" className="mt-0.5 text-start font-mono text-[12px] text-sub [overflow-wrap:anywhere]">
          {box.sub}
        </div>
      )}
    </motion.div>
  );
}

export default function EnvironmentMap({ scene, caption, lang }: SimulationViewProps<EnvironmentMapScene>) {
  const arrow = lang === 'ar' ? '←' : '→';
  return (
    <>
      <div className="mb-4 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="rounded-[16px] border-2 border-line p-3">
          <div className="mb-2 text-[13px] font-semibold text-sub">{scene.computer}</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {scene.boxes.map((box) => (
              <Box key={box.id} box={box} />
            ))}
          </div>
        </div>
        {scene.outside && (
          <div className="self-center sm:w-[180px]">
            <Box box={scene.outside} dashed />
          </div>
        )}
      </div>
      {scene.flow && scene.flow.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[13px]" aria-label={scene.flow.join(` ${arrow} `)}>
          {scene.flow.map((step, i) => (
            <span key={`${i}-${step}`} className="contents">
              {i > 0 && (
                <span aria-hidden="true" className="text-sub">
                  {arrow}
                </span>
              )}
              <bdi className="rounded-full bg-alt px-2.5 py-1 font-mono text-[12.5px]">{step}</bdi>
            </span>
          ))}
        </div>
      )}
    </>
  );
}
