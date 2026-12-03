import { lessonRenames, toDataId } from '@/lib/renames';
import type { LessonNote, LessonProgress, LessonStep, ProgressListener, ProgressStore } from './types';

// 1. All keys share one prefix, so reset() can find them and nothing else is touched.
const PREFIX = 'ai-academy:v1:';
const lessonKey = (lessonId: string) => `${PREFIX}lesson:${lessonId}`; // "ai-academy:v1:lesson:2.1"
const draftKey = (exerciseId: string) => `${PREFIX}draft:${exerciseId}`; // "ai-academy:v1:draft:2-1"
const flagKey = (name: string) => `${PREFIX}flag:${name}`; // "ai-academy:v1:flag:editor-tour-seen"
const prefKey = (name: string) => `${PREFIX}pref:${name}`; // "ai-academy:v1:pref:os"
const NOTES_KEY = `${PREFIX}notes`; // all «هذا غير واضح» notes, one JSON array

const emptyProgress = (lessonId: string): LessonProgress => ({
  lessonId,
  completedSteps: [],
  updatedAt: null,
  lastOpenedAt: null,
});

/**
 * 2. localStorage can be missing (server render) or throw (private mode, blocked storage).
 *    Every access goes through these helpers, so the site keeps working without saving.
 */
function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function read(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    storage()?.setItem(key, value);
  } catch {
    // Storage full or blocked: progress is simply not saved.
  }
}

function remove(key: string): void {
  try {
    storage()?.removeItem(key);
  } catch {
    // ignore
  }
}

function allKeys(): string[] {
  const s = storage();
  if (!s) return [];
  try {
    return Array.from({ length: s.length }, (_, i) => s.key(i)).filter(
      (k): k is string => k !== null && k.startsWith(PREFIX),
    );
  } catch {
    return [];
  }
}

function parseLesson(lessonId: string, raw: string | null): LessonProgress {
  if (!raw) return emptyProgress(lessonId);
  try {
    const data = JSON.parse(raw) as Partial<LessonProgress>;
    return {
      lessonId,
      completedSteps: Array.isArray(data.completedSteps) ? data.completedSteps : [],
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
      lastOpenedAt: typeof data.lastOpenedAt === 'string' ? data.lastOpenedAt : null,
    };
  } catch {
    return emptyProgress(lessonId);
  }
}

const latest = (a: string | null, b: string | null) => (a && b ? (a > b ? a : b) : (a ?? b));

/** Old and new progress of the same lesson together: every finished step, the latest dates. */
function mergeProgress(a: LessonProgress, b: LessonProgress): LessonProgress {
  return {
    lessonId: b.lessonId,
    completedSteps: [...new Set([...b.completedSteps, ...a.completedSteps])],
    updatedAt: latest(a.updatedAt, b.updatedAt),
    lastOpenedAt: latest(a.lastOpenedAt, b.lastOpenedAt),
  };
}

/** A draft moved to `newId`: if its starting code changed too and it was saved for the old one, follow it. */
function renameDraft(newId: string, raw: string): string {
  const rename = lessonRenames.drafts.find((d) => d.draft === newId);
  if (!rename) return raw;
  try {
    const draft = JSON.parse(raw) as { v?: unknown; code?: unknown };
    if (draft.v !== rename.from || typeof draft.code !== 'string') return raw;
    const [before, after] = rename.replace;
    return JSON.stringify({ v: rename.to, code: draft.code.split(before).join(after) });
  } catch {
    return raw;
  }
}

/** Write, then read back: an old key is removed only once its data is safely under the new one. */
function moved(key: string, value: string): boolean {
  write(key, value);
  return read(key) === value;
}

/**
 * 4. Lessons that changed number (src/lib/renames.ts): move progress, drafts and notes to the
 *    new ids, once. Runs before anything is read. If storage fails part way, nothing is
 *    remembered and the next page load tries again; what already moved is not moved twice.
 */
