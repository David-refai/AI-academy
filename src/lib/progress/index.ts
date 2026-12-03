import { LocalStorageProgressStore } from './local-storage';
import type { ProgressStore } from './types';

export type { LessonNote, LessonProgress, LessonStep, ProgressListener, ProgressStore } from './types';

/**
 * The single store the whole site uses.
 * To switch to server-side progress later, change only this line.
 */
export const progressStore: ProgressStore = new LocalStorageProgressStore();
