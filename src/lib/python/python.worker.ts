/// <reference lib="webworker" />
import { PYODIDE_INDEX_URL } from './config';
import type { FromWorker, ToWorker } from './protocol';

// Minimal shape of the Pyodide API we use (the package's types are not installed).
interface PyProxyDict {
  destroy(): void;
}
interface Pyodide {
  globals: { get(name: 'dict'): () => PyProxyDict };
  setStdout(options: { batched: (line: string) => void }): void;
  setStderr(options: { batched: (line: string) => void }): void;
  runPythonAsync(code: string, options?: { globals?: PyProxyDict }): Promise<unknown>;
}

const post = (message: FromWorker) => self.postMessage(message);

// 1. Load Pyodide once per worker; every run reuses it.
let pyodidePromise: Promise<Pyodide> | null = null;
function getPyodide(): Promise<Pyodide> {
  pyodidePromise ??= (async () => {
    const mod = await import(/* @vite-ignore */ `${PYODIDE_INDEX_URL}pyodide.mjs`);
    return (await mod.loadPyodide({ indexURL: PYODIDE_INDEX_URL })) as Pyodide;
  })();
  return pyodidePromise;
}

// 2. Keep only the learner's part of a Python traceback:
//    File "<exec>", line 3, in <module>
//    ZeroDivisionError: division by zero
function formatError(error: unknown): string {
  const lines = (error instanceof Error ? error.message : String(error)).split('\n').filter(Boolean);
  const start = lines.findIndex((line) => line.includes('File "<exec>"'));
  return (start >= 0 ? lines.slice(start) : lines.slice(-3)).join('\n');
}

self.onmessage = async (event: MessageEvent<ToWorker>) => {
  const message = event.data;

  if (message.type === 'load') {
    try {
      await getPyodide();
      post({ type: 'ready' });
    } catch (error) {
      pyodidePromise = null; // allow a retry
      post({ type: 'load-error', error: formatError(error) });
    }
    return;
  }

  // 3. Run learner code in a fresh namespace, so runs never leak variables into each other.
  let output = '';
  const collect = { batched: (line: string) => (output += line + '\n') };
  try {
    const py = await getPyodide();
    py.setStdout(collect);
    py.setStderr(collect);
    const globals = py.globals.get('dict')();
    try {
      await py.runPythonAsync(message.code, { globals });
    } finally {
      globals.destroy();
    }
    post({ type: 'result', id: message.id, ok: true, output });
  } catch (error) {
    post({ type: 'result', id: message.id, ok: false, output, error: formatError(error) });
  }
};
