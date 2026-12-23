import { mkdirSync, writeFileSync } from 'node:fs';
import type { BehaviorModel } from './behavior-model';
import {
  projectCtaInvokerId,
  serviceCtaInvokerId,
  serviceCtaPrefill,
  type ServiceCtaPrefillEvent,
  type ServiceCtaPrefillState,
} from './service-cta-prefill.behavior';

const closed: ServiceCtaPrefillState = { kind: 'closed' };
const openFrom = (serviceId: string): ServiceCtaPrefillState => ({ kind: 'open', serviceId });
const projectOpen = (projectId = 'red-ambiental', serviceId = 'instalaciones') =>
  ({ kind: 'open', serviceId, projectId }) as const;

const knownServiceIds = [
  'desarrollo-e-ingenieria-de-proyecto',
  'instalaciones',
  'puesta-en-marcha-y-validaciones',
  'servicios-de-datos',
] as const;

const openLayer = (serviceId: string) => ({
  kind: 'layer',
  action: 'open',
  overlay: 'contact-composer',
  input: { serviceId },
});
const replaceLayer = (serviceId: string) => ({
  kind: 'layer',
  action: 'replace',
  overlay: 'contact-composer',
  input: { serviceId },
});
const closeLayer = { kind: 'layer', action: 'close', overlay: 'contact-composer' };
const focus = (target: string) => ({ kind: 'focus', target });

