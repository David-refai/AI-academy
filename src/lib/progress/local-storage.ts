import type { LessonNote, LessonProgress, LessonStep, ProgressListener, ProgressStore } from './types';

// 1. All keys share one prefix, so reset() can find them and nothing else is touched.
const PREFIX = 'ai-academy:v1:';
const lessonKey = (lessonId: string) => `${PREFIX}lesson:${lessonId}`; // "ai-academy:v1:lesson:1.1"
const draftKey = (exerciseId: string) => `${PREFIX}draft:${exerciseId}`; // "ai-academy:v1:draft:1-1"
const flagKey = (name: string) => `${PREFIX}flag:${name}`; // "ai-academy:v1:flag:editor-tour-seen"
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

export class LocalStorageProgressStore implements ProgressStore {
  private listeners = new Set<ProgressListener>();

  constructor() {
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
