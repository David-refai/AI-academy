import { useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang, type TranslationKey } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import { ACCESSES, goalsMet, outcome, OUTCOMES, SETTINGS } from '@/lib/tool-permissions';
import type { Access, Outcome, PermTool, Setting, ToolPermissionsData } from './types';

interface Props {
  lessonId: string;
  data: ToolPermissionsData;
  /** "explore" = guess what happens to each call, check it, then investigate; "modify" = set every tool until the goals are met */
  part: 'explore' | 'modify';
  lang: Lang;
}

type T = ReturnType<typeof useTranslations>;
const settingName = (t: T, s: Setting) => t(`perm.setting.${s}` as TranslationKey);
const outcomeName = (t: T, o: Outcome) => t(`perm.outcome.${o}` as TranslationKey);
const accessName = (t: T, a: Access) => t(`perm.access.${a}` as TranslationKey);

/** A colored label for what happens to a call. */
export function OutcomeChip({ value, lang }: { value: Outcome; lang: Lang }) {
  const t = useTranslations(lang);
  return <span className={`perm-chip is-${value}`}>{outcomeName(t, value)}</span>;
}

/** A label for what a tool does to your data. */
export function AccessChip({ value, lang }: { value: Access; lang: Lang }) {
  const t = useTranslations(lang);
  return <span className={`access-chip is-${value}`}>{accessName(t, value)}</span>;
}

function ToolName({ tool }: { tool: PermTool }) {
  return (
    <code dir="ltr" className="text-[13px]">
      {tool.id}
    </code>
  );
}

/**
 * «ينفّذ أم يسأل؟» (lesson 1.4), in a split card like the other PRIMM parts. The answers come from
 * one rule (src/lib/tool-permissions.ts), so Predict, Modify and the simulation cannot disagree.
 */
export default function ToolPermissionsIsland(props: Props) {
  return props.part === 'explore' ? <Explore {...props} /> : <Modify {...props} />;
}

/* ---------- Predict + Investigate ---------- */

function Explore({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const tools = new Map(data.tools.map((x) => [x.id, x]));
  const calls = data.predict.calls.map((c) => ({ ...c, def: tools.get(c.tool)! }));
  const answerOf = (tool: PermTool) => outcome(data.predict.policy[tool.access]);
  const [guess, setGuess] = useState<Record<number, Outcome>>({});
  const [checked, setChecked] = useState(false);
  const [open, setOpen] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const filled = Object.keys(guess).length === calls.length;
  const right = calls.filter((c, i) => guess[i] === answerOf(c.def)).length;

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
          <p className="m-0 mb-1 text-[13px] font-semibold">{t('perm.policy')}</p>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[14px]">
            {ACCESSES.map((a) => (
              <li key={a}>
                {t(`perm.policyFor.${a}` as TranslationKey)}{' '}
                <span className={`setting-chip is-${data.predict.policy[a]}`}>{settingName(t, data.predict.policy[a])}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2.5">
            {checked ? (
              <p className="m-0 font-semibold" aria-live="polite">
                {format(t('perm.score'), { n: right, total: calls.length })}
              </p>
            ) : filled ? (
              <button type="button" className="btn btn-sm" onClick={check}>
                {t('perm.check')}
              </button>
            ) : (
              <p className="m-0 text-[13px] text-sub">{t('perm.fillAll')}</p>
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
        <p className="m-0 text-[12.5px] text-sub">{t('perm.calls')}</p>
        <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
          {calls.map((c, i) => {
            const answer = answerOf(c.def);
            return (
              <li key={i} className="perm-call">
                <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <ToolName tool={c.def} />
                  {checked && <AccessChip value={c.def.access} lang={lang} />}
                </p>
                <p className="mt-1 mb-1.5 text-[13.5px]">{renderInline(c.text)}</p>
                {checked ? (
                  <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                    <span aria-hidden="true" className={guess[i] === answer ? 'text-success' : 'text-error'}>
                      {guess[i] === answer ? '✓' : '✗'}
                    </span>
                    <OutcomeChip value={answer} lang={lang} />
                    {guess[i] !== answer && <span className="text-sub">{format(t('perm.yourGuess'), { guess: outcomeName(t, guess[i]) })}</span>}
                  </p>
                ) : (
                  <span className="flex flex-wrap gap-1.5" role="group" aria-label={`${c.def.id}: ${t('perm.what')}`}>
                    {OUTCOMES.map((o) => (
                      <button
                        key={o}
                        type="button"
                        className={`reach-opt ${guess[i] === o ? 'is-chosen' : ''}`}
                        aria-pressed={guess[i] === o}
                        onClick={() => setGuess((g) => ({ ...g, [i]: o }))}
                      >
                        {outcomeName(t, o)}
                      </button>
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        <p className="m-0 text-[12.5px] text-sub">{t('perm.legend')}</p>
      </div>
    </div>
  );
}

/* ---------- Modify: set every tool ---------- */

function Modify({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const start = () => Object.fromEntries(data.tools.map((x) => [x.id, data.modify.start])) as Record<string, Setting>;
  const [settings, setSettings] = useState<Record<string, Setting>>(start);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const met = goalsMet(data.modify.goals, settings);
  const passed = met.every(Boolean);
  const moved = data.tools.some((x) => settings[x.id] !== data.modify.start);

  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  return (
    <div className="split">
      <div className="split-side">
        <div className="note">{renderInline(data.modify.instruction)}</div>
        <div>
          <p className="m-0 mb-1 text-[13px] font-semibold">{t('perm.goals')}</p>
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
        {data.tools.map((tool) => (
          <div key={tool.id} className="reach-item">
            <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1">
              <ToolName tool={tool} />
              <AccessChip value={tool.access} lang={lang} />
            </p>
            <p className="mt-1 mb-1.5 text-[13.5px]">{renderInline(tool.text)}</p>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`${t('perm.setFor')} ${tool.id}`}>
              {SETTINGS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`reach-opt ${settings[tool.id] === s ? 'is-chosen' : ''}`}
                  aria-pressed={settings[tool.id] === s}
                  onClick={() => setSettings((x) => ({ ...x, [tool.id]: s }))}
                >
                  {settingName(t, s)}
                </button>
              ))}
            </div>
            <p className="mt-1.5 mb-0 text-[12.5px] text-sub">
              {t('perm.whenCalled')} <OutcomeChip value={outcome(settings[tool.id])} lang={lang} />
            </p>
          </div>
        ))}
        <p className="m-0 text-[12.5px] text-sub">{t('perm.legend')}</p>
        {moved && (
          <button type="button" className="btn btn-ghost btn-sm self-start" onClick={() => setSettings(start())}>
            {t('modify.reset')}
          </button>
        )}
      </div>
    </div>
  );
}
