import { mkdirSync, writeFileSync } from 'node:fs';
import type { BehaviorModel } from './behavior-model';
import {
  PRIVACY_NOTICE_INVOKER_IDS,
  privacyNotice,
  type PrivacyNoticeEvent,
  type PrivacyNoticeSource,
  type PrivacyNoticeState,
} from './privacy-notice.behavior';

const closed: PrivacyNoticeState = { kind: 'closed' };
const openFrom = (source: PrivacyNoticeSource): PrivacyNoticeState => ({ kind: 'open', source });

const openLayer = { kind: 'layer', action: 'open', overlay: 'privacy-notice' };
const closeLayer = { kind: 'layer', action: 'close', overlay: 'privacy-notice' };
const focus = (target: string) => ({ kind: 'focus', target });

const sources: PrivacyNoticeSource[] = ['footer', 'composer'];

describe('privacy-notice behavior model (3.2-AC-01)', () => {
  it('declares the shared model contract and stable acceptance IDs', () => {
    const model: BehaviorModel<PrivacyNoticeState, PrivacyNoticeEvent> = privacyNotice;
    expect(model.id).toBe('privacy-notice');
    expect(model.actor.length).toBeGreaterThan(0);
    expect(model.trigger.length).toBeGreaterThan(0);
    expect(model.preconditions.length).toBeGreaterThan(0);
    expect(model.acceptance).toEqual(['3.2-AC-01']);
  });

  it('maps every source to the element that regains focus', () => {
    expect(PRIVACY_NOTICE_INVOKER_IDS).toEqual({
      footer: 'footer-privacy-link',
      composer: 'composer-privacy-link',
    });
  });

  it.each(sources)('opens the notice from %s', (source) => {
    expect(privacyNotice.transition(closed, { type: 'open', source })).toEqual({
      state: openFrom(source),
      effects: [openLayer],
    });
  });

  it.each(sources)('close button, escape and scrim close and focus the invoker of %s', (source) => {
    const effects = [closeLayer, focus(PRIVACY_NOTICE_INVOKER_IDS[source])];
    const events: PrivacyNoticeEvent[] = [
      { type: 'close-button' },
      { type: 'escape' },
      { type: 'scrim' },
    ];
    for (const event of events) {
      expect(privacyNotice.transition(openFrom(source), event)).toEqual({
        state: closed,
        effects,
      });
    }
  });

  it.each(sources)('back only restores focus to the invoker of %s (entry consumed)', (source) => {
    expect(privacyNotice.transition(openFrom(source), { type: 'back' })).toEqual({
      state: closed,
      effects: [focus(PRIVACY_NOTICE_INVOKER_IDS[source])],
    });
  });

  it.each<[string, unknown, unknown]>([
    ['open while open', openFrom('footer'), { type: 'open', source: 'composer' }],
    ['close button while closed', closed, { type: 'close-button' }],
    ['escape while closed', closed, { type: 'escape' }],
    ['scrim while closed', closed, { type: 'scrim' }],
    ['back while closed', closed, { type: 'back' }],
    ['open with an unknown source', closed, { type: 'open', source: 'header' }],
    ['open without a source', closed, { type: 'open' }],
    ['open with an inherited source name', closed, { type: 'open', source: 'toString' }],
    ['unknown event', closed, { type: 'swipe' }],
    ['null event', closed, null],
    ['null state', null, { type: 'open', source: 'footer' }],
    ['state without kind', {}, { type: 'open', source: 'footer' }],
    ['unknown state kind', { kind: 'busy' }, { type: 'scrim' }],
    ['open state without source', { kind: 'open' }, { type: 'scrim' }],
    ['open state with a bad source', { kind: 'open', source: 'nope' }, { type: 'scrim' }],
  ])('returns null for unsupported pair: %s', (_name, state, event) => {
    expect(
      privacyNotice.transition(
        state as unknown as PrivacyNoticeState,
        event as unknown as PrivacyNoticeEvent,
      ),
    ).toBeNull();
  });

  it('is pure and deterministic and does not mutate its inputs', () => {
    const state = Object.freeze(openFrom('composer'));
    const event = Object.freeze({ type: 'scrim' } as const);
    const first = privacyNotice.transition(state, event);
    expect(privacyNotice.transition(state, event)).toEqual(first);
    expect(state).toEqual(openFrom('composer'));
  });

  it('records the table cases as a behavior-flow log', () => {
    const directory = '.agents/workspace/bmad/2026-11-06/3-2';
    mkdirSync(directory, { recursive: true });
    const cases: Array<{ from: PrivacyNoticeState; event: PrivacyNoticeEvent }> = [
      { from: closed, event: { type: 'open', source: 'footer' } },
      { from: closed, event: { type: 'open', source: 'composer' } },
      { from: openFrom('footer'), event: { type: 'close-button' } },
      { from: openFrom('footer'), event: { type: 'escape' } },
      { from: openFrom('composer'), event: { type: 'scrim' } },
      { from: openFrom('composer'), event: { type: 'back' } },
      { from: openFrom('footer'), event: { type: 'open', source: 'composer' } },
      { from: closed, event: { type: 'close-button' } },
      { from: closed, event: { type: 'back' } },
    ];
    const lines = cases.map(({ from, event }) => {
      const outcome = privacyNotice.transition(from, event);
      return JSON.stringify({
        ts: new Date().toISOString(),
        behaviorId: privacyNotice.id,
        from,
        event,
        to: outcome ? outcome.state : null,
        effects: outcome ? outcome.effects : [],
        result: outcome ? 'supported' : 'unsupported',
      });
    });
    writeFileSync(`${directory}/privacy-notice.jsonl`, `${lines.join('\n')}\n`);
  });
});
