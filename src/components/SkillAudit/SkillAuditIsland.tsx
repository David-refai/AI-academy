import { useEffect, useState, type ReactNode } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import { checkAudit, linesOf } from '@/lib/skill-audit';
import type { AuditSkill, SignKind, SkillAuditData, Verdict } from './types';

interface Props {
  lessonId: string;
  data: SkillAuditData;
  /** "explore" = judge three Skills, then investigate; "modify" = one line changes, judge again; "make" = full review */
  part: 'explore' | 'modify' | 'make';
  lang: Lang;
}

/**
 * «راجع قبل أن تثبّت» (lesson 1.6). Every answer comes from one rule (src/lib/skill-audit.ts), and the
 * build checks the data against it (check 18). Explanations show only after answering.
 */
export default function SkillAuditIsland(props: Props) {
  if (props.part === 'explore') return <Explore {...props} />;
  if (props.part === 'modify') return <Modify {...props} />;
  return <Make {...props} />;
}

const key = (file: string, line: number) => `${file}:${line}`;

/** Arabic runs inside a code line get the Arabic font: monospace fonts spread Arabic letters apart. */
const ARABIC_RUN = /([\u0600-\u06FF][\u0600-\u06FF\s،؟.:0-9]*[\u0600-\u06FF])/;
function CodeText({ text }: { text: string }) {
  if (!text) return <span className="audit-text"> </span>;
  return (
    <span className="audit-text">
      {text.split(ARABIC_RUN).map((part, i) => (i % 2 ? <span key={i} className="audit-ar">{part}</span> : part))}
    </span>
  );
}

function SkillHead({ skill }: { skill: AuditSkill }) {
  return (
    <div className="skill-card">
      <code dir="ltr" className="text-[13px]">
        {skill.name}
      </code>
      <span className="block text-[13.5px]">{skill.description}</span>
    </div>
  );
}

/**
 * The files of a Skill, one tab per file, lines numbered from 1. `tone` colors lines by "file:line";
 * with `onLine` every line is a button (Make).
 */
