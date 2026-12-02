import { RUN_TIMEOUT_MS } from './config';
import type { FromWorker, ToWorker } from './protocol';

/**
 * Python in the browser (Pyodide inside a Web Worker).
 * One worker per page, shared by every example and exercise.
 */

export type PythonStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface RunResult {
  ok: boolean;
  /** Everything the code printed, e.g. "like -> coffee: 67%\n" */
  output: string;
  /** Short error text when ok is false */
  error?: string;
  /** True when the code was stopped after RUN_TIMEOUT_MS */
  timedOut?: boolean;
}

let worker: Worker | null = null;
let status: PythonStatus = 'idle';
let nextId = 1;
const statusListeners = new Set<() => void>();
const pending = new Map<number, (result: RunResult) => void>();
let readyWaiters: Array<{ resolve: () => void; reject: (e: Error) => void }> = [];

function setStatus(next: PythonStatus): void {
  status = next;
  for (const listener of statusListeners) listener();
}

function send(message: ToWorker): void {
  worker?.postMessage(message);
}

// 1. Create the worker and start loading Pyodide (only once).
function ensureWorker(): void {
  if (worker || typeof window === 'undefined') return;
  worker = new Worker(new URL('./python.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (event: MessageEvent<FromWorker>) => {
    const message = event.data;
    if (message.type === 'ready') {
      setStatus('ready');
      readyWaiters.forEach((w) => w.resolve());
      readyWaiters = [];
    } else if (message.type === 'load-error') {
      failLoading(message.error);
    } else {
      const resolve = pending.get(message.id);
      pending.delete(message.id);
      resolve?.({ ok: message.ok, output: message.output, error: message.error });
    }
  };
  worker.onerror = () => failLoading('worker error');
  setStatus('loading');
  send({ type: 'load' });
}

function failLoading(error: string): void {
  worker?.terminate();
  worker = null;
  setStatus('error');
  readyWaiters.forEach((w) => w.reject(new Error(error)));
  readyWaiters = [];
}

function whenReady(): Promise<void> {
  ensureWorker();
  if (status === 'ready') return Promise.resolve();
  return new Promise((resolve, reject) => readyWaiters.push({ resolve, reject }));
}

/** Start loading Python now. Safe to call many times. */
export function preloadPython(): void {
  if (status === 'error') status = 'idle'; // retry after a failed load
  ensureWorker();
}

/**
 * Start loading Python when the browser is idle, so the page itself loads first.
 * requestIdleCallback is missing in some Safari versions: fall back to setTimeout.
 */
export function schedulePythonPreload(): void {
  if (typeof window === 'undefined') return;
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => preloadPython(), { timeout: 3000 });
  } else {
    setTimeout(preloadPython, 1500);
  }
}

/**
 * Run Python code and collect its output.
 * The timeout starts only after Python is loaded, so a slow first download is never "a timeout".
 */
export async function runPython(code: string, timeoutMs = RUN_TIMEOUT_MS): Promise<RunResult> {
  if (status === 'error') preloadPython();
  try {
    await whenReady();
  } catch (error) {
    return { ok: false, output: '', error: (error as Error).message };
  }

  const id = nextId++;
  return new Promise<RunResult>((resolve) => {
    const timer = setTimeout(() => {
      // 2. Stuck code (e.g. `while True: pass`) cannot be interrupted: replace the worker.
      pending.delete(id);
      worker?.terminate();
      worker = null;
      for (const other of pending.values()) other({ ok: false, output: '', timedOut: true });
      pending.clear();
      resolve({ ok: false, output: '', timedOut: true });
      ensureWorker(); // reload in the background for the next run
    }, timeoutMs);

    pending.set(id, (result) => {
      clearTimeout(timer);
      resolve(result);
    });
    send({ type: 'run', id, code });
  });
}

export function getPythonStatus(): PythonStatus {
  return status;
}

export function subscribePythonStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}
