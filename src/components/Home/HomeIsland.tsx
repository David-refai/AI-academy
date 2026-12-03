import { useEffect, useState } from "react";
import { format, useTranslations, type Lang } from "@/i18n";
import { progressStore, type LessonProgress } from "@/lib/progress";
import type { HomeLesson, HomeUnit } from "@/lib/units";
import MyNotes from "./MyNotes";
import SiteBar from "./SiteBar";

interface Props {
  units: HomeUnit[];
  lang: Lang;
}

type Status =
  | { kind: "soon" }
  | { kind: "new" }
  | { kind: "started"; done: number; total: number }
  | { kind: "done" };

function statusOf(
  lesson: HomeLesson,
  progress: Map<string, LessonProgress>,
): Status {
  if (!lesson.href) return { kind: "soon" };
  const finished = progress.get(lesson.id)?.completedSteps ?? [];
  const done = lesson.steps.filter((s) => finished.includes(s)).length;
  if (lesson.steps.length > 0 && done === lesson.steps.length)
    return { kind: "done" };
  return done > 0
    ? { kind: "started", done, total: lesson.steps.length }
    : { kind: "new" };
}

function Bar({
  value,
  total,
  label,
}: {
  value: number;
  total: number;
  label: string;
}) {
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-line"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={value}
    >
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-500"
        style={{ width: `${total ? (value / total) * 100 : 0}%` }}
      />
    </div>
  );
}

/**
 * Home page — docs/DESIGN.md draft 3 "academy": a "continue" card, then every unit with
 * its progress, lesson cards with their status, and its project. Units without lessons
 * yet are folded. Progress comes from ProgressStore (the first render shows no progress).
 */
