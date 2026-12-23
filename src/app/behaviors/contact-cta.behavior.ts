import type { BehaviorModel } from './behavior-model';

export type ContactCtaSource = 'header' | 'header-sheet' | 'hero' | 'contact-section';

export type ContactCtaState =
  { readonly kind: 'closed' } | { readonly kind: 'open'; readonly source: ContactCtaSource };

export type ContactCtaEvent =
  | { readonly type: 'open'; readonly source: ContactCtaSource }
  | { readonly type: 'close-button' }
  | { readonly type: 'escape'; readonly selectOpen: boolean }
  | { readonly type: 'scrim' }
  | { readonly type: 'back' };

/** Element that regains focus when the composer closes; the sheet CTA is gone, so the toggle. */
export const CONTACT_CTA_INVOKER_IDS: Readonly<Record<ContactCtaSource, string>> = Object.freeze({
  header: 'header-cta',
  'header-sheet': 'menu-toggle',
  hero: 'hero-cta',
  'contact-section': 'contact-cta',
});

const CLOSED: ContactCtaState = { kind: 'closed' };
const OPEN_LAYER = { kind: 'layer', action: 'open', overlay: 'contact-composer' } as const;
const CLOSE_LAYER = { kind: 'layer', action: 'close', overlay: 'contact-composer' } as const;

function isSource(value: unknown): value is ContactCtaSource {
  return typeof value === 'string' && Object.hasOwn(CONTACT_CTA_INVOKER_IDS, value);
}

function focusInvoker(source: ContactCtaSource) {
  return { kind: 'focus', target: CONTACT_CTA_INVOKER_IDS[source] } as const;
}

export const contactCta: BehaviorModel<ContactCtaState, ContactCtaEvent> = {
  id: 'contact-cta',
  actor: 'Visitor',
  trigger:
    'Activates the Header, Hero or Contact section CTA, then closes the composer with its button, Esc, the scrim or Back',
  preconditions: [
    'JavaScript is enabled and the CTA has been enhanced after hydration',
    'No overlay is active when opening the composer (a Privacy notice may later stack above it)',
  ],
  acceptance: ['3.1-AC-02'],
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
      case 'scrim':
        return open ? { state: CLOSED, effects: [CLOSE_LAYER, focusInvoker(state.source)] } : null;
      case 'escape':
        // A native select popup consumes the first Esc; the panel stays open.
        return open && event.selectOpen === false
          ? { state: CLOSED, effects: [CLOSE_LAYER, focusInvoker(state.source)] }
          : null;
      case 'back':
        // The traversal already consumed the history entry, so no layer effect is needed.
        return open ? { state: CLOSED, effects: [focusInvoker(state.source)] } : null;
      default:
        return null;
    }
  },
};
