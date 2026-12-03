/**
 * ProgressStore — the ONLY way the UI reads or writes learner progress.
 *
 * Components never touch localStorage directly (CLAUDE.md rule 5).
 * Today there is one implementation (LocalStorageProgressStore). When accounts
 * arrive, a second implementation that talks to a server is added and nothing
 * else changes. That is why every method is async, even though localStorage is not.
 */

/** A part of a lesson the learner can finish. Each lesson uses the steps it has. */
export type LessonStep = 'simulation' | 'predict' | 'modify' | 'exercise' | 'setup' | 'quiz';

export interface LessonProgress {
  /** Lesson id from frontmatter, e.g. "2.1" */
  lessonId: string;
  /** Steps finished so far, e.g. ["simulation", "quiz"] */
  completedSteps: LessonStep[];
  /** ISO timestamp of the last change, e.g. "2026-12-02T14:00:00.000Z" */
  updatedAt: string | null;
  /** ISO timestamp of the last time the lesson page was opened (for "continue where you left off"). */
  lastOpenedAt: string | null;
}

/** A «هذا غير واضح» note about one section of a lesson (docs/LESSON_TEMPLATE.md). */
export interface LessonNote {
  id: string;
  /** "2.1" */
  lessonId: string;
  /** Section id and title when the note was written, e.g. "exercise", "اصنع: نموذج يكتب جملة" */
  sectionId: string;
  sectionTitle: string;
  text: string;
  /** The code in the section's editor at that moment, if the learner attached it */
  code?: string;
  /** ISO timestamp */
  createdAt: string;
}

/** A lesson id, "*" after a full reset, or "notes" when the notes change. */
export type ProgressListener = (lessonId: string) => void;

export interface ProgressStore {
  /** Progress for one lesson (empty progress if the lesson was never opened). */
  getLesson(lessonId: string): Promise<LessonProgress>;

  /** Progress for every lesson the learner has touched. */
  getAll(): Promise<LessonProgress[]>;

  /** Mark one step as done. Safe to call more than once. */
  completeStep(lessonId: string, step: LessonStep): Promise<void>;

  /**
   * The learner's code for an exercise, or null if none. `version` is the fingerprint of the
   * exercise's starting code (codeVersion): a draft saved for another version returns null.
   */
  getDraft(exerciseId: string, version: string): Promise<string | null>;

  /** Save the learner's code for an exercise, tagged with the exercise's version. */
  saveDraft(exerciseId: string, version: string, code: string): Promise<void>;

  /** A site-wide yes/no marker, e.g. "editor-tour-seen". False if never set. */
  getFlag(name: string): Promise<boolean>;

  /** Set a site-wide marker (it stays until reset()). */
  setFlag(name: string): Promise<void>;

  /** A site-wide choice, e.g. pref "os" → "windows". Null if never chosen. */
  getPref(name: string): Promise<string | null>;

  /** Remember a site-wide choice (it stays until reset()). */
  setPref(name: string, value: string): Promise<void>;

  /** Every note, oldest first. */
  getNotes(): Promise<LessonNote[]>;

  /** Save a new note (id and date are added here). */
  addNote(note: Omit<LessonNote, 'id' | 'createdAt'>): Promise<LessonNote>;

  /** Delete one note. */
  deleteNote(id: string): Promise<void>;

  /** Record that the learner opened this lesson now. */
  markOpened(lessonId: string): Promise<void>;

  /** Erase progress for one lesson (notes stay), or everything, notes included, if no id is given. */
  reset(lessonId?: string): Promise<void>;

  /** Called whenever a lesson's progress changes (also from other tabs). Returns an unsubscribe function. */
  subscribe(listener: ProgressListener): () => void;
}