describe('service-cta-prefill behavior model (3.4-AC-01)', () => {
  it('declares the shared model contract and stable acceptance IDs', () => {
    const model: BehaviorModel<ServiceCtaPrefillState, ServiceCtaPrefillEvent> = serviceCtaPrefill;
    expect(model.id).toBe('service-cta-prefill');
    expect(model.actor.length).toBeGreaterThan(0);
    expect(model.trigger.length).toBeGreaterThan(0);
    expect(model.preconditions.length).toBeGreaterThan(0);
    expect(model.acceptance).toEqual(['3.4-AC-01', '4.5-AC-01']);
  });

  it('derives the Service CTA invoker id from the immutable Service slug', () => {
    expect(serviceCtaInvokerId('instalaciones')).toBe('service-cta-instalaciones');
    expect(serviceCtaInvokerId('servicios-de-datos')).toBe('service-cta-servicios-de-datos');
  });

  it('derives a stable Project card button invoker id', () => {
    expect(projectCtaInvokerId('red-ambiental')).toBe('project-card-red-ambiental');
    expect(projectCtaInvokerId('larousse')).toBe('project-card-larousse');
  });

  it('replaces detail with composer and retains only the originating Project for focus (4.5-AC-01)', () => {
    const event = Object.freeze({
      type: 'open-from-project',
      projectId: 'red-ambiental',
      serviceId: 'instalaciones',
      knownServiceIds: Object.freeze([...knownServiceIds]),
    } as const);
    const expected = { state: projectOpen(), effects: [replaceLayer('instalaciones')] };
    expect(serviceCtaPrefill.transition(closed, event)).toEqual(expected);
    expect(serviceCtaPrefill.transition(closed, event)).toEqual(expected);
    expect(event.projectId).toBe('red-ambiental');
  });

  it.each([
    { type: 'close-button' },
    { type: 'escape', selectOpen: false },
    { type: 'scrim' },
  ] as const)('closes and focuses the Project button for %j (4.5-AC-01)', (event) => {
    expect(serviceCtaPrefill.transition(projectOpen('larousse'), event)).toEqual({
      state: closed,
      effects: [closeLayer, focus('project-card-larousse')],
    });
  });

  it('Back focuses the Project without closing again, while Esc with a native select is inert (4.5-AC-01)', () => {
    expect(serviceCtaPrefill.transition(projectOpen(), { type: 'back' })).toEqual({
      state: closed,
      effects: [focus('project-card-red-ambiental')],
    });
    expect(
      serviceCtaPrefill.transition(projectOpen(), { type: 'escape', selectOpen: true }),
    ).toBeNull();
  });

  it.each([
    { projectId: '' },
    { projectId: 'Red Ambiental' },
    { projectId: 'bad!' },
    { serviceId: 'unknown' },
    { serviceId: '' },
    { knownServiceIds: [] },
    { knownServiceIds: ['instalaciones', 'Invalid'] },
  ])('rejects invalid Project input %j without effects (4.5-AC-01)', (invalid) => {
    const event = {
      type: 'open-from-project',
      projectId: 'red-ambiental',
      serviceId: 'instalaciones',
      knownServiceIds,
      ...invalid,
    } as const;
    expect(serviceCtaPrefill.transition(closed, event)).toBeNull();
  });

  it('rejects a second Project entry and malformed Project state without effects', () => {
    const event = {
      type: 'open-from-project',
      projectId: 'red-ambiental',
      serviceId: 'instalaciones',
      knownServiceIds,
    } as const;
    expect(serviceCtaPrefill.transition(projectOpen(), event)).toBeNull();
    expect(serviceCtaPrefill.transition(openFrom('instalaciones'), event)).toBeNull();
    expect(
      serviceCtaPrefill.transition(projectOpen(), {
        type: 'open-from-service',
        serviceId: 'instalaciones',
        knownServiceIds,
      }),
    ).toBeNull();
    expect(serviceCtaPrefill.transition(projectOpen('bad!'), { type: 'close-button' })).toBeNull();
  });

  it.each(knownServiceIds)('opens the composer pre-filled with %s', (serviceId) => {
    expect(
      serviceCtaPrefill.transition(closed, {
        type: 'open-from-service',
        serviceId,
        knownServiceIds,
      }),
    ).toEqual({
      state: openFrom(serviceId),
      effects: [openLayer(serviceId)],
    });
  });

  it('accepts a content-only fifth Service slug with no model change (NFR5)', () => {
    const fiveIds = [...knownServiceIds, 'mantenimiento-industrial'];
    expect(
      serviceCtaPrefill.transition(closed, {
        type: 'open-from-service',
        serviceId: 'mantenimiento-industrial',
        knownServiceIds: fiveIds,
      }),
    ).toEqual({
      state: openFrom('mantenimiento-industrial'),
      effects: [openLayer('mantenimiento-industrial')],
    });
  });

  it.each(knownServiceIds)(
    'close button, escape and scrim close and focus the invoker of %s',
    (serviceId) => {
      const effects = [closeLayer, focus(serviceCtaInvokerId(serviceId))];
      const events: ServiceCtaPrefillEvent[] = [
        { type: 'close-button' },
        { type: 'escape', selectOpen: false },
        { type: 'scrim' },
      ];
      for (const event of events) {
        expect(serviceCtaPrefill.transition(openFrom(serviceId), event)).toEqual({
          state: closed,
          effects,
        });
      }
    },
  );

  it.each(knownServiceIds)(
    'back only restores focus to the invoker of %s (entry already consumed)',
    (serviceId) => {
      expect(serviceCtaPrefill.transition(openFrom(serviceId), { type: 'back' })).toEqual({
        state: closed,
        effects: [focus(serviceCtaInvokerId(serviceId))],
      });
    },
  );

  it.each<[string, unknown, unknown]>([
    [
      'open while open',
      openFrom('instalaciones'),
      { type: 'open-from-service', serviceId: 'servicios-de-datos', knownServiceIds },
    ],
    [
      'open with unknown serviceId',
      closed,
      { type: 'open-from-service', serviceId: 'desconocido', knownServiceIds },
    ],
    [
      'open with empty serviceId',
      closed,
      { type: 'open-from-service', serviceId: '', knownServiceIds },
    ],
    [
      'open with non-slug serviceId (display name)',
      closed,
      {
        type: 'open-from-service',
        serviceId: 'Instalaciones',
        knownServiceIds: ['Instalaciones'],
      },
    ],
    [
      'open with whitespace/punctuation slug',
      closed,
      {
        type: 'open-from-service',
        serviceId: 'bad slug!',
        knownServiceIds: ['bad slug!'],
      },
    ],
    [
      'open with empty knownServiceIds',
      closed,
      { type: 'open-from-service', serviceId: 'instalaciones', knownServiceIds: [] },
    ],
    [
      'open with malformed knownServiceIds containing non-slug',
      closed,
      {
        type: 'open-from-service',
        serviceId: 'instalaciones',
        knownServiceIds: ['instalaciones', 'Not A Slug'],
      },
    ],
    [
      'open with non-array knownServiceIds',
      closed,
      { type: 'open-from-service', serviceId: 'instalaciones', knownServiceIds: 'instalaciones' },
    ],
    ['open without serviceId', closed, { type: 'open-from-service', knownServiceIds }],
    [
      'open with inherited property name not in knownServiceIds',
      closed,
      { type: 'open-from-service', serviceId: 'toString', knownServiceIds },
    ],
    [
      'escape while a select is open',
      openFrom('instalaciones'),
      { type: 'escape', selectOpen: true },
    ],
    ['escape without selectOpen', openFrom('instalaciones'), { type: 'escape' }],
    [
      'escape with non-boolean selectOpen',
      openFrom('instalaciones'),
      { type: 'escape', selectOpen: 'no' },
    ],
    ['close button while closed', closed, { type: 'close-button' }],
    ['escape while closed', closed, { type: 'escape', selectOpen: false }],
    ['scrim while closed', closed, { type: 'scrim' }],
    ['back while closed', closed, { type: 'back' }],
    ['unknown event', closed, { type: 'open', source: 'header' }],
    ['null event', closed, null],
    [
      'null state',
      null,
      { type: 'open-from-service', serviceId: 'instalaciones', knownServiceIds },
    ],
    [
      'state without kind',
      {},
      { type: 'open-from-service', serviceId: 'instalaciones', knownServiceIds },
    ],
    ['unknown state kind', { kind: 'busy' }, { type: 'scrim' }],
    ['open state without serviceId', { kind: 'open' }, { type: 'scrim' }],
    ['open state with empty serviceId', { kind: 'open', serviceId: '' }, { type: 'scrim' }],
    [
      'open state with non-slug serviceId',
      { kind: 'open', serviceId: 'Instalaciones Eléctricas' },
      { type: 'scrim' },
    ],
  ])('returns null for unsupported pair: %s', (_name, state, event) => {
    expect(
      serviceCtaPrefill.transition(
        state as unknown as ServiceCtaPrefillState,
        event as unknown as ServiceCtaPrefillEvent,
      ),
    ).toBeNull();
  });

  it('is pure and deterministic and does not mutate its inputs', () => {
    const ids = Object.freeze([...knownServiceIds]);
    const state = Object.freeze(closed);
    const event = Object.freeze({
      type: 'open-from-service',
      serviceId: 'instalaciones',
      knownServiceIds: ids,
    } as const);
    const first = serviceCtaPrefill.transition(state, event);
    expect(serviceCtaPrefill.transition(state, event)).toEqual(first);
    expect(state).toEqual(closed);
    expect(ids).toEqual([...knownServiceIds]);
  });

  it('records the table cases as a behavior-flow log', () => {
    const directory = '.agents/workspace/bmad/2026-12-23/3-4';
    mkdirSync(directory, { recursive: true });
    const cases: Array<{ from: ServiceCtaPrefillState; event: ServiceCtaPrefillEvent }> = [
      {
        from: closed,
        event: {
          type: 'open-from-service',
          serviceId: 'desarrollo-e-ingenieria-de-proyecto',
          knownServiceIds,
        },
      },
      {
        from: closed,
        event: { type: 'open-from-service', serviceId: 'instalaciones', knownServiceIds },
      },
      {
        from: closed,
        event: { type: 'open-from-service', serviceId: 'desconocido', knownServiceIds },
      },
      { from: openFrom('instalaciones'), event: { type: 'close-button' } },
      { from: openFrom('instalaciones'), event: { type: 'escape', selectOpen: false } },
      { from: openFrom('instalaciones'), event: { type: 'escape', selectOpen: true } },
      { from: openFrom('servicios-de-datos'), event: { type: 'scrim' } },
      { from: openFrom('puesta-en-marcha-y-validaciones'), event: { type: 'back' } },
      {
        from: openFrom('instalaciones'),
        event: { type: 'open-from-service', serviceId: 'servicios-de-datos', knownServiceIds },
      },
      { from: closed, event: { type: 'back' } },
    ];
    const lines = cases.map(({ from, event }) => {
      const outcome = serviceCtaPrefill.transition(from, event);
      return JSON.stringify({
        ts: new Date().toISOString(),
        behaviorId: serviceCtaPrefill.id,
        from,
        event,
        to: outcome ? outcome.state : null,
        effects: outcome ? outcome.effects : [],
        result: outcome ? 'supported' : 'unsupported',
      });
    });
    writeFileSync(`${directory}/service-cta-prefill.jsonl`, `${lines.join('\n')}\n`);
  });

  it('records the Project entry and dismissals as a behavior-flow log (4.5-AC-01)', () => {
    const directory = '.agents/workspace/bmad/2026-12-23/4-5';
    mkdirSync(directory, { recursive: true });
    const cases: Array<{ from: ServiceCtaPrefillState; event: ServiceCtaPrefillEvent }> = [
      {
        from: closed,
        event: {
          type: 'open-from-project',
          projectId: 'red-ambiental',
          serviceId: 'instalaciones',
          knownServiceIds,
        },
      },
      { from: projectOpen(), event: { type: 'close-button' } },
      { from: projectOpen(), event: { type: 'escape', selectOpen: false } },
      { from: projectOpen(), event: { type: 'escape', selectOpen: true } },
      { from: projectOpen(), event: { type: 'scrim' } },
      { from: projectOpen(), event: { type: 'back' } },
    ];
    const lines = cases.map(({ from, event }) => {
      const outcome = serviceCtaPrefill.transition(from, event);
      return JSON.stringify({
        ts: new Date().toISOString(),
        behaviorId: serviceCtaPrefill.id,
        from,
        event,
        to: outcome?.state ?? null,
        effects: outcome?.effects ?? [],
        result: outcome ? 'supported' : 'unsupported',
      });
    });
    writeFileSync(`${directory}/service-cta-prefill.jsonl`, `${lines.join('\n')}\n`);
  });
});
