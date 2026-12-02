import type { SimulationView } from '../types';
import ProbabilityBars from './ProbabilityBars';

/**
 * All simulation views, by the name used in the data files' "view" field.
 * To add a simulation type (agent loop, RAG...), write a view and register it here.
 */
export const simulationViews: Record<string, SimulationView> = {
  'probability-bars': ProbabilityBars as SimulationView,
};

