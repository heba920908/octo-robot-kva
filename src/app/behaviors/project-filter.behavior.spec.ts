import { mkdirSync, writeFileSync } from 'node:fs';
import type { BehaviorModel } from './behavior-model';
import {
  projectFilter,
  type ProjectFilterEvent,
  type ProjectFilterState,
} from './project-filter.behavior';

const all: ProjectFilterState = { active: null };
const service: ProjectFilterState = { active: 'instalaciones' };

describe('project-filter behavior (4.2-AC-01)', () => {
  it('declares a finite, typed model and stable acceptance', () => {
    const model: BehaviorModel<ProjectFilterState, ProjectFilterEvent> = projectFilter;
    expect(model.id).toBe('project-filter');
    expect(model.actor).toBe('Visitor');
    expect(model.trigger.length).toBeGreaterThan(0);
    expect(model.preconditions.length).toBeGreaterThan(0);
    expect(model.acceptance).toEqual(['4.2-AC-01']);
  });

  it.each<[string, ProjectFilterState, ProjectFilterEvent, ProjectFilterState | null]>([
    ['select service', all, { type: 'select-service', serviceId: 'instalaciones' }, service],
    [
      'switch service',
      service,
      { type: 'select-service', serviceId: 'validaciones' },
      { active: 'validaciones' },
    ],
    ['select all', service, { type: 'select-all' }, all],
    ['same service', service, { type: 'select-service', serviceId: 'instalaciones' }, service],
    ['already all', all, { type: 'select-all' }, all],
    [
      'active service chip',
      service,
      { type: 'active-chip-press', serviceId: 'instalaciones' },
      service,
    ],
    ['active Todos chip', all, { type: 'active-chip-press', serviceId: null }, all],
    ['active chip without ID', service, { type: 'active-chip-press' }, service],
    [
      'inactive service chip',
      service,
      { type: 'active-chip-press', serviceId: 'validaciones' },
      null,
    ],
    ['inactive Todos chip', service, { type: 'active-chip-press', serviceId: null }, null],
    ['empty service', all, { type: 'select-service', serviceId: '' }, null],
    ['whitespace service', all, { type: 'select-service', serviceId: '  ' }, null],
  ])('%s', (_name, state, event, next) => {
    expect(projectFilter.transition(state, event)).toEqual(
      next ? { state: next, effects: [] } : null,
    );
  });

  it('focuses a changed chip once when a target is supplied, never on a no-op', () => {
    expect(
      projectFilter.transition(all, {
        type: 'select-service',
        serviceId: 'instalaciones',
        chipId: 'service-chip',
      }),
    ).toEqual({ state: service, effects: [{ kind: 'focus', target: 'service-chip' }] });
    expect(projectFilter.transition(service, { type: 'select-all', chipId: 'all-chip' })).toEqual({
      state: all,
      effects: [{ kind: 'focus', target: 'all-chip' }],
    });
    expect(
      projectFilter.transition(service, {
        type: 'select-service',
        serviceId: 'instalaciones',
        chipId: 'service-chip',
      }),
    ).toEqual({ state: service, effects: [] });
    expect(projectFilter.transition(all, { type: 'select-all', chipId: 'all-chip' })).toEqual({
      state: all,
      effects: [],
    });
  });

  it.each<[unknown, unknown]>([
    [null, { type: 'select-all' }],
    [{}, { type: 'select-all' }],
    [{ active: 3 }, { type: 'select-all' }],
    [{ active: '' }, { type: 'select-all' }],
    [all, null],
    [all, {}],
    [all, { type: 'other' }],
    [all, { type: 'select-service' }],
    [all, { type: 'select-service', serviceId: null }],
    [all, { type: 'active-chip-press', serviceId: 3 }],
  ])('rejects malformed state and event without effects', (state, event) => {
    expect(
      projectFilter.transition(state as ProjectFilterState, event as ProjectFilterEvent),
    ).toBeNull();
  });

  it('is pure and deterministic', () => {
    const state = Object.freeze({ active: 'instalaciones' });
    const event = Object.freeze({ type: 'select-service', serviceId: 'validaciones' } as const);
    const first = projectFilter.transition(state, event);
    expect(projectFilter.transition(state, event)).toEqual(first);
    expect(state).toEqual(service);
    expect(event).toEqual({ type: 'select-service', serviceId: 'validaciones' });
  });

  it('records a behavior-flow log', () => {
    const directory = '.agents/workspace/bmad/2026-12-23/4-2';
    mkdirSync(directory, { recursive: true });
    const events: readonly ProjectFilterEvent[] = [
      { type: 'select-service', serviceId: 'instalaciones' },
      { type: 'active-chip-press', serviceId: 'instalaciones' },
      { type: 'select-all' },
      { type: 'select-all' },
      { type: 'select-service', serviceId: '' },
    ];
    let state = all;
    const lines = events.map((event) => {
      const outcome = projectFilter.transition(state, event);
      const from = state.active;
      if (outcome) state = outcome.state;
      return JSON.stringify({
        ts: new Date().toISOString(),
        behaviorId: projectFilter.id,
        from,
        event,
        to: outcome?.state.active ?? null,
        result: outcome ? 'supported' : 'unsupported',
        notes: outcome ? 'selection state; no effects' : 'invalid service ID',
      });
    });
    writeFileSync(`${directory}/project-filter.jsonl`, `${lines.join('\n')}\n`);
  });
});
