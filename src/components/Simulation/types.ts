import type { ComponentType, ReactNode } from 'react';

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
  /** Optional looping preview (e.g. the lesson hero picture). */
  preview?: SimulationPreviewData;
}

export interface SimulationStep {
  /** Steps with the same group share one progress dot (e.g. one sentence = one group). */
  group?: number;
  /** One sentence explaining this step. Supports **bold** and `code`. */
  caption: string;
  /** View-specific data, checked by the view itself. */
  scene: unknown;
}

export interface SimulationPreviewData {
  view: string;
  /** Time between frames when looping. */
  intervalMs?: number;
  frames: unknown[];
}

/** Every view receives the current scene and the rendered caption, and decides the layout. */
export interface SimulationViewProps<Scene = unknown> {
  scene: Scene;
  caption: ReactNode;
  /** Position in the step list, so views can restart animations per step. */
  stepIndex: number;
}
export type SimulationView = ComponentType<SimulationViewProps<never>>;

export interface PreviewViewProps<Frame = unknown> {
  frame: Frame;
  frameIndex: number;
}
export type PreviewView = ComponentType<PreviewViewProps<never>>;