export default function HomeIsland({ units, lang }: Props) {
  const t = useTranslations(lang);
  const [progress, setProgress] = useState(new Map<string, LessonProgress>());

  useEffect(() => {
    const refresh = () =>
      progressStore
        .getAll()
        .then((all) => setProgress(new Map(all.map((p) => [p.lessonId, p]))));
    void refresh();
    return progressStore.subscribe(() => void refresh());
  }, []);

  const lessons = units.flatMap((u) => u.lessons ?? []);
  const written = lessons.filter((l) => l.href);
  const doneCount = lessons.filter(
    (l) => statusOf(l, progress).kind === "done",
  ).length;
  const overall = format(t("home.overall"), {
    done: doneCount,
    total: lessons.length,
  });

  // 1. "Continue": the lesson opened last; before any, the first lesson that exists.
  const lastOpened = written
    .map((l) => ({ l, at: progress.get(l.id)?.lastOpenedAt ?? "" }))
    .filter((x) => x.at)
    .sort((a, b) => b.at.localeCompare(a.at))[0]?.l;
  const next = lastOpened ?? written[0];

  return (
    <>
      <SiteBar
        lang={lang}
        current="curriculum"
        progress={{ done: doneCount, total: lessons.length }}
        continueHref={next?.href ?? null}
      />
      <main className="mx-auto max-w-[960px] px-5 pb-16">
        <header className="pt-9 pb-6">
          <h1 className="m-0 text-[28px] leading-tight font-bold">
            {t("home.title")}
          </h1>
          <p className="mt-1 mb-0 text-[15px] text-sub">{t("home.lead")}</p>
        </header>
        {next?.href && (
          <section id="progress" className="card mb-8 p-5">
            <p className="m-0 text-[13px] text-sub">
              {lastOpened ? t("home.continue") : t("home.startHere")}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h2 className="m-0 flex-1 text-[20px] font-bold">
                <span className="text-sub tabular-nums">{next.id}</span>{" "}
                {next.title}
              </h2>
              <a href={next.href} className="btn no-underline">
                {lastOpened ? t("home.continueButton") : t("home.startButton")}
              </a>
            </div>
            <div className="mt-4 flex items-center gap-3 text-[13px] text-sub">
              <Bar value={doneCount} total={lessons.length} label={overall} />
              <span className="shrink-0 tabular-nums">{overall}</span>
            </div>
            <MyNotes lessons={lessons} lang={lang} />
          </section>
        )}

        <div id="curriculum">
          {units.map((unit) => (
            <Unit
              key={unit.level}
              unit={unit}
              progress={progress}
              lang={lang}
            />
          ))}
        </div>

        {/* Every unit's project in order, up to the final project (target of «المشاريع») */}
        <section
          id="projects"
          className="border-t border-line pt-7"
          aria-labelledby="projects-title"
        >
          <h2 id="projects-title" className="m-0 text-[19px] font-bold">
            {t("home.projectsTitle")}
          </h2>
          <p className="mt-1 mb-4 text-[14.5px] text-sub">
            {t("home.projectsLead")}
          </p>
          <ol className="m-0 grid list-none gap-2 p-0">
            {units.map((unit) => (
              <li
                key={unit.level}
                className={`card flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-3 text-[14.5px] ${
                  unit.finalProject ? "border-accent" : ""
                }`}
              >
                <span className="text-[13px] font-semibold text-sub">
                  {projectLabel(unit, t)}
                </span>
                <span className="font-semibold">{unit.project}</span>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}

/** «JobAgent · المرحلة N», or «مشروع التخرج» for the last unit */
function projectLabel(unit: HomeUnit, t: ReturnType<typeof useTranslations>) {
  return unit.finalProject
    ? t("unit.finalProject")
    : format(t("unit.project"), { n: unit.level });
}

function Unit({
  unit,
  progress,
  lang,
}: {
  unit: HomeUnit;
  progress: Map<string, LessonProgress>;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const lessons = unit.lessons;
  const done =
    lessons?.filter((l) => statusOf(l, progress).kind === "done").length ?? 0;
  const folded = lessons === null;

  return (
    <section
      className="border-t border-line py-7"
      aria-labelledby={`unit-${unit.level}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2
          id={`unit-${unit.level}`}
          className={`m-0 text-[19px] font-bold ${folded ? "text-sub" : ""}`}
        >
          <span className="text-sub">
            {format(t("unit.label"), { n: unit.level })} ·{" "}
          </span>
          {unit.title}
        </h2>
        {unit.optional && <span className="chip">{t("unit.optional")}</span>}
        {folded && <span className="chip">{t("unit.soon")}</span>}
        {lessons && (
          <div className="ms-auto flex w-[180px] items-center gap-2 text-[13px] text-sub">
            <Bar
              value={done}
              total={lessons.length}
              label={format(t("unit.progress"), {
                done,
                total: lessons.length,
              })}
            />
            <span className="shrink-0 tabular-nums" dir="ltr">
              {done}/{lessons.length}
            </span>
          </div>
        )}
      </div>
      <p className="mt-1 mb-0 text-[14.5px] text-sub">
        {format(t("unit.outcome"), { text: unit.outcome })}
      </p>

      {lessons && (
        <ul className="m-0 mt-4 grid list-none grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 p-0">
          {lessons.map((lesson) => (
            <li key={lesson.id} className="m-0">
              <LessonCard
                lesson={lesson}
                status={statusOf(lesson, progress)}
                lang={lang}
              />
            </li>
          ))}
        </ul>
      )}

      <p className={`mt-4 mb-0 text-[14px] ${folded ? "text-sub" : ""}`}>
        <span className="font-semibold">
          🛠 {projectLabel(unit, t)}:
        </span>{" "}
        {unit.project}
      </p>
    </section>
  );
}

function LessonCard({
  lesson,
  status,
  lang,
}: {
  lesson: HomeLesson;
  status: Status;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const badge =
    status.kind === "done" ? (
      <span className="font-semibold text-success">✓ {t("status.done")}</span>
    ) : status.kind === "started" ? (
      <span className="font-semibold text-accent">
        ◐{" "}
        {format(t("status.started"), {
          done: status.done,
          total: status.total,
        })}
      </span>
    ) : status.kind === "new" ? (
      <span>{t("status.new")}</span>
    ) : (
      <span>{t("unit.soon")}</span>
    );

  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-accent tabular-nums">
          {lesson.id}
        </span>
        {lesson.required && (
          <span className="chip">{t("unit.required")}</span>
        )}
      </span>
      <span className="mt-0.5 block flex-1 text-[14.5px] leading-[1.4] font-semibold">
        {lesson.title}
      </span>
      <span className="mt-3 flex items-center justify-between gap-2 text-[12.5px] text-sub">
        {lesson.minutes !== null && (
          <span>{format(t("lesson.minutes"), { n: lesson.minutes })}</span>
        )}
        {badge}
      </span>
    </>
  );

  const box = "card flex h-full flex-col p-3.5";
  if (!lesson.href) {
    return (
      <div className={`${box} opacity-50`} aria-disabled="true">
        {body}
      </div>
    );
  }
  const accent =
    status.kind === "done"
      ? "border-success/60"
      : status.kind === "started"
        ? "border-accent/60"
        : "";
  return (
    <a
      href={lesson.href}
      className={`${box} ${accent} text-ink no-underline transition-[border-color,transform] hover:-translate-y-0.5 hover:border-accent`}
    >
      {body}
    </a>
  );
}
