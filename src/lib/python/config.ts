/**
 * Pyodide is pinned to an exact version (docs/TECH.md). Upgrading is a manual
 * decision: change this value, test every lesson, and record it in TECH.md.
 */
export const PYODIDE_VERSION = '314.0.8';
export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

/** Learner code is stopped after this long (an infinite loop must not freeze anything). */
export const RUN_TIMEOUT_MS = 5000;
