import { mkdirSync, writeFileSync } from 'node:fs';
import type { BehaviorModel } from './behavior-model';
import {
  CONTACT_CTA_INVOKER_IDS,
  contactCta,
  type ContactCtaEvent,
  type ContactCtaSource,
  type ContactCtaState,
} from './contact-cta.behavior';

const closed: ContactCtaState = { kind: 'closed' };
const openFrom = (source: ContactCtaSource): ContactCtaState => ({ kind: 'open', source });

const openLayer = { kind: 'layer', action: 'open', overlay: 'contact-composer' };
const closeLayer = { kind: 'layer', action: 'close', overlay: 'contact-composer' };
const focus = (target: string) => ({ kind: 'focus', target });

const sources: ContactCtaSource[] = ['header', 'header-sheet', 'hero', 'contact-section'];

describe('contact-cta behavior model (3.1-AC-02)', () => {
  it('declares the shared model contract and stable acceptance IDs', () => {
    const model: BehaviorModel<ContactCtaState, ContactCtaEvent> = contactCta;
    expect(model.id).toBe('contact-cta');
    expect(model.actor.length).toBeGreaterThan(0);
    expect(model.trigger.length).toBeGreaterThan(0);
    expect(model.preconditions.length).toBeGreaterThan(0);
    expect(model.acceptance).toEqual(['3.1-AC-02']);
  });

  it('maps every source to the element that regains focus', () => {
    expect(CONTACT_CTA_INVOKER_IDS).toEqual({
      header: 'header-cta',
      'header-sheet': 'menu-toggle',
      hero: 'hero-cta',
      'contact-section': 'contact-cta',
    });
  });

  it.each(sources)('opens the composer from %s', (source) => {
    expect(contactCta.transition(closed, { type: 'open', source })).toEqual({
      state: openFrom(source),
      effects: [openLayer],
    });
  });

  it.each(sources)('close button, escape and scrim close and focus the invoker of %s', (source) => {
    const effects = [closeLayer, focus(CONTACT_CTA_INVOKER_IDS[source])];
    const events: ContactCtaEvent[] = [
      { type: 'close-button' },
      { type: 'escape', selectOpen: false },
      { type: 'scrim' },
    ];
    for (const event of events) {
      expect(contactCta.transition(openFrom(source), event)).toEqual({ state: closed, effects });
    }
  });

  it.each(sources)('back only restores focus to the invoker of %s (entry consumed)', (source) => {
    expect(contactCta.transition(openFrom(source), { type: 'back' })).toEqual({
      state: closed,
      effects: [focus(CONTACT_CTA_INVOKER_IDS[source])],
    });
  });

  it.each<[string, unknown, unknown]>([
    ['open while open', openFrom('header'), { type: 'open', source: 'hero' }],
    ['escape while a select is open', openFrom('hero'), { type: 'escape', selectOpen: true }],
    ['close button while closed', closed, { type: 'close-button' }],
    ['escape while closed', closed, { type: 'escape', selectOpen: false }],
    ['scrim while closed', closed, { type: 'scrim' }],
    ['back while closed', closed, { type: 'back' }],
    ['open with an unknown source', closed, { type: 'open', source: 'footer' }],
    ['open without a source', closed, { type: 'open' }],
    ['open with an inherited source name', closed, { type: 'open', source: 'toString' }],
    ['escape without selectOpen', openFrom('header'), { type: 'escape' }],
    [
      'escape with non-boolean selectOpen',
      openFrom('header'),
      { type: 'escape', selectOpen: 'no' },
    ],
    ['unknown event', closed, { type: 'swipe' }],
    ['null event', closed, null],
    ['null state', null, { type: 'open', source: 'header' }],
    ['state without kind', {}, { type: 'open', source: 'header' }],
    ['unknown state kind', { kind: 'busy' }, { type: 'scrim' }],
    ['open state without source', { kind: 'open' }, { type: 'scrim' }],
    ['open state with a bad source', { kind: 'open', source: 'nope' }, { type: 'scrim' }],
  ])('returns null for unsupported pair: %s', (_name, state, event) => {
    expect(
      contactCta.transition(
        state as unknown as ContactCtaState,
        event as unknown as ContactCtaEvent,
      ),
    ).toBeNull();
  });

  it('is pure and deterministic and does not mutate its inputs', () => {
    const state = Object.freeze(openFrom('hero'));
    const event = Object.freeze({ type: 'scrim' } as const);
    const first = contactCta.transition(state, event);
    expect(contactCta.transition(state, event)).toEqual(first);
    expect(state).toEqual(openFrom('hero'));
  });

  it('records the table cases as a behavior-flow log', () => {
    const directory = '.agents/workspace/bmad/2026-11-05/3-1';
    mkdirSync(directory, { recursive: true });
    const cases: Array<{ from: ContactCtaState; event: ContactCtaEvent }> = [
      { from: closed, event: { type: 'open', source: 'header' } },
      { from: closed, event: { type: 'open', source: 'header-sheet' } },
      { from: closed, event: { type: 'open', source: 'hero' } },
      { from: closed, event: { type: 'open', source: 'contact-section' } },
      { from: openFrom('header'), event: { type: 'close-button' } },
      { from: openFrom('hero'), event: { type: 'escape', selectOpen: false } },
      { from: openFrom('hero'), event: { type: 'escape', selectOpen: true } },
      { from: openFrom('contact-section'), event: { type: 'scrim' } },
      { from: openFrom('header-sheet'), event: { type: 'back' } },
      { from: openFrom('header'), event: { type: 'open', source: 'hero' } },
      { from: closed, event: { type: 'back' } },
    ];
    const lines = cases.map(({ from, event }) => {
      const outcome = contactCta.transition(from, event);
      return JSON.stringify({
        ts: new Date().toISOString(),
        behaviorId: contactCta.id,
        from,
        event,
        to: outcome ? outcome.state : null,
        effects: outcome ? outcome.effects : [],
        result: outcome ? 'supported' : 'unsupported',
      });
    });
    writeFileSync(`${directory}/contact-cta.jsonl`, `${lines.join('\n')}\n`);
  });
});
