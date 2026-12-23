import type { BehaviorModel } from './behavior-model';

export type ServiceCtaPrefillState =
  { readonly kind: 'closed' } | { readonly kind: 'open'; readonly serviceId: string };

export type ServiceCtaPrefillEvent =
  | {
      readonly type: 'open-from-service';
      readonly serviceId: string;
      readonly knownServiceIds: readonly string[];
    }
  | { readonly type: 'close-button' }
  | { readonly type: 'escape'; readonly selectOpen: boolean }
  | { readonly type: 'scrim' }
  | { readonly type: 'back' };

/** Matches the immutable Content doc slug contract (AD-12, service.schema.json). */
const SERVICE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const CLOSED: ServiceCtaPrefillState = { kind: 'closed' };
const CLOSE_LAYER = { kind: 'layer', action: 'close', overlay: 'contact-composer' } as const;

/** Element id of the Service CTA that regains focus when the pre-filled composer closes. */
export function serviceCtaInvokerId(serviceId: string): string {
  return `service-cta-${serviceId}`;
}

function isServiceSlug(value: unknown): value is string {
  return typeof value === 'string' && SERVICE_SLUG_PATTERN.test(value);
}

function isKnownServiceIds(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.length > 0 && value.every(isServiceSlug);
}

function focusInvoker(serviceId: string) {
  return { kind: 'focus', target: serviceCtaInvokerId(serviceId) } as const;
}

export const serviceCtaPrefill: BehaviorModel<ServiceCtaPrefillState, ServiceCtaPrefillEvent> = {
  id: 'service-cta-prefill',
  actor: 'Visitor',
  trigger:
    'Activates a Service card CTA to open the Contact composer with that Service pre-selected, then closes it with its button, Esc, the scrim or Back',
  preconditions: [
    'JavaScript is enabled and the Service CTA has been enhanced after hydration',
    'No overlay is active when opening the composer (a Privacy notice may later stack above it)',
  ],
  acceptance: ['3.4-AC-01'],
  transition(state, event) {
    if (!state || !event) return null;
    const open = state.kind === 'open';
    if (open ? !isServiceSlug(state.serviceId) : state.kind !== 'closed') return null;
    switch (event.type) {
      case 'open-from-service':
        return !open &&
          isServiceSlug(event.serviceId) &&
          isKnownServiceIds(event.knownServiceIds) &&
          event.knownServiceIds.includes(event.serviceId)
          ? {
              state: { kind: 'open', serviceId: event.serviceId },
              effects: [
                {
                  kind: 'layer',
                  action: 'open',
                  overlay: 'contact-composer',
                  input: { serviceId: event.serviceId },
                },
              ],
            }
          : null;
      case 'close-button':
      case 'scrim':
        return open
          ? { state: CLOSED, effects: [CLOSE_LAYER, focusInvoker(state.serviceId)] }
          : null;
      case 'escape':
        // A native select popup consumes the first Esc; the panel stays open.
        return open && event.selectOpen === false
          ? { state: CLOSED, effects: [CLOSE_LAYER, focusInvoker(state.serviceId)] }
          : null;
      case 'back':
        // The traversal already consumed the history entry, so no layer effect is needed.
        return open ? { state: CLOSED, effects: [focusInvoker(state.serviceId)] } : null;
      default:
        return null;
    }
  },
};
