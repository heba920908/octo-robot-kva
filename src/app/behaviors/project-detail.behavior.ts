import type { BehaviorModel } from './behavior-model';

export type ProjectDetailState =
  | { readonly kind: 'closed' }
  | { readonly kind: 'open'; readonly projectId: string; readonly invokerId: string };

export type ProjectDetailEvent =
  | { readonly type: 'open'; readonly projectId: string; readonly invokerId: string }
  | { readonly type: 'close-button' }
  | { readonly type: 'escape' }
  | { readonly type: 'scrim' }
  | { readonly type: 'back' };

const PROJECT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CLOSED: ProjectDetailState = { kind: 'closed' };
const PROJECT_LAYER = 'project-detail';

export function projectCardInvokerId(projectId: string): string {
  return `project-card-${projectId}`;
}

function validProjectId(value: unknown): value is string {
  return typeof value === 'string' && PROJECT_SLUG_PATTERN.test(value);
}

/** Opening, dismissal and focus return for a single Project without changing the grid filter. */
export const projectDetail: BehaviorModel<ProjectDetailState, ProjectDetailEvent> = {
  id: 'project-detail',
  actor: 'Visitor',
  trigger: 'Activates a Project card, then closes detail with its button, Esc, Back or scrim',
  preconditions: [
    'JavaScript is enabled and a Project card button is enhanced after hydration',
    'No other overlay is open; a single Project detail can be open at a time',
    'The originating button ID is stable and remains mounted when the filter is unchanged',
  ],
  acceptance: ['4.3-AC-01', '4.3-AC-02', '4.3-AC-04'],
  transition(state, event) {
    if (!state || !event) return null;
    const open = state.kind === 'open';
    if (
      open
        ? !validProjectId(state.projectId) ||
          state.invokerId !== projectCardInvokerId(state.projectId)
        : state.kind !== 'closed'
    ) {
      return null;
    }
    switch (event.type) {
      case 'open':
        return !open &&
          validProjectId(event.projectId) &&
          event.invokerId === projectCardInvokerId(event.projectId)
          ? {
              state: {
                kind: 'open',
                projectId: event.projectId,
                invokerId: event.invokerId,
              },
              effects: [
                {
                  kind: 'layer',
                  action: 'open',
                  overlay: PROJECT_LAYER,
                  input: { projectId: event.projectId },
                },
              ],
            }
          : null;
      case 'close-button':
      case 'escape':
      case 'scrim':
        return open
          ? {
              state: CLOSED,
              effects: [
                { kind: 'layer', action: 'close', overlay: PROJECT_LAYER },
                { kind: 'focus', target: state.invokerId },
              ],
            }
          : null;
      case 'back':
        return open
          ? { state: CLOSED, effects: [{ kind: 'focus', target: state.invokerId }] }
          : null;
      default:
        return null;
    }
  },
};
