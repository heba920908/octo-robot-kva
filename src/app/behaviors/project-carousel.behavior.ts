import type { BehaviorModel } from './behavior-model';

export interface ProjectCarouselState {
  readonly index: number;
  readonly count: number;
}

type Announcement = { readonly messages?: readonly string[] };

export type ProjectCarouselEvent =
  | ({ readonly type: 'next' } & Announcement)
  | ({ readonly type: 'previous' } & Announcement)
  | ({ readonly type: 'select' | 'thumbnail-select'; readonly index: number } & Announcement)
  | ({ readonly type: 'swipe'; readonly deltaX: number; readonly deltaY?: number } & Announcement);

export const PROJECT_CAROUSEL_SWIPE_THRESHOLD = 40;

export function createProjectCarouselState(count: number): ProjectCarouselState {
  return { index: 0, count };
}

function integer(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

function valid(state: ProjectCarouselState): boolean {
  return (
    !!state &&
    integer(state.count) &&
    state.count >= 0 &&
    integer(state.index) &&
    state.index >= 0 &&
    (state.count === 0 ? state.index === 0 : state.index < state.count)
  );
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export const projectCarousel: BehaviorModel<ProjectCarouselState, ProjectCarouselEvent> = {
  id: 'project-carousel',
  actor: 'Visitor',
  trigger: 'Selects a Project photo with arrows, thumbnails, keyboard or a horizontal swipe',
  preconditions: [
    'At least two photos exist; single-photo carousels do not navigate',
    'A swipe must move at least 40 px and be primarily horizontal',
    'Selection must reference an existing, different photo',
  ],
  acceptance: ['4.4-AC-01'],
  transition(state, event) {
    if (!valid(state) || !event || state.count < 2) return null;
    let index: number;
    switch (event.type) {
      case 'next':
        index = (state.index + 1) % state.count;
        break;
      case 'previous':
        index = (state.index - 1 + state.count) % state.count;
        break;
      case 'select':
      case 'thumbnail-select':
        if (!integer(event.index) || event.index < 0 || event.index >= state.count) return null;
        index = event.index;
        break;
      case 'swipe':
        if (
          !finite(event.deltaX) ||
          (event.deltaY !== undefined && !finite(event.deltaY)) ||
          Math.abs(event.deltaX) < PROJECT_CAROUSEL_SWIPE_THRESHOLD ||
          Math.abs(event.deltaX) <= Math.abs(event.deltaY ?? 0)
        ) {
          return null;
        }
        index = (state.index + (event.deltaX < 0 ? 1 : -1) + state.count) % state.count;
        break;
      default:
        return null;
    }
    if (index === state.index) return null;
    const messages = event.messages;
    if (messages !== undefined && (!Array.isArray(messages) || messages.length !== state.count)) {
      return null;
    }
    const message = messages?.[index];
    if (messages && (typeof message !== 'string' || !message.trim())) return null;
    return {
      state: { index, count: state.count },
      effects: message ? [{ kind: 'announce', message }] : [],
    };
  },
};

export const projectCarouselBehavior = projectCarousel;
