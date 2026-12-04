import { useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang, type TranslationKey } from '@/i18n';
import { goalsMet, placesFor, reach, REACHES, TARGETS } from '@/lib/context-reach';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import type { ContextReachData, Place, Reach, Target } from './types';

interface Props {
  lessonId: string;
  data: ContextReachData;
  /** "explore" = guess the grid, check it, then investigate; "modify" = move the items until the goals are met */
  part: 'explore' | 'modify';
  lang: Lang;
}

type T = ReturnType<typeof useTranslations>;
const placeName = (t: T, p: Place) => t(`reach.place.${p}` as TranslationKey);
const targetName = (t: T, x: Target) => t(`reach.target.${x}` as TranslationKey);
const reachName = (t: T, r: Reach) => t(`reach.value.${r}` as TranslationKey);

/** A colored label for a reach value. */
function ReachChip({ value, lang }: { value: Reach; lang: Lang }) {
  const t = useTranslations(lang);
  return <span className={`reach-chip is-${value}`}>{reachName(t, value)}</span>;
}

/** A colored label for a place. */
function PlaceChip({ place, lang }: { place: Place; lang: Lang }) {
  const t = useTranslations(lang);
  return <span className={`place-chip is-${place}`}>{placeName(t, place)}</span>;
}

/**
 * «هل يصل؟» (lesson 1.3), in a split card like the other PRIMM parts. The answers come from one
 * rule (src/lib/context-reach.ts), so Predict, Modify and the simulation cannot disagree.
 */
export default function ContextReachIsland(props: Props) {
  return props.part === 'explore' ? <Explore {...props} /> : <Modify {...props} />;
}

/* ---------- Predict + Investigate ---------- */

