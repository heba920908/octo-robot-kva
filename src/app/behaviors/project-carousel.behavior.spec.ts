import { mkdirSync, writeFileSync } from 'node:fs';
import type { BehaviorModel } from './behavior-model';
import {
  createProjectCarouselState,
  projectCarousel,
  type ProjectCarouselEvent,
  type ProjectCarouselState,
} from './project-carousel.behavior';

const state = { index: 0, count: 3 };
const messages = ['Foto 1 de 3: uno', 'Foto 2 de 3: dos', 'Foto 3 de 3: tres'];

describe('project-carousel behavior (4.4-AC-01)', () => {
  it('declares a finite, pure shared model and stable acceptance', () => {
    const model: BehaviorModel<ProjectCarouselState, ProjectCarouselEvent> = projectCarousel;
    expect(model.id).toBe('project-carousel');
    expect(model.actor).toBe('Visitor');
    expect(model.trigger.length).toBeGreaterThan(0);
    expect(model.preconditions.length).toBeGreaterThan(0);
    expect(model.acceptance).toEqual(['4.4-AC-01']);
    expect(createProjectCarouselState(3)).toEqual(state);
  });

  it.each<[string, ProjectCarouselState, ProjectCarouselEvent, number]>([
    ['next', state, { type: 'next', messages }, 1],
    ['previous', { index: 1, count: 3 }, { type: 'previous', messages }, 0],
    ['next wraps', { index: 2, count: 3 }, { type: 'next', messages }, 0],
    ['previous wraps', state, { type: 'previous', messages }, 2],
    ['thumbnail', state, { type: 'thumbnail-select', index: 2, messages }, 2],
    ['select', { index: 2, count: 3 }, { type: 'select', index: 0, messages }, 0],
    ['left swipe threshold', state, { type: 'swipe', deltaX: -40, deltaY: 1, messages }, 1],
    ['right swipe threshold', state, { type: 'swipe', deltaX: 40, messages }, 2],
    ['left wraps', { index: 2, count: 3 }, { type: 'swipe', deltaX: -75, messages }, 0],
    ['right wraps', state, { type: 'swipe', deltaX: 75, messages }, 2],
  ])(
    '%s returns the selected index and only its ordered announcement',
    (_name, from, event, index) => {
      const result = projectCarousel.transition(Object.freeze(from), Object.freeze(event));
      expect(result).toEqual({
        state: { index, count: 3 },
        effects: [{ kind: 'announce', message: messages[index] }],
      });
      expect(projectCarousel.transition(from, event)).toEqual(result);
    },
  );

  it.each<[string, unknown, unknown]>([
    ['empty', { index: 0, count: 0 }, { type: 'next' }],
    ['single', { index: 0, count: 1 }, { type: 'previous' }],
    ['same thumbnail', state, { type: 'select', index: 0 }],
    ['invalid thumbnail', state, { type: 'select', index: 3 }],
    ['negative thumbnail', state, { type: 'select', index: -1 }],
    ['fractional thumbnail', state, { type: 'select', index: 0.5 }],
    ['missing thumbnail', state, { type: 'select' }],
    ['short swipe', state, { type: 'swipe', deltaX: -39.99 }],
    ['vertical swipe', state, { type: 'swipe', deltaX: 50, deltaY: 70 }],
    ['diagonal tie', state, { type: 'swipe', deltaX: 50, deltaY: -50 }],
    ['invalid swipe', state, { type: 'swipe', deltaX: Infinity }],
    ['invalid y', state, { type: 'swipe', deltaX: 60, deltaY: NaN }],
    ['invalid messages', state, { type: 'next', messages: [] }],
    ['blank announcement', state, { type: 'next', messages: ['one', ' ', 'three'] }],
    ['unknown event', state, { type: 'rotate' }],
    ['null event', state, null],
    ['invalid index', { index: 3, count: 3 }, { type: 'next' }],
    ['invalid count', { index: 0, count: 3.5 }, { type: 'next' }],
    ['null state', null, { type: 'next' }],
  ])('%s returns null and no effects', (_name, from, event) => {
    expect(
      projectCarousel.transition(from as ProjectCarouselState, event as ProjectCarouselEvent),
    ).toBeNull();
  });

  it('supports standalone callers without announcement data', () => {
    expect(projectCarousel.transition(state, { type: 'next' })).toEqual({
      state: { index: 1, count: 3 },
      effects: [],
    });
  });

  it('records a reproducible JSONL behavior flow', () => {
    const directory = '.agents/workspace/bmad/2026-12-23/4-4';
    mkdirSync(directory, { recursive: true });
    const events: ProjectCarouselEvent[] = [
      { type: 'next', messages },
      { type: 'previous', messages },
      { type: 'select', index: 2, messages },
      { type: 'swipe', deltaX: -40, messages },
      { type: 'swipe', deltaX: 39, messages },
    ];
    let current = state;
    const lines = events.map((event) => {
      const outcome = projectCarousel.transition(current, event);
      const from = current.index;
      if (outcome) current = outcome.state;
      return JSON.stringify({
        ts: new Date().toISOString(),
        behaviorId: projectCarousel.id,
        from,
        event: event.type,
        to: outcome?.state.index ?? null,
        result: outcome ? 'supported' : 'unsupported',
        notes: outcome?.effects ?? [],
      });
    });
    writeFileSync(`${directory}/project-carousel.jsonl`, `${lines.join('\n')}\n`);
  });
});
