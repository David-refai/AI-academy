import { motion } from 'motion/react';
import { renderInline } from '@/lib/inline-markup';
import type { SimulationViewProps } from '../types';

/**
 * View "agent-loop" (lesson 1.0, reused in 3.3): the agent loop as boxes in a row
 * (you · the program · the model · the tools), what travels between two of them in this step,
 * and the message list as it grows. Every text comes from the data file.
 */
export interface LoopBox {
  /** Stable key, also used by `packet.from` / `packet.to` */
  id: string;
  label: string;
  /** Second line, e.g. the tool names */
  sub?: string;
}

export interface LoopMessage {
  /** "user" · "assistant" · "tool" (shown as is, like in the API) */
  role: string;
  text: string;
}

export interface AgentLoopScene {
  boxes: LoopBox[];
  /** The box this step is about */
  active: string;
  /** What travels in this step */
  packet?: { from: string; to: string; text: string };
  /** The tool the model asks for in this step (checked against the Mock LLM at build time) */
  call?: string;
  /** This step is the final answer (checked too) */
  answer?: boolean;
  messages: LoopMessage[];
}

export default function AgentLoop({ scene, caption, stepIndex, lang }: SimulationViewProps<AgentLoopScene>) {
  const arrow = lang === 'ar' ? '←' : '→';
  const label = (id: string) => scene.boxes.find((b) => b.id === id)?.label ?? id;
  return (
    <>
      <div className="mb-4 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>

      {/* 1. The parts of the loop */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {scene.boxes.map((box) => {
          const on = box.id === scene.active;
          const touched = on || box.id === scene.packet?.from || box.id === scene.packet?.to;
          return (
            <div
              key={box.id}
              className={[
                'rounded-[12px] border px-3 py-2.5 transition-[opacity,border-color,background-color] duration-300',
                on ? 'border-accent bg-[color-mix(in_srgb,var(--blue)_10%,transparent)]' : 'border-line bg-card',
                touched ? 'opacity-100' : 'opacity-45',
              ].join(' ')}
            >
              <div className="text-[14.5px] font-semibold">{renderInline(box.label)}</div>
              {box.sub && <div className="mt-0.5 text-[12.5px] text-sub">{renderInline(box.sub)}</div>}
            </div>
          );
        })}
      </div>

      {/* 2. What travels now */}
      {scene.packet && (
        <motion.div
          key={stepIndex}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-3 flex flex-wrap items-center gap-1.5 text-[13px]"
        >
          <span className="font-semibold">{label(scene.packet.from)}</span>
          <span aria-hidden="true" className="text-sub">
            {arrow}
          </span>
          <span className="font-semibold">{label(scene.packet.to)}</span>
          <bdi className="rounded-full bg-alt px-2.5 py-1 font-mono text-[12.5px] [overflow-wrap:anywhere]">{scene.packet.text}</bdi>
        </motion.div>
      )}

      {/* 3. The message list so far */}
      <ol className="mt-4 mb-0 flex list-none flex-col gap-1 border-t border-line ps-0 pt-3">
        {scene.messages.map((m, i) => (
          <motion.li
            key={`${i}-${m.role}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="flex items-baseline gap-2 text-[13.5px]"
          >
            <span dir="ltr" className="w-[72px] shrink-0 font-mono text-[12px] text-sub">
              {m.role}
            </span>
            <bdi className="[overflow-wrap:anywhere]">{renderInline(m.text)}</bdi>
          </motion.li>
        ))}
      </ol>
    </>
  );
}
