import type { ComponentType, ReactNode } from 'react';
import type { Lang } from '@/i18n';

/**
 * src/data/lessons/<id>/simulation.<lang>.json
 *
 * The engine knows nothing about any lesson. It walks through `steps` and hands
 * each step's `scene` to the view named in `view`. New kinds of simulation
 * (agent loop, RAG pipeline...) are new views, not new engines.
 */
export interface SimulationData {
  /** Which view draws the scenes, e.g. "probability-bars". */
  view: string;
  steps: SimulationStep[];
}

export interface SimulationStep {
  /** Steps with the same group share one progress dot (e.g. one sentence = one group). */
  group?: number;
  /** One sentence explaining this step. Supports **bold** and `code`. */
  caption: string;
  /** View-specific data, checked by the view itself. */
  scene: unknown;
}

/** Every view receives the current scene and the rendered caption, and decides the layout. */
export interface SimulationViewProps<Scene = unknown> {
  scene: Scene;
  caption: ReactNode;
  /** Position in the step list, so views can restart animations per step. */
  stepIndex: number;
  /** For views with their own buttons or labels (from the translation files). */
  lang: Lang;
}
export type SimulationView = ComponentType<SimulationViewProps<never>>;