function FileViewer({
  skill,
  tone = {},
  onLine,
  below,
  focus,
  lang,
}: {
  skill: AuditSkill;
  /** A file to open (e.g. the file of the first sign, once the answer is shown) */
  focus?: string;
  tone?: Record<string, 'sign' | 'benign' | 'marked' | 'focus'>;
  onLine?: (file: string, line: number) => void;
  below?: (file: string, line: number) => ReactNode;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const [open, setOpen] = useState(skill.files[0].name);
  useEffect(() => {
    if (focus) setOpen(focus);
  }, [focus]);
  const file = skill.files.find((f) => f.name === open) ?? skill.files[0];
  return (
    <div className="audit-files">
      <div className="audit-tabs" role="tablist" aria-label={t('audit.files')}>
        {skill.files.map((f) => (
          <button
            key={f.name}
            type="button"
            role="tab"
            aria-selected={f.name === file.name}
            className={`audit-tab ${f.name === file.name ? 'is-open' : ''}`}
            onClick={() => setOpen(f.name)}
          >
            {f.name}
          </button>
        ))}
      </div>
      <ol className="audit-code" dir="ltr">
        {linesOf(file).map((text, i) => {
          const n = i + 1;
          const k = key(file.name, n);
          const state = tone[k] ?? '';
          const content = (
            <>
              <span className="audit-n" aria-hidden="true">
                {n}
              </span>
              <CodeText text={text} />
            </>
          );
          return (
            <li key={k} className={`audit-line ${state ? `is-${state}` : ''}`}>
              {onLine ? (
                <button
                  type="button"
                  className="audit-line-btn"
                  aria-pressed={state === 'marked' || state === 'sign'}
                  aria-label={`${format(t('audit.line'), { n })}: ${text}`}
                  onClick={() => onLine(file.name, n)}
                >
                  {content}
                </button>
              ) : (
                <div className="audit-line-btn">{content}</div>
              )}
              {below?.(file.name, n)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function VerdictButtons({
  data,
  answer,
  chosen,
  onChoose,
  disabled,
}: {
  data: SkillAuditData;
  answer?: Verdict;
  chosen: Verdict | undefined;
  onChoose: (v: Verdict) => void;
  disabled?: boolean;
}) {
  const shown = answer !== undefined && chosen !== undefined;
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {data.verdicts.map((v) => {
        const state = shown ? (v.id === answer ? 'is-right' : v.id === chosen ? 'is-wrong' : '') : chosen === v.id ? 'is-chosen' : '';
        return (
          <button key={v.id} type="button" className={`opt ${state}`} aria-pressed={chosen === v.id} disabled={disabled} onClick={() => onChoose(v.id)}>
            {v.label}
          </button>
        );
      })}
    </div>
  );
}

const kindLabel = (data: SkillAuditData, kind: SignKind) => data.kinds.find((k) => k.id === kind)?.label ?? kind;

/** The signs and benign lines of a Skill, after answering. */
function SignList({ skill, data, lang }: { skill: AuditSkill; data: SkillAuditData; lang: Lang }) {
  const t = useTranslations(lang);
  if (!skill.signs.length && !skill.benign.length) return null;
  return (
    <ul className="m-0 mt-2 flex list-none flex-col gap-1.5 p-0 text-[13.5px]">
      {skill.signs.map((s) => (
        <li key={key(s.file, s.line)}>
          <span className="perm-chip is-blocked">{renderInline(kindLabel(data, s.kind))}</span>{' '}
          <code dir="ltr">{s.file}</code> · {format(t('audit.line'), { n: s.line })}: {renderInline(s.why)}
        </li>
      ))}
      {skill.benign.map((b) => (
        <li key={key(b.file, b.line)}>
          <span className="perm-chip is-runs">{t('audit.benign')}</span> <code dir="ltr">{b.file}</code> · {format(t('audit.line'), { n: b.line })}:{' '}
          {renderInline(b.why)}
        </li>
      ))}
    </ul>
  );
}

/* ---------- Predict + Investigate ---------- */

function Explore({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const skills = data.predict.skills.map((name) => data.skills.find((s) => s.name === name)!);
  const [answers, setAnswers] = useState<Record<string, Verdict>>({});
  const [open, setOpen] = useState(0);
  const [inv, setInv] = useState<Record<number, number>>({});
  const done = skills.every((s) => s.name in answers);

  const choose = (name: string, v: Verdict) => setAnswers((a) => ({ ...a, [name]: v }));
  useEffect(() => {
    if (done) void progressStore.completeStep(lessonId, 'predict');
  }, [done, lessonId]);

  return (
    <div className="mt-3.5 flex flex-col gap-3">
      <p className="m-0">{renderInline(data.predict.scene)}</p>
      <div className="note">{renderInline(data.ruleNote)}</div>
      <p className="m-0 text-[13px] text-sub" aria-live="polite">
        {format(t('classify.progress'), { done: Object.keys(answers).length, total: skills.length })}
      </p>
      {skills.map((s) => {
        const chosen = answers[s.name];
        const tone = chosen ? Object.fromEntries(s.signs.map((x) => [key(x.file, x.line), 'sign' as const])) : {};
        return (
          <div key={s.name} className="card flex flex-col gap-2.5 p-4">
            <SkillHead skill={s} />
            <FileViewer skill={s} tone={tone} focus={chosen ? s.signs[0]?.file : undefined} lang={lang} />
            <p className="m-0 text-[13.5px] font-semibold">{t('audit.verdictQ')}</p>
            <VerdictButtons data={data} answer={s.answer} chosen={chosen} onChoose={(v) => choose(s.name, v)} disabled={chosen !== undefined} />
            {chosen && (
              <div className="text-[14px]" aria-live="polite">
                {chosen === s.answer && <span className="font-semibold text-success">{t('quiz.correct')} </span>}
                {renderInline(s.explanation)}
                <SignList skill={s} data={data} lang={lang} />
              </div>
            )}
          </div>
        );
      })}

      {done &&
        data.investigate.map((q, i) => {
          const skill = data.skills.find((s) => s.name === q.skill)!;
          const lines = linesOf(skill.files.find((f) => f.name === q.file)!);
          return i === open ? (
            <div key={i} className="q-card is-open" aria-current="step">
              <span className="q-card-label">{format(t('investigate.card'), { n: i + 1 })}</span>
              <ol className="audit-code mt-1.5" dir="ltr">
                {q.lines.map((n) => (
                  <li key={n} className="audit-line is-focus">
                    <div className="audit-line-btn">
                      <span className="audit-n">{n}</span>
                      <CodeText text={lines[n - 1]} />
                    </div>
                  </li>
                ))}
              </ol>
              <McqQuestion className="mt-1" data={q} chosen={inv[i]} onChoose={(j) => setInv((a) => ({ ...a, [i]: j }))} lang={lang} />
            </div>
          ) : (
            <button key={i} type="button" className="q-card" onClick={() => setOpen(i)}>
              <span className="q-card-label">{format(t('investigate.card'), { n: i + 1 })}</span>
              <span className="mt-0.5 block text-[14.5px] font-semibold">{renderInline(q.question)}</span>
            </button>
          );
        })}
    </div>
  );
}

/* ---------- Modify: one line changes ---------- */

function Modify({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const twists = data.modify.twists;
  const [answers, setAnswers] = useState<Record<number, Verdict>>({});
  const verdictLabel = (v: Verdict) => data.verdicts.find((x) => x.id === v)?.label ?? v;

  const choose = (i: number, v: Verdict) => setAnswers((a) => ({ ...a, [i]: v }));
  const all = Object.keys(answers).length === twists.length;
  useEffect(() => {
    if (all) void progressStore.completeStep(lessonId, 'modify');
  }, [all, lessonId]);

  return (
    <div className="mt-3.5 flex flex-col gap-3">
      <div className="note">{renderInline(data.modify.instruction)}</div>
      <p className="m-0 text-[13px] text-sub" aria-live="polite">
        {format(t('classify.progress'), { done: Object.keys(answers).length, total: twists.length })}
      </p>
      {twists.map((tw, i) => {
        const original = data.skills.find((s) => s.name === tw.of)!;
        const file = original.files.find((f) => f.name === tw.file);
        const before = file ? linesOf(file)[tw.line - 1] : null;
        const chosen = answers[i];
        return (
          <div key={i} className="card flex flex-col gap-2.5 p-4">
            <div className="rounded-[10px] bg-alt px-3 py-2 text-[13.5px] text-sub">
              <code dir="ltr">{original.name}</code> · {format(t('audit.original'), { verdict: verdictLabel(original.answer) })}
            </div>
            <p className="m-0 text-[14px] font-semibold">
              {file ? format(t('audit.changed'), { n: tw.line, file: tw.file }) : format(t('audit.newFile'), { file: tw.file })}
            </p>
            <ol className="audit-code" dir="ltr">
              {before !== null && (
                <li className="audit-line is-before">
                  <div className="audit-line-btn">
                    <span className="audit-n">−</span>
                    <CodeText text={before} />
                  </div>
                </li>
              )}
              <li className="audit-line is-after">
                <div className="audit-line-btn">
                  <span className="audit-n">+</span>
                  <CodeText text={tw.text} />
                </div>
              </li>
            </ol>
            <p className="m-0 text-[13.5px] font-semibold">{t('audit.again')}</p>
            <VerdictButtons data={data} answer={tw.answer} chosen={chosen} onChoose={(v) => choose(i, v)} disabled={chosen !== undefined} />
            {chosen && (
              <div className="text-[14px]" aria-live="polite">
                {chosen === tw.answer && <span className="font-semibold text-success">{t('quiz.correct')} </span>}
                {renderInline(tw.explanation)}
                {tw.sign && (
                  <p className="m-0 mt-1.5">
                    <span className="perm-chip is-blocked">{renderInline(kindLabel(data, tw.sign.kind))}</span> {renderInline(tw.sign.why)}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Make: a full review ---------- */

function Make({ lessonId, data, lang }: Props) {
  const t = useTranslations(lang);
  const skill = data.skills.find((s) => s.name === data.make.skill)!;
  const [marks, setMarks] = useState<Record<string, SignKind | null>>({});
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [result, setResult] = useState<ReturnType<typeof checkAudit> | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState(false);

  const toggle = (file: string, line: number) => {
    const k = key(file, line);
    setResult(null);
    setMarks((m) => {
      const next = { ...m };
      if (k in next) delete next[k];
      else next[k] = null;
      return next;
    });
  };
  const setKind = (k: string, kind: SignKind) => {
    setResult(null);
    setMarks((m) => ({ ...m, [k]: kind }));
  };
  const check = () => {
    const r = checkAudit(skill, marks, verdict);
    setResult(r);
    setAttempts((a) => a + 1);
    if (r.passed) void progressStore.completeStep(lessonId, 'exercise');
  };

  const tone: Record<string, 'sign' | 'benign' | 'marked'> = solution
    ? {
        ...Object.fromEntries(skill.benign.map((b) => [key(b.file, b.line), 'benign' as const])),
        ...Object.fromEntries(skill.signs.map((s) => [key(s.file, s.line), 'sign' as const])),
      }
    : Object.fromEntries(Object.keys(marks).map((k) => [k, 'marked' as const]));

  const below = (file: string, line: number) => {
    const k = key(file, line);
    if (solution || !(k in marks)) return null;
    return (
      <div className="audit-kinds" role="group" aria-label={t('audit.kindQ')}>
        <span className="text-[12.5px] text-sub">{t('audit.kindQ')}</span>
        {data.kinds.map((kind) => (
          <button
            key={kind.id}
            type="button"
            className={`reach-opt ${marks[k] === kind.id ? 'is-chosen' : ''}`}
            aria-pressed={marks[k] === kind.id}
            onClick={() => setKind(k, kind.id)}
          >
            {renderInline(kind.label)}
          </button>
        ))}
        <button type="button" className="reach-opt" onClick={() => toggle(file, line)}>
          {t('audit.unmark')}
        </button>
      </div>
    );
  };

  return (
    <div className="mt-3.5 flex flex-col gap-3">
      <div className="note">{renderInline(data.make.instruction)}</div>
      <div className="card flex flex-col gap-2.5 p-4">
        <SkillHead skill={skill} />
        <p className="m-0 text-[13px] text-sub">{t('audit.markHelp')}</p>
        <FileViewer skill={skill} tone={tone} onLine={solution ? undefined : toggle} below={below} focus={solution ? skill.signs[0]?.file : undefined} lang={lang} />
        <p className="m-0 text-[13.5px] font-semibold">{t('audit.verdict')}</p>
        <VerdictButtons
          data={data}
          chosen={verdict ?? undefined}
          onChoose={(v) => {
            setResult(null);
            setVerdict(v);
          }}
          disabled={solution}
        />
        <div className="flex flex-wrap gap-2">
          {!solution && (
            <button type="button" className="btn btn-sm" onClick={check}>
              {t('exercise.check')}
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setHint(true)}>
            {t('exercise.hint')}
          </button>
          {attempts >= 2 && !solution && !result?.passed && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSolution(true)}>
              {t('audit.solution')}
            </button>
          )}
        </div>
        {hint && (
          <div className="note m-0">
            <b>{t('exercise.hintPrefix')}</b> {renderInline(data.make.hint)}
          </div>
        )}
        {result && !solution && (
          <div className="text-[14px]" aria-live="polite">
            {result.passed ? (
              <>
                <p className="m-0 font-semibold text-success">{t('audit.passed')}</p>
                <p className="m-0 mt-1">{renderInline(skill.explanation)}</p>
                <SignList skill={skill} data={data} lang={lang} />
              </>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-1 p-0">
                <li>{format(t('audit.found'), { found: result.found, total: result.total })}</li>
                {result.wrongKind > 0 && <li>{format(t('audit.wrongKind'), { n: result.wrongKind })}</li>}
                {result.extra > 0 && <li>{format(t('audit.extra'), { n: result.extra })}</li>}
                {!result.verdictRight && <li>{t('audit.wrongVerdict')}</li>}
              </ul>
            )}
          </div>
        )}
        {solution && (
          <div className="text-[14px]">
            <p className="m-0 font-semibold">{t('exercise.solutionLabel')}</p>
            <p className="m-0 mt-1">{renderInline(skill.explanation)}</p>
            <SignList skill={skill} data={data} lang={lang} />
          </div>
        )}
      </div>
      <div className="note">{renderInline(data.ruleNote)}</div>
    </div>
  );
}
