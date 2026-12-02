export const trackedFeatures = ['home', 'planner', 'itinerary', 'expenses', 'memories', 'atlas', 'feedback'] as const;
export type TrackedFeature = typeof trackedFeatures[number];

export const trackedActions = {
  add_day: 'planner',
  add_place: 'planner',
  share_itinerary: 'itinerary',
  share_memories: 'memories',
  share_atlas: 'atlas',
  save_budget: 'expenses',
} as const satisfies Record<string, TrackedFeature>;
export type TrackedAction = keyof typeof trackedActions;

export type ProductEvent = {
  id: string;
  feature: TrackedFeature;
  kind: 'view' | 'click' | 'heartbeat';
  action?: TrackedAction;
};
