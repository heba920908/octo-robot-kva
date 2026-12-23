import type { BehaviorModel } from './behavior-model';

export interface ProjectFilterState {
  readonly active: string | null;
}

export type ProjectFilterEvent =
  | { readonly type: 'select-service'; readonly serviceId: string; readonly chipId?: string }
  | { readonly type: 'select-all'; readonly chipId?: string }
  | { readonly type: 'active-chip-press'; readonly serviceId?: string | null };

function serviceId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export const projectFilter: BehaviorModel<ProjectFilterState, ProjectFilterEvent> = {
  id: 'project-filter',
  actor: 'Visitor',
  trigger: 'Selects a populated Service chip or Todos in the Project grid',
  preconditions: [
    'JavaScript is enabled and the grid has been enhanced after hydration',
    'At least two Services have Projects',
  ],
  acceptance: ['4.2-AC-01'],
  transition(state, event) {
    if (
      !state ||
      (state.active !== null && !serviceId(state.active)) ||
      !event ||
      typeof event.type !== 'string'
    ) {
      return null;
    }
    switch (event.type) {
      case 'select-service':
        if (!serviceId(event.serviceId)) return null;
        return {
          state: { active: event.serviceId },
          effects:
            state.active !== event.serviceId && serviceId(event.chipId)
              ? [{ kind: 'focus', target: event.chipId }]
              : [],
        };
      case 'select-all':
        return {
          state: { active: null },
          effects:
            state.active !== null && serviceId(event.chipId)
              ? [{ kind: 'focus', target: event.chipId }]
              : [],
        };
      case 'active-chip-press':
        if (event.serviceId !== undefined && event.serviceId !== state.active) return null;
        return { state: { active: state.active }, effects: [] };
      default:
        return null;
    }
  },
};
