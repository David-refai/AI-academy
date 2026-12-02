import { useSyncExternalStore } from 'react';
import { getPythonStatus, subscribePythonStatus, type PythonStatus } from './index';

/** React hook: the current Python status ("idle" | "loading" | "ready" | "error"). */
export function usePythonStatus(): PythonStatus {
  return useSyncExternalStore(subscribePythonStatus, getPythonStatus, () => 'idle');
}
