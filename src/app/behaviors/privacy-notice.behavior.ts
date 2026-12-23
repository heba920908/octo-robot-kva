import type { BehaviorModel } from './behavior-model';

export type PrivacyNoticeSource = 'footer' | 'composer';

export type PrivacyNoticeState =
  { readonly kind: 'closed' } | { readonly kind: 'open'; readonly source: PrivacyNoticeSource };

export type PrivacyNoticeEvent =
  | { readonly type: 'open'; readonly source: PrivacyNoticeSource }
  | { readonly type: 'close-button' }
  | { readonly type: 'escape' }
  | { readonly type: 'scrim' }
  | { readonly type: 'back' };

/** Element that regains focus when the notice closes. */
export const PRIVACY_NOTICE_INVOKER_IDS: Readonly<Record<PrivacyNoticeSource, string>> =
  Object.freeze({
    footer: 'footer-privacy-link',
    composer: 'composer-privacy-link',
  });

const CLOSED: PrivacyNoticeState = { kind: 'closed' };
const OPEN_LAYER = { kind: 'layer', action: 'open', overlay: 'privacy-notice' } as const;
const CLOSE_LAYER = { kind: 'layer', action: 'close', overlay: 'privacy-notice' } as const;

function isSource(value: unknown): value is PrivacyNoticeSource {
  return typeof value === 'string' && Object.hasOwn(PRIVACY_NOTICE_INVOKER_IDS, value);
}

function focusInvoker(source: PrivacyNoticeSource) {
  return { kind: 'focus', target: PRIVACY_NOTICE_INVOKER_IDS[source] } as const;
}

export const privacyNotice: BehaviorModel<PrivacyNoticeState, PrivacyNoticeEvent> = {
  id: 'privacy-notice',
  actor: 'Visitor',
  trigger:
    'Activates the footer or composer Privacy notice link, then closes the notice with its button, Esc, the scrim or Back',
  preconditions: [
    'JavaScript is enabled and the link has been enhanced after hydration',
    'The notice opens alone or above the Contact composer; no other stack is allowed',
  ],
  acceptance: ['3.2-AC-01'],
  transition(state, event) {
    if (!state || !event) return null;
    const open = state.kind === 'open';
    if (open ? !isSource(state.source) : state.kind !== 'closed') return null;
    switch (event.type) {
      case 'open':
        return !open && isSource(event.source)
          ? { state: { kind: 'open', source: event.source }, effects: [OPEN_LAYER] }
          : null;
      case 'close-button':
      case 'escape':
      case 'scrim':
        return open ? { state: CLOSED, effects: [CLOSE_LAYER, focusInvoker(state.source)] } : null;
      case 'back':
        // The traversal already consumed the history entry, so no layer effect is needed.
        return open ? { state: CLOSED, effects: [focusInvoker(state.source)] } : null;
      default:
        return null;
    }
  },
};
