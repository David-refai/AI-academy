import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { format, useTranslations } from '@/i18n';
import { applyTemperature, sampleIndex, temperatureWeights } from '@/lib/temperature';
import type { SimulationViewProps } from '../types';

/**
 * View "temperature-bars" (lesson 1.2): the learned probabilities of the next word, reshaped by
 * Temperature with the same formula as the lesson's code (src/lib/temperature.ts).
 */
export interface TemperatureBarsScene {
  /** The text so far, e.g. "أحب أن أشرب" */
  text: string;
  /** The learned probabilities in percent (Temperature = 1) */
  bars: Array<{ label: string; value: number }>;
  temperature: number;
  /** "weights": step 1 of the formula (before dividing), "shares": the final percentages */
  show: 'weights' | 'shares';
  /** Free play: a slider, quick buttons, and «generate 10 times» */
  free?: boolean;
  /** The numbers this step must show, rounded to 1 decimal: checked at build time against the formula */
  expect?: number[];
}

const QUICK = [0.2, 1.5];
const SLIDER = { min: 0, max: 2, step: 0.1 };

/** 55 → "55", 74.66 → "74.7", 3025 → "3025" */
const num = (n: number) => String(Math.round(n * 10) / 10);

export default function TemperatureBars({ scene, caption, stepIndex, lang }: SimulationViewProps<TemperatureBarsScene>) {
  const t = useTranslations(lang);
  const [temperature, setTemperature] = useState(scene.temperature);
  const [tally, setTally] = useState<number[] | null>(null);

  // A new step starts from its own temperature, with no draws yet.
  useEffect(() => {
    setTemperature(scene.temperature);
    setTally(null);
  }, [stepIndex, scene.temperature]);

  const values = scene.bars.map((b) => b.value);
  const shares = applyTemperature(values, temperature);
  const weights = temperatureWeights(values, temperature);
  const showWeights = scene.show === 'weights';
  const total = weights.reduce((a, b) => a + b, 0);
  const top = shares.indexOf(Math.max(...shares));

  const change = (value: number) => {
    setTemperature(Math.round(value * 10) / 10);
    setTally(null);
  };
  const generate = () => {
    const counts = values.map(() => 0);
    for (let i = 0; i < 10; i++) counts[sampleIndex(temperatureWeights(values, temperature))]++;
    setTally(counts);
  };

  // A share that rounds to 0.0 but is not zero reads «أقل من 0.1%», never a false «0%».
  const label = (i: number) => {
    if (showWeights) return <bdi dir="ltr">{num(weights[i])}</bdi>;
    const s = shares[i];
    if (s > 0 && s < 0.05)
      return (
        <>
          {t('sim.lessThan')} <bdi dir="ltr">0.1%</bdi>
        </>
      );
    return <bdi dir="ltr">{num(s)}%</bdi>;
  };

  return (
    <>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <div className="text-[26px] leading-[1.4] font-semibold">{scene.text}</div>
        <div dir="ltr" className="rounded-full bg-alt px-3 py-0.5 font-mono text-[14px] tabular-nums">
          {t('sim.temperature')} = {temperature}
        </div>
      </div>
      <div className="mt-2 mb-5 min-h-[3.3em] text-[15px] text-sub" aria-live="polite">
        {caption}
      </div>

      {scene.free && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <input
            type="range"
            dir="ltr"
            className="min-w-[10em] flex-1 accent-accent"
            min={SLIDER.min}
            max={SLIDER.max}
            step={SLIDER.step}
            value={temperature}
            onChange={(e) => change(Number(e.target.value))}
            aria-label={t('sim.temperature')}
          />
          {QUICK.map((q) => (
            <button key={q} type="button" className="btn btn-ghost btn-sm" dir="ltr" onClick={() => change(q)}>
              {q}
            </button>
          ))}
          <button type="button" className="btn btn-sm" onClick={generate}>
            {t('sim.generate')}
          </button>
        </div>
      )}

      {showWeights && <div className="mb-2 text-[13px] text-sub">{t('sim.weightsNote')}</div>}
      <div className="grid gap-2.5">
        {scene.bars.map((bar, i) => (
          <div
            key={`${i}-${bar.label}`}
            className={`grid grid-cols-[5.5em_minmax(0,1fr)_5.5em] items-center gap-3 text-[14.5px] ${
              i === top ? 'font-semibold' : ''
            }`}
          >
            <span>{bar.label}</span>
            <div className="h-[28px] overflow-hidden rounded-[8px] bg-alt">
              <motion.div
                className="h-full rounded-[8px]"
                style={{ background: i === top ? 'var(--blue)' : 'color-mix(in srgb, var(--blue) 30%, transparent)' }}
                initial={false}
                animate={{ width: `${shares[i]}%` }}
                transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
              />
            </div>
            <span className="text-left text-sub tabular-nums">
              {label(i)}
              {tally && (
                <span className="block text-[12px] font-semibold text-accent" aria-live="polite">
                  {format(t('sim.tallyCount'), { n: tally[i] })}
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
      {showWeights && (
        <div className="mt-3 text-[13.5px] text-sub tabular-nums">{format(t('sim.total'), { n: num(total) })}</div>
      )}
    </>
  );
}