function Explore({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const rows = data.predict.items.map(({ item, place }) => ({ item: data.items.find((i) => i.id === item)!, place }));
  const [guess, setGuess] = useState<Record<string, Reach>>({});
  const [checked, setChecked] = useState(false);
  const [open, setOpen] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const key = (item: string, target: Target) => `${item}:${target}`;
  const total = rows.length * TARGETS.length;
  const filled = Object.keys(guess).length === total;
  const right = rows.reduce(
    (n, r) => n + TARGETS.filter((x) => guess[key(r.item.id, x)] === reach(r.place, x)).length,
    0,
  );

  const check = () => {
    setChecked(true);
    void progressStore.completeStep(lessonId, 'predict');
  };

  return (
    <div className="split">
      <div className="split-side">
        <div className="predict-box is-text">
          <span className="predict-badge">{t('predict.badge')}</span>
          <p className="mt-2 mb-2">{renderInline(data.predict.scene)}</p>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[14px]">
            {rows.map((r) => (
              <li key={r.item.id}>
                {renderInline(r.item.text)} <PlaceChip place={r.place} lang={lang} />
              </li>
            ))}
          </ul>
          <div className="mt-2.5">
            {checked ? (
              <p className="m-0 font-semibold" aria-live="polite">
                {format(t('reach.score'), { n: right, total })}
              </p>
            ) : filled ? (
              <button type="button" className="btn btn-sm" onClick={check}>
                {t('reach.check')}
              </button>
            ) : (
              <p className="m-0 text-[13px] text-sub">{t('reach.fillAll')}</p>
            )}
          </div>
        </div>
        {checked && <div className="note">{renderInline(data.predict.note)}</div>}

        {checked &&
          data.investigate.map((question, i) =>
            i === open ? (
              <div key={i} className="q-card is-open" aria-current="step">
                <span className="q-card-label">{format(t('investigate.card'), { n: i + 1 })}</span>
                <McqQuestion
                  className="mt-1"
                  data={question}
                  chosen={answers[i]}
                  onChoose={(j) => setAnswers((a) => ({ ...a, [i]: j }))}
                  lang={lang}
                />
              </div>
            ) : (
              <button key={i} type="button" className="q-card" onClick={() => setOpen(i)}>
                <span className="q-card-label">{format(t('investigate.card'), { n: i + 1 })}</span>
                <span className="mt-0.5 block text-[14.5px] font-semibold">{renderInline(question.question)}</span>
              </button>
            ),
          )}
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <p className="m-0 text-[12.5px] text-sub">{t('reach.grid')}</p>
        <div className="reach-grid" role="table" aria-label={t('reach.grid')}>
          <div role="row" className="reach-row is-head">
            <span role="columnheader">{t('reach.item')}</span>
            {TARGETS.map((x) => (
              <span role="columnheader" key={x}>
                {targetName(t, x)}
              </span>
            ))}
          </div>
          {rows.map((r) => (
            <div role="row" className="reach-row" key={r.item.id}>
              <span role="rowheader" className="text-[13.5px]">
                {renderInline(r.item.text)}
              </span>
              {TARGETS.map((x) => {
                const k = key(r.item.id, x);
                const answer = reach(r.place, x);
                return (
                  <span role="cell" key={x} className="flex flex-col gap-1">
                    {checked ? (
                      <>
                        <span>
                          <span aria-hidden="true" className={guess[k] === answer ? 'text-success' : 'text-error'}>
                            {guess[k] === answer ? '✓ ' : '✗ '}
                          </span>
                          <ReachChip value={answer} lang={lang} />
                        </span>
                        {guess[k] !== answer && (
                          <span className="text-[12px] text-sub">{format(t('reach.yourGuess'), { guess: reachName(t, guess[k]) })}</span>
                        )}
                      </>
                    ) : (
                      <span className="flex flex-col gap-1" role="group" aria-label={`${r.item.text}: ${targetName(t, x)}`}>
                        {REACHES.map((v) => (
                          <button
                            key={v}
                            type="button"
                            className={`reach-opt ${guess[k] === v ? 'is-chosen' : ''}`}
                            aria-pressed={guess[k] === v}
                            onClick={() => setGuess((g) => ({ ...g, [k]: v }))}
                          >
                            {reachName(t, v)}
                          </button>
                        ))}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        <p className="m-0 text-[12.5px] text-sub">{t('reach.legend')}</p>
      </div>
    </div>
  );
}

/* ---------- Modify: put every item in its place ---------- */

function Modify({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const start = () => Object.fromEntries(data.items.map((i) => [i.id, data.modify.start])) as Record<string, Place>;
  const [placement, setPlacement] = useState<Record<string, Place>>(start);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const met = goalsMet(data.modify.goals, placement);
  const passed = met.every(Boolean);
  const moved = data.items.some((i) => placement[i.id] !== data.modify.start);

  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  return (
    <div className="split">
      <div className="split-side">
        <div className="note">{renderInline(data.modify.instruction)}</div>
        <div>
          <p className="m-0 mb-1 text-[13px] font-semibold">{t('reach.goals')}</p>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[14px]">
            {data.modify.goals.map((g, i) => (
              <li key={g.label} className={met[i] ? 'text-success' : ''}>
                <span aria-hidden="true">{met[i] ? '✓' : '○'}</span> {renderInline(g.label)}
                <span className="sr-only"> {met[i] ? t('ctx.goalMet') : t('ctx.goalNotMet')}</span>
              </li>
            ))}
          </ul>
        </div>
        {passed && (
          <>
            <p className="m-0 font-semibold text-success">{t('modify.done')}</p>
            <McqQuestion data={data.modify.reflection} prefix={t('modify.why')} chosen={why} onChoose={choose} lang={lang} />
          </>
        )}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        {data.items.map((item) => (
          <div key={item.id} className="reach-item">
            <p className="m-0 mb-1.5 text-[14px] font-semibold">{renderInline(item.text)}</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${t('reach.where')} ${item.text}`}>
              {placesFor(item.kind).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`reach-opt is-place is-${p} ${placement[item.id] === p ? 'is-chosen' : ''}`}
                  aria-pressed={placement[item.id] === p}
                  onClick={() => setPlacement((s) => ({ ...s, [item.id]: p }))}
                >
                  {placeName(t, p)}
                </button>
              ))}
            </div>
            <p className="mt-1.5 mb-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-sub">
              {TARGETS.map((x) => (
                <span key={x}>
                  {targetName(t, x)}: <ReachChip value={reach(placement[item.id], x)} lang={lang} />
                </span>
              ))}
            </p>
          </div>
        ))}
        <p className="m-0 text-[12.5px] text-sub">{t('reach.legend')}</p>
        {moved && (
          <button type="button" className="btn btn-ghost btn-sm self-start" onClick={() => setPlacement(start())}>
            {t('modify.reset')}
          </button>
        )}
      </div>
    </div>
  );
}
