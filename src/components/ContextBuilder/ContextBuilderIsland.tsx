import { useMemo, useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang } from '@/i18n';
import { composePrompt, composeReply, goalsMet } from '@/lib/context-builder';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import { KindChip, PromptBox, ReplyBox } from './ContextParts';
import type { ContextBuilderData } from './types';

interface Props {
  lessonId: string;
  data: ContextBuilderData;
  /** "explore" = Predict + Run + Investigate on the weak prompt; "modify" = add cards until the reply meets the goals */
  part: 'explore' | 'modify';
  lang: Lang;
}

/**
 * PRIMM on a prompt (lesson 1.2), in a split card like the other PRIMM parts: questions on one
 * side; the prompt and the reply on the other. The replies are written in advance (types.ts), and
 * the note beside each reply says so.
 */
export default function ContextBuilderIsland(props: Props) {
  return props.part === 'explore' ? <Explore {...props} /> : <Modify {...props} />;
}

/* ---------- Predict + Run + Investigate ---------- */

function Explore({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const prompt = useMemo(() => composePrompt(data, []), [data]);
  const reply = useMemo(() => composeReply(data, []), [data]);
  const [guess, setGuess] = useState<number | undefined>(undefined);
  const [ran, setRan] = useState(false);
  const [open, setOpen] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const run = () => {
    setRan(true);
    void progressStore.completeStep(lessonId, 'predict');
  };

  return (
    <div className="split">
      <div className="split-side">
        {/* 1. Predict, then run */}
        <div className="predict-box is-text">
          <span className="predict-badge">{t('predict.badge')}</span>
          {ran ? (
            <McqQuestion className="mt-2" data={data.predict} chosen={guess} onChoose={() => {}} lang={lang} />
          ) : (
            <>
              <p className="mt-2 mb-2 font-semibold">{renderInline(data.predict.question)}</p>
              <div className="flex flex-col gap-1.5" role="group" aria-label={data.predict.question}>
                {data.predict.options.map((o, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`opt ${guess === i ? 'is-chosen' : ''}`}
                    onClick={() => setGuess(i)}
                    aria-pressed={guess === i}
                  >
                    {renderInline(o.text)}
                  </button>
                ))}
              </div>
              <div className="mt-2.5">
                {guess === undefined ? (
                  <p className="m-0 text-[13px] text-sub">{t('ctx.chooseFirst')}</p>
                ) : (
                  <button type="button" className="btn btn-sm" onClick={run}>
                    {t('ctx.run')}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* 2. Investigate */}
        {ran &&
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
        <PromptBox lines={prompt} lang={lang} />
        {ran && <ReplyBox lines={reply} note={data.note} lang={lang} />}
      </div>
    </div>
  );
}

/* ---------- Modify: add cards to the prompt ---------- */

function Modify({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const [chosen, setChosen] = useState<string[]>([]);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const prompt = composePrompt(data, chosen);
  const reply = composeReply(data, chosen);
  const met = goalsMet(data.modify.goals, reply);
  const passed = met.every(Boolean);

  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  return (
    <div className="split">
      <div className="split-side">
        <div className="note">{renderInline(data.modify.instruction)}</div>
        <div>
          <p className="m-0 mb-1 text-[13px] font-semibold">{t('ctx.goals')}</p>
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

      <div className="card flex flex-col gap-2 p-4">
        <p className="m-0 text-[12.5px] text-sub">{t('ctx.cards')}</p>
        <div className="grid gap-1.5" role="group" aria-label={t('ctx.cards')}>
          {data.cards.map((card) => {
            const on = chosen.includes(card.id);
            return (
              <button key={card.id} type="button" className="ctx-card" aria-pressed={on} onClick={() => toggle(card.id)}>
                <span className="ctx-card-mark" aria-hidden="true">
                  {on ? '✓' : ''}
                </span>
                <span>
                  <KindChip kind={card.kind} lang={lang} /> {renderInline(card.text)}
                </span>
              </button>
            );
          })}
        </div>
        <PromptBox lines={prompt} lang={lang} />
        <ReplyBox lines={reply} note={data.note} lang={lang} />
        {chosen.length > 0 && (
          <button type="button" className="btn btn-ghost btn-sm self-start" onClick={() => setChosen([])}>
            {t('modify.reset')}
          </button>
        )}
      </div>
    </div>
  );
}
