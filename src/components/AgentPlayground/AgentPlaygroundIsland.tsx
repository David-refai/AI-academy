import { useMemo, useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { findWord, outcome, runAgent, type AgentRun, type ToolDef } from '@/lib/mock-llm';
import { progressStore } from '@/lib/progress';
import { RunSteps, ToolCard, UnderTheHood } from './AgentParts';
import type { AgentPlaygroundData } from './types';

interface Props {
  lessonId: string;
  data: AgentPlaygroundData;
  /** "explore" = Predict + Run + Investigate; "modify" = edit a tool's description */
  part: 'explore' | 'modify';
  lang: Lang;
}

/**
 * An agent with fake tools, run by the Mock LLM (src/lib/mock-llm), in a split card like the
 * other PRIMM parts: questions on one side; the request, the tools and the steps of a run on the other.
 */
export default function AgentPlaygroundIsland(props: Props) {
  return props.part === 'explore' ? <Explore {...props} /> : <Modify {...props} />;
}

function AgentCard({
  data,
  tools,
  run,
  lang,
  onEdit,
  onDone,
  children,
}: {
  data: AgentPlaygroundData;
  tools: ToolDef[];
  run: AgentRun | null;
  lang: Lang;
  onEdit?: (name: string, description: string) => void;
  onDone?: () => void;
  children?: React.ReactNode;
}) {
  const t = useTranslations(lang);
  const original = (name: string) => data.scenario.tools.find((x) => x.def.function.name === name)?.def.function.description;
  return (
    <div className="card p-4">
      <p className="m-0 text-[12.5px] text-sub">{t('agent.request')}</p>
      <p className="agent-request">{data.request}</p>
      <p className="mt-3 mb-1.5 text-[12.5px] text-sub">{t('agent.tools')}</p>
      <div className="grid gap-2">
        {tools.map((tool) => (
          <ToolCard
            key={tool.function.name}
            tool={tool}
            lang={lang}
            onEdit={onEdit ? (d) => onEdit(tool.function.name, d) : undefined}
            original={onEdit ? original(tool.function.name) : undefined}
          />
        ))}
      </div>
      {children}
      {run && (
        <>
          <RunSteps run={run} lang={lang} onDone={onDone} />
          <UnderTheHood messages={run.messages} tools={tools} lang={lang} />
        </>
      )}
    </div>
  );
}

const defaultTools = (data: AgentPlaygroundData) => data.scenario.tools.map((t) => t.def);

/* ---------- Predict + Run + Investigate ---------- */

function Explore({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const tools = useMemo(() => defaultTools(data), [data]);
  const [guess, setGuess] = useState<number | null>(null);
  const [run, setRun] = useState<AgentRun | null>(null);
  const [finished, setFinished] = useState(false);
  const [open, setOpen] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const start = () => {
    setFinished(false);
    setRun(runAgent(data.scenario, tools, data.request));
  };
  const done = () => {
    if (finished) return;
    setFinished(true);
    void progressStore.completeStep(lessonId, 'predict');
  };

  const firstCall = run?.steps.find((s) => s.kind === 'call');
  const actualTool = firstCall?.kind === 'call' ? firstCall.call.function.name : null;
  const chosen = guess === null ? null : data.predict.options[guess];
  const right = chosen !== null && chosen.tool === actualTool;

  return (
    <div className="split">
      <div className="split-side">
        {/* 1. Predict, then run */}
        <div className="predict-box is-text">
          <span className="predict-badge">{t('predict.badge')}</span>
          <p className="mt-2 mb-2 font-semibold">{renderInline(data.predict.question)}</p>
          <div className="flex flex-col gap-1.5" role="group" aria-label={data.predict.question}>
            {data.predict.options.map((o, i) => (
              <button
                key={i}
                type="button"
                className={`opt ${guess === i ? 'is-chosen' : ''}`}
                onClick={() => setGuess(i)}
                disabled={run !== null}
                aria-pressed={guess === i}
              >
                {renderInline(o.text)}
              </button>
            ))}
          </div>
          <div className="mt-2.5">
            {guess === null ? (
              <p className="m-0 text-[13px] text-sub">{t('agent.chooseFirst')}</p>
            ) : (
              run === null && (
                <button type="button" className="btn btn-sm" onClick={start}>
                  {t('agent.run')}
                </button>
              )
            )}
          </div>
          {finished && chosen && (
            <p className="mt-2 mb-0 text-[14px]" aria-live="polite">
              {right ? (
                <span className="font-semibold text-success">{t('predict.correct')}</span>
              ) : (
                <span className="font-semibold text-error">
                  {format(t('agent.predictDiff'), { actual: actualTool ?? t('agent.noCall') })}
                </span>
              )}{' '}
              {renderInline(data.predict.explanation)}
            </p>
          )}
        </div>

        {/* 2. Investigate */}
        {finished &&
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

      <AgentCard data={data} tools={tools} run={run} lang={lang} onDone={done} />
    </div>
  );
}

/* ---------- Modify: change a tool's description ---------- */

function Modify({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const originals = useMemo(() => defaultTools(data), [data]);
  const [descriptions, setDescriptions] = useState<Record<string, string>>(() =>
    Object.fromEntries(originals.map((d) => [d.function.name, d.function.description])),
  );
  const [run, setRun] = useState<AgentRun | null>(null);
  /** The descriptions the last run used, to know whether it ran after the edit */
  const [ranWith, setRanWith] = useState<string | null>(null);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const tools: ToolDef[] = originals.map((d) => ({
    ...d,
    function: { ...d.function, description: descriptions[d.function.name] ?? d.function.description },
  }));
  const snapshot = JSON.stringify(descriptions);

  const { check, checks } = data.modify;
  const edited = !findWord(data.scenario, check.without, descriptions[check.tool] ?? '');
  const ran = edited && ranWith === snapshot && run !== null && outcome(run) === data.modify.expect;
  const passed = edited && ran;
  const missing = [!edited && checks.edited, edited && !ran && checks.ran].filter(Boolean) as string[];

  const start = () => {
    setRun(runAgent(data.scenario, tools, data.request));
    setRanWith(snapshot);
  };
  const reset = () => {
    setDescriptions(Object.fromEntries(originals.map((d) => [d.function.name, d.function.description])));
    setRun(null);
    setRanWith(null);
  };
  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  return (
    <div className="split">
      <div className="split-side">
        <div className="note">{renderInline(data.modify.instruction)}</div>
        {passed ? (
          <>
            <p className="m-0 font-semibold text-success">{t('modify.done')}</p>
            <McqQuestion data={data.modify.reflection} prefix={t('modify.why')} chosen={why} onChoose={choose} lang={lang} />
          </>
        ) : (
          <div className="text-[14px]">
            <p className="m-0 text-sub">{t('modify.notYet')}</p>
            <ul className="my-1 ps-5">
              {missing.map((m) => (
                <li key={m}>{renderInline(m)}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="try-also">
          <p className="m-0 font-semibold">{t('agent.tryAlso')}</p>
          <p className="mt-1 mb-0">{renderInline(data.tryAlso.instruction)}</p>
          <p className="mt-2 mb-0 text-[13.5px] text-sub">{renderInline(data.tryAlso.note)}</p>
        </div>
      </div>

      <AgentCard
        data={data}
        tools={tools}
        run={run}
        lang={lang}
        onEdit={(name, d) => setDescriptions((all) => ({ ...all, [name]: d }))}
      >
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm" onClick={start}>
            {run ? t('agent.rerun') : t('agent.run')}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
            {t('modify.reset')}
          </button>
        </div>
      </AgentCard>
    </div>
  );
}
