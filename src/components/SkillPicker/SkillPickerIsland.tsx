import { useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import { composeDescription, goalsMet, matching, mentions } from '@/lib/skill-picker';
import type { PickerRequest, SkillPickerData } from './types';

interface Props {
  lessonId: string;
  data: SkillPickerData;
  /** "explore" = guess which Skill each request loads, check it, then investigate; "modify" = rebuild a description */
  part: 'explore' | 'modify';
  lang: Lang;
}

/** "none" stands for: no Skill is loaded */
const NONE = '';

/**
 * «أي Skill سيُحمَّل؟» (lesson 1.5), in a split card like the other PRIMM parts. The answers come from
 * one rule (src/lib/skill-picker.ts), so Predict, Modify and the simulation cannot disagree.
 */
export default function SkillPickerIsland(props: Props) {
  return props.part === 'explore' ? <Explore {...props} /> : <Modify {...props} />;
}

function SkillName({ name }: { name: string }) {
  return (
    <code dir="ltr" className="text-[13px]">
      {name}
    </code>
  );
}

/* ---------- Predict + Investigate ---------- */

function Explore({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const requests = data.predict.requests.map((id) => data.requests.find((r) => r.id === id)!);
  const answerOf = (r: PickerRequest) => matching(data.skills, r)[0]?.name ?? NONE;
  const [guess, setGuess] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [open, setOpen] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const filled = requests.every((r) => r.id in guess);
  const right = requests.filter((r) => guess[r.id] === answerOf(r)).length;
  const label = (name: string) => (name === NONE ? t('skill.none') : name);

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
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {data.skills.map((s) => (
              <li key={s.name} className="skill-card">
                <SkillName name={s.name} />
                <span className="block text-[13.5px]">{renderInline(s.description)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2.5">
            {checked ? (
              <p className="m-0 font-semibold" aria-live="polite">
                {format(t('skill.score'), { n: right, total: requests.length })}
              </p>
            ) : filled ? (
              <button type="button" className="btn btn-sm" onClick={check}>
                {t('skill.check')}
              </button>
            ) : (
              <p className="m-0 text-[13px] text-sub">{t('skill.fillAll')}</p>
            )}
          </div>
        </div>
        <div className="note">{renderInline(data.ruleNote)}</div>
        {checked && <div className="note">{renderInline(data.predict.note)}</div>}

        {checked &&
          data.investigate.map((question, i) =>
            i === open ? (
              <div key={i} className="q-card is-open" aria-current="step">
                <span className="q-card-label">{format(t('investigate.card'), { n: i + 1 })}</span>
                <McqQuestion className="mt-1" data={question} chosen={answers[i]} onChoose={(j) => setAnswers((a) => ({ ...a, [i]: j }))} lang={lang} />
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
        <p className="m-0 text-[12.5px] text-sub">{t('skill.requests')}</p>
        <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
          {requests.map((r) => {
            const answer = answerOf(r);
            const skill = data.skills.find((s) => s.name === answer);
            const why = skill ? mentions(skill.description, r) : null;
            return (
              <li key={r.id} className="perm-call">
                <p className="m-0 mb-1.5 text-[14px]">«{r.text}»</p>
                {checked ? (
                  <div className="flex flex-col gap-1 text-[13px]">
                    <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span aria-hidden="true" className={guess[r.id] === answer ? 'text-success' : 'text-error'}>
                        {guess[r.id] === answer ? '✓' : '✗'}
                      </span>
                      <span className="skill-chip">{label(answer)}</span>
                      {guess[r.id] !== answer && <span className="text-sub">{format(t('skill.yourGuess'), { guess: label(guess[r.id]) })}</span>}
                    </p>
                    <p className="m-0 text-sub">{why ? format(t('skill.because'), { topic: why }) : t('skill.noMatch')}</p>
                  </div>
                ) : (
                  <span className="flex flex-wrap gap-1.5" role="group" aria-label={`${r.text}: ${t('skill.which')}`}>
                    {[...data.skills.map((s) => s.name), NONE].map((name) => (
                      <button
                        key={name || 'none'}
                        type="button"
                        dir={name ? 'ltr' : undefined}
                        className={`reach-opt ${guess[r.id] === name ? 'is-chosen' : ''}`}
                        aria-pressed={guess[r.id] === name}
                        onClick={() => setGuess((g) => ({ ...g, [r.id]: name }))}
                      >
                        {label(name)}
                      </button>
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/* ---------- Modify: rebuild the description ---------- */

function Modify({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const m = data.modify;
  const [selected, setSelected] = useState<string[]>(m.start);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const description = composeDescription(m.phrases, selected);
  const length = [...description].length;
  const fits = length > 0 && length <= m.maxLength;
  const met = goalsMet(m.goals, data.requests, description);
  const passed = fits && met.every(Boolean);
  const moved = selected.join() !== m.start.join();
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  return (
    <div className="split">
      <div className="split-side">
        <div className="note">{renderInline(m.instruction)}</div>
        <div>
          <p className="m-0 mb-1 text-[13px] font-semibold">{t('skill.goals')}</p>
          <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[14px]">
            {m.goals.map((g, i) => (
              <li key={g.label} className={met[i] ? 'text-success' : ''}>
                <span aria-hidden="true">{met[i] ? '✓' : '○'}</span> {renderInline(g.label)}
                <span className="sr-only"> {met[i] ? t('ctx.goalMet') : t('ctx.goalNotMet')}</span>
              </li>
            ))}
            <li className={fits ? 'text-success' : ''}>
              <span aria-hidden="true">{fits ? '✓' : '○'}</span> {format(t('skill.maxLength'), { max: m.maxLength })}
              <span className="sr-only"> {fits ? t('ctx.goalMet') : t('ctx.goalNotMet')}</span>
            </li>
          </ul>
        </div>
        <div className="note">{renderInline(data.ruleNote)}</div>
        {passed && (
          <>
            <p className="m-0 font-semibold text-success">{t('modify.done')}</p>
            <McqQuestion data={m.reflection} prefix={t('modify.why')} chosen={why} onChoose={choose} lang={lang} />
          </>
        )}
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <p className="m-0 text-[12.5px] text-sub">{t('skill.phrases')}</p>
        <div className="flex flex-col gap-1.5">
          {m.phrases.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`reach-opt skill-phrase ${selected.includes(p.id) ? 'is-chosen' : ''}`}
              aria-pressed={selected.includes(p.id)}
              onClick={() => toggle(p.id)}
            >
              {renderInline(p.text)}
            </button>
          ))}
        </div>
        <div className="skill-card">
          <p className="m-0 flex flex-wrap items-baseline justify-between gap-2 text-[12.5px] text-sub">
            <span>
              <SkillName name={m.skill} /> · {t('skill.description')}
            </span>
            <span className={length > m.maxLength ? 'text-error' : ''} dir="ltr">
              {length} / {m.maxLength}
            </span>
          </p>
          <p className="mt-1 mb-0 text-[13.5px]">{description || <span className="text-sub">{t('skill.empty')}</span>}</p>
        </div>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[13px]">
          {m.goals.map((g) => {
            const r = data.requests.find((x) => x.id === g.request)!;
            const topic = mentions(description, r);
            return (
              <li key={g.request} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>«{r.text}»</span>
                <span aria-hidden="true">←</span>
                <span className={`perm-chip ${topic ? 'is-runs' : 'is-blocked'}`}>{topic ? t('skill.loads') : t('skill.notLoaded')}</span>
              </li>
            );
          })}
        </ul>
        {moved && (
          <button type="button" className="btn btn-ghost btn-sm self-start" onClick={() => setSelected(m.start)}>
            {t('modify.reset')}
          </button>
        )}
      </div>
    </div>
  );
}
