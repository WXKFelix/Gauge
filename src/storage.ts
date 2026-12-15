import { validPlanning, validWeights, type Planning } from "./planning";
import { validIntentions, type Intentions } from "./weekly";
import { DEFAULT_QUANTIFIED_LIFE, type QuantifiedLifeInputs } from "./quantified-life";
import {
  DEFAULT_JOURNEY,
  type AdvisorFeedback,
  type LifeJourneyState,
} from "./life-journey";
import type { NavigatorPlan } from "./goal-navigator";
import {
  DEFAULT_FOCUS_AREAS,
  type FocusAreaId,
} from "./user-focus";

export const STORAGE_KEY = "quantified-life:v1";

export interface PersistedAppState {
  version: 1;
  inputs: QuantifiedLifeInputs;
  journey: LifeJourneyState;
  advisorFeedback: AdvisorFeedback[];
  focusAreas: FocusAreaId[];
  navigatorPlan: NavigatorPlan | null;
  planning?: Planning;
  intentions?: Intentions;
}

export function defaultPersistedState(): PersistedAppState {
  return {
    version: 1,
    inputs: { ...DEFAULT_QUANTIFIED_LIFE },
    journey: {
      mostlyAtBirth: DEFAULT_JOURNEY.mostlyAtBirth,
      points: DEFAULT_JOURNEY.points.map((p) => ({ ...p })),
    },
    advisorFeedback: [],
    focusAreas: [...DEFAULT_FOCUS_AREAS],
    navigatorPlan: null,
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function nonempty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validTime(value: unknown) {
  return nonempty(value) && Number.isFinite(Date.parse(value));
}

export function isPlan(plan: unknown): plan is NavigatorPlan {
  if (!isRecord(plan) || !nonempty(plan.sourceBundleId) ||
      !nonempty(plan.sourceOptionId) || !nonempty(plan.title) ||
      !validTime(plan.activatedAt) ||
      (plan.nodeLabel !== undefined && typeof plan.nodeLabel !== "string") ||
      !Array.isArray(plan.tasks) || !plan.tasks.length) return false;

  const ids = new Set<string>();
  for (const task of plan.tasks) {
    if (!isRecord(task) || !nonempty(task.id) || ids.has(task.id) ||
        !nonempty(task.label) || typeof task.completed !== "boolean" ||
        (task.horizon !== "today" && task.horizon !== "week") ||
        (task.completedAt !== undefined && !validTime(task.completedAt))) return false;
    ids.add(task.id);
  }
  return true;
}

export function parsePersistedState(raw: string | null): PersistedAppState {
  if (!raw) return defaultPersistedState();
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || data.version !== 1) {
      return defaultPersistedState();
    }
    const base = defaultPersistedState();
    const inputs = isRecord(data.inputs)
      ? { ...base.inputs, ...data.inputs }
      : base.inputs;
    if (!validWeights(inputs.weights)) delete inputs.weights;
    const journey = isRecord(data.journey) && Array.isArray(data.journey.points)
      ? {
          mostlyAtBirth: Boolean(data.journey.mostlyAtBirth),
          points: data.journey.points as LifeJourneyState["points"],
        }
      : base.journey;
    const advisorFeedback = Array.isArray(data.advisorFeedback)
      ? (data.advisorFeedback as AdvisorFeedback[])
      : [];
    const focusAreas = Array.isArray(data.focusAreas)
      ? (data.focusAreas as FocusAreaId[])
      : base.focusAreas;
    const navigatorPlan = isPlan(data.navigatorPlan) ? data.navigatorPlan : null;
    return {
      version: 1,
      inputs,
      journey,
      advisorFeedback,
      focusAreas,
      navigatorPlan,
      planning: validPlanning(data.planning) ? data.planning : undefined,
      intentions: validIntentions(data.intentions) ? data.intentions : {},
    };
  } catch {
    return defaultPersistedState();
  }
}

export function loadPersistedState(key = STORAGE_KEY): PersistedAppState {
  try {
    return parsePersistedState(localStorage.getItem(key));
  } catch {
    return defaultPersistedState();
  }
}

export function savePersistedState(state: PersistedAppState, key = STORAGE_KEY): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
