import { useEffect, useState } from 'react';
import { format, useTranslations, type Lang, type TranslationKey } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import type { AgentRun, ChatMessage, ToolDef, TraceStep, Why } from '@/lib/mock-llm';

/**
 * Pieces shared by both parts of the playground: the tool cards (what the model sees),
 * the step cards of a run, and «ما تحت الغطاء» (the message list as the API carries it).
 */

/** "طلبك عن الوظائف، ووصف `search_jobs` فيه «وظائف»…" */
export function whyText(why: Why, lang: Lang): string {
  const t = useTranslations(lang);
  const values = Object.fromEntries(
    Object.entries(why).map(([k, v]) => [k, Array.isArray(v) ? v.join('، ') : String(v)]),
  );
  return format(t(`agent.why.${why.kind}` as TranslationKey), values);
}

interface ToolCardProps {
  tool: ToolDef;
  lang: Lang;
  /** Editable description (Modify) */
  onEdit?: (description: string) => void;
  /** The original description, to show «عُدّل» */
  original?: string;
}

export function ToolCard({ tool, lang, onEdit, original }: ToolCardProps) {
  const t = useTranslations(lang);
  const { name, description, parameters } = tool.function;
  const params = Object.entries(parameters.properties);
  const id = `tool-desc-${name}`;
  return (
    <div className="rounded-[12px] border border-line bg-card px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <code dir="ltr" className="font-mono text-[13.5px] font-semibold">
          {name}
        </code>
        {original !== undefined && original !== description && (
          <span className="rounded-full bg-alt px-2 py-0.5 text-[12px] text-sub">{t('agent.edited')}</span>
        )}
      </div>
      {onEdit ? (
        <>
          <label htmlFor={id} className="mt-1.5 block text-[12.5px] text-sub">
            {t('agent.description')}
          </label>
          <textarea
            id={id}
            className="agent-desc"
            rows={2}
            value={description}
            onChange={(e) => onEdit(e.target.value)}
            spellCheck={false}
          />
        </>
      ) : (
        <p className="mt-1 mb-0 text-[14px]">
          <span className="text-sub">{t('agent.description')}: </span>
          {description}
        </p>
      )}
      <p className="mt-1 mb-0 text-[12.5px] text-sub">
        {t('agent.params')}:{' '}
        {params.length === 0 ? (
          t('agent.noParams')
        ) : (
          <span dir="ltr" className="font-mono">
            {params.map(([p, s]) => `${p}: ${s.type}`).join(', ')}
          </span>
        )}
      </p>
    </div>
  );
}

const pretty = (json: string) => {
  try {
    return JSON.stringify(JSON.parse(json), null, 2);
  } catch {
    return json;
  }
};

/** `search_jobs({"skills": ["Python"], "city": "الرياض"})` */
const callText = (step: Extract<TraceStep, { kind: 'call' }>) => {
  const args = step.call.function.arguments;
  return `${step.call.function.name}(${args === '{}' ? '' : args.replace(/,"/g, ', "').replace(/":/g, '": ')})`;
};

function StepCard({ step, n, lang }: { step: TraceStep; n: number; lang: Lang }) {
  const t = useTranslations(lang);
  const head = (key: TranslationKey) => (
    <div className="agent-step-head">
      <span className="agent-step-n">{n}</span>
      {t(key)}
    </div>
  );
  if (step.kind === 'call')
    return (
      <li className="agent-step is-call">
        {head('agent.step.call')}
        <code dir="ltr" className="block font-mono text-[13px] [overflow-wrap:anywhere]">
          {callText(step)}
        </code>
        <p className="mt-1.5 mb-0 text-[13.5px] text-sub">
          <span className="font-semibold">{t('agent.why')} </span>
          {renderInline(whyText(step.why, lang))}
        </p>
      </li>
    );
  if (step.kind === 'result')
    return (
      <li className="agent-step">
        {head('agent.step.result')}
        <pre dir="ltr" className="agent-json">
          {pretty(step.content)}
        </pre>
      </li>
    );
  if (step.kind === 'answer')
    return (
      <li className="agent-step is-answer">
        {head('agent.step.answer')}
        <div className="text-[14.5px]">
          {step.content.split('\n').map((line, i) => (
            <p key={i} className="m-0">
              {renderInline(line)}
            </p>
          ))}
        </div>
        <p className="mt-1.5 mb-0 text-[13.5px] text-sub">
          <span className="font-semibold">{t('agent.why')} </span>
          {renderInline(whyText(step.why, lang))}
        </p>
      </li>
    );
  return <li className="agent-step">{head('agent.step.limit')}</li>;
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Reveals the steps of a run one by one (all at once with reduced motion); `onDone` when all show. */
export function RunSteps({ run, lang, onDone }: { run: AgentRun; lang: Lang; onDone?: () => void }) {
  const [shown, setShown] = useState(reducedMotion() ? run.steps.length : 1);
  useEffect(() => {
    setShown(reducedMotion() ? run.steps.length : 1);
  }, [run]);
  useEffect(() => {
    if (shown >= run.steps.length) {
      onDone?.();
      return;
    }
    const id = window.setTimeout(() => setShown((s) => s + 1), 650);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, run]);

  return (
    <ol className="agent-steps" aria-live="polite">
      {run.steps.slice(0, shown).map((step, i) => (
        <StepCard key={i} step={step} n={i + 1} lang={lang} />
      ))}
    </ol>
  );
}

/** The message list exactly as the program sends it to the model. */
export function UnderTheHood({ messages, tools, lang }: { messages: ChatMessage[]; tools: ToolDef[]; lang: Lang }) {
  const t = useTranslations(lang);
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button type="button" className="btn btn-ghost btn-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? t('agent.underHide') : t('agent.under')}
      </button>
      {open && (
        <>
          <p className="mt-2 mb-1 text-[13px] text-sub">{t('agent.underNote')}</p>
          <pre dir="ltr" className="agent-json max-h-[420px]">
            {JSON.stringify({ messages, tools }, null, 2)}
          </pre>
        </>
      )}
    </div>
  );
}