function migrateRenames(): boolean {
  const done = flagKey(`migrated:${lessonRenames.migration}`);
  if (read(done) === '1') return false;
  let ok = true;
  let changed = false;

  for (const [from, to] of Object.entries(lessonRenames.lessons)) {
    // Progress: "lesson:1.1" → "lesson:2.1", merged with anything already there.
    const oldProgress = read(lessonKey(from));
    if (oldProgress !== null) {
      const merged = mergeProgress(parseLesson(to, oldProgress), parseLesson(to, read(lessonKey(to))));
      if (moved(lessonKey(to), JSON.stringify(merged))) remove(lessonKey(from));
      else ok = false;
      changed = true;
    }
    // Drafts: "draft:1-1" and "draft:1-1-modify" → "draft:2-1…" (not "draft:1-10").
    const oldDraft = draftKey(toDataId(from));
    for (const key of allKeys().filter((k) => k === oldDraft || k.startsWith(`${oldDraft}-`))) {
      const newId = toDataId(to) + key.slice(oldDraft.length);
      const raw = read(key);
      if (raw === null) continue;
      // A newer draft already under the new id wins.
      if (read(draftKey(newId)) !== null || moved(draftKey(newId), renameDraft(newId, raw))) remove(key);
      else ok = false;
      changed = true;
    }
  }

  // Notes: the lesson id inside each note.
  const raw = read(NOTES_KEY);
  if (raw !== null) {
    try {
      const notes = JSON.parse(raw) as unknown;
      const newId = (n: unknown) => lessonRenames.lessons[(n as Partial<LessonNote> | null)?.lessonId ?? ''];
      if (Array.isArray(notes) && notes.some(newId)) {
        const renamed = notes.map((n) => (newId(n) ? { ...(n as LessonNote), lessonId: newId(n) } : n));
        if (!moved(NOTES_KEY, JSON.stringify(renamed))) ok = false;
        changed = true;
      }
    } catch {
      // Unreadable notes are left as they are.
    }
  }

  if (ok) write(done, '1');
  return changed;
}

export class LocalStorageProgressStore implements ProgressStore {
  private listeners = new Set<ProgressListener>();

  constructor() {
    if (typeof window !== 'undefined') migrateRenames();
    // 3. Changes made in another tab arrive as "storage" events.
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        const prefix = `${PREFIX}lesson:`;
        if (event.key?.startsWith(prefix)) this.emit(event.key.slice(prefix.length));
        if (event.key === NOTES_KEY) this.emit('notes');
      });
    }
  }

  async getLesson(lessonId: string): Promise<LessonProgress> {
    return parseLesson(lessonId, read(lessonKey(lessonId)));
  }

  async getAll(): Promise<LessonProgress[]> {
    const prefix = `${PREFIX}lesson:`;
    return allKeys()
      .filter((k) => k.startsWith(prefix))
      .map((k) => parseLesson(k.slice(prefix.length), read(k)));
  }

  async completeStep(lessonId: string, step: LessonStep): Promise<void> {
    const progress = await this.getLesson(lessonId);
    if (progress.completedSteps.includes(step)) return;
    progress.completedSteps.push(step);
    progress.updatedAt = new Date().toISOString();
    write(lessonKey(lessonId), JSON.stringify(progress));
    this.emit(lessonId);
  }

  async getDraft(exerciseId: string, version: string): Promise<string | null> {
    // Stored as {"v": version, "code": "..."}; older plain-text drafts have no version.
    const raw = read(draftKey(exerciseId));
    if (!raw) return null;
    try {
      const draft = JSON.parse(raw) as { v?: unknown; code?: unknown };
      return draft.v === version && typeof draft.code === 'string' ? draft.code : null;
    } catch {
      return null;
    }
  }

  async saveDraft(exerciseId: string, version: string, code: string): Promise<void> {
    write(draftKey(exerciseId), JSON.stringify({ v: version, code }));
  }

  async getFlag(name: string): Promise<boolean> {
    return read(flagKey(name)) === '1';
  }

  async setFlag(name: string): Promise<void> {
    write(flagKey(name), '1');
  }

  async getPref(name: string): Promise<string | null> {
    return read(prefKey(name));
  }

  async setPref(name: string, value: string): Promise<void> {
    write(prefKey(name), value);
  }

  async getNotes(): Promise<LessonNote[]> {
    try {
      const notes = JSON.parse(read(NOTES_KEY) ?? '[]') as unknown;
      return Array.isArray(notes) ? (notes as LessonNote[]).filter((n) => n && typeof n.text === 'string') : [];
    } catch {
      return [];
    }
  }

  async addNote(note: Omit<LessonNote, 'id' | 'createdAt'>): Promise<LessonNote> {
    const saved: LessonNote = {
      ...note,
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    write(NOTES_KEY, JSON.stringify([...(await this.getNotes()), saved]));
    this.emit('notes');
    return saved;
  }

  async deleteNote(id: string): Promise<void> {
    write(NOTES_KEY, JSON.stringify((await this.getNotes()).filter((n) => n.id !== id)));
    this.emit('notes');
  }

  async markOpened(lessonId: string): Promise<void> {
    const progress = await this.getLesson(lessonId);
    progress.lastOpenedAt = new Date().toISOString();
    write(lessonKey(lessonId), JSON.stringify(progress));
    this.emit(lessonId);
  }

  async reset(lessonId?: string): Promise<void> {
    if (lessonId) {
      remove(lessonKey(lessonId));
      this.emit(lessonId);
      return;
    }
    for (const key of allKeys()) remove(key);
    this.emit('*');
  }

  subscribe(listener: ProgressListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(lessonId: string): void {
    for (const listener of this.listeners) listener(lessonId);
  }
}
