import type { SimulationView } from '../types';
import AgentLoop from './AgentLoop';
import ContextBuild from './ContextBuild';
import ContextLayers from './ContextLayers';
import EnvironmentMap from './EnvironmentMap';
import FourWays from './FourWays';
import ProbabilityBars from './ProbabilityBars';
import RequestJourney from './RequestJourney';
import SkillLoading from './SkillLoading';
import SkillScript from './SkillScript';
import TemperatureBars from './TemperatureBars';

/**
 * All simulation views, by the name used in the data files' "view" field.
 * To add a simulation type (agent loop, RAG...), write a view and register it here.
 */
export const simulationViews: Record<string, SimulationView> = {
  'agent-loop': AgentLoop as SimulationView,
  'context-build': ContextBuild as SimulationView,
  'context-layers': ContextLayers as SimulationView,
  'environment-map': EnvironmentMap as SimulationView,
  'four-ways': FourWays as SimulationView,
  'probability-bars': ProbabilityBars as SimulationView,
  'request-journey': RequestJourney as SimulationView,
  'skill-loading': SkillLoading as SimulationView,
  'skill-script': SkillScript as SimulationView,
  'temperature-bars': TemperatureBars as SimulationView,
};

