/** Messages between the page and the Python Web Worker. */

export type ToWorker = { type: 'load' } | { type: 'run'; id: number; code: string };

export type FromWorker =
  | { type: 'ready' }
  | { type: 'load-error'; error: string }
  | { type: 'result'; id: number; ok: boolean; output: string; error?: string };
