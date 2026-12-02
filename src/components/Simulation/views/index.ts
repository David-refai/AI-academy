import type { PreviewView, SimulationView } from '../types';
import Candidates from './Candidates';
import ProbabilityBars from './ProbabilityBars';

/**
 * All simulation views, by the name used in the data files' "view" field.
 * To add a simulation type (agent loop, RAG...), write a view and register it here.
 */
export const simulationViews: Record<string, SimulationView> = {
  'probability-bars': ProbabilityBars as SimulationView,
};

export const previewViews: Record<string, PreviewView> = {
  candidates: Candidates as PreviewView,
};
