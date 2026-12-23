import { Injectable, inject, signal, type OnDestroy } from '@angular/core';
import {
  contactCta,
  type ContactCtaEvent,
  type ContactCtaSource,
  type ContactCtaState,
} from '../../behaviors/contact-cta.behavior';
import {
  serviceCtaPrefill,
  type ServiceCtaPrefillEvent,
  type ServiceCtaPrefillState,
} from '../../behaviors/service-cta-prefill.behavior';
import { ContentFacade } from '../content/content-facade';
import { EffectRunner, type Effect } from '../effects/effects';
import { LayerController } from '../layers/layers';
import { MobileMenu } from '../navigation/mobile-menu';
import { isPlainClick } from '../navigation/section-navigation';

const SOURCES: readonly string[] = ['header', 'header-sheet', 'hero', 'contact-section'];

function isSource(value: string | undefined): value is ContactCtaSource {
  return value !== undefined && SOURCES.includes(value);
}

/** Adapter: coordinates `contact-cta` and `service-cta-prefill` models and applies each result once. */
@Injectable({ providedIn: 'root' })
export class ContactCta implements OnDestroy {
  private readonly content = inject(ContentFacade);
  private readonly effects = inject(EffectRunner);
  private readonly layers = inject(LayerController);
  private readonly menu = inject(MobileMenu);
  private readonly state = signal<ContactCtaState>({ kind: 'closed' });
  private readonly serviceState = signal<ServiceCtaPrefillState>({ kind: 'closed' });
  private readonly stopLayerHandlers = [
    this.layers.onBack((overlay) => {
      if (overlay !== 'contact-composer') return;
      if (this.serviceState().kind === 'open') {
        this.dispatchServicePrefill({ type: 'back' });
      } else {
        this.dispatch({ type: 'back' });
      }
    }),
    this.layers.onDismiss((overlay, reason, selectOpen) => {
      if (overlay !== 'contact-composer') return;
      const event =
        reason === 'escape'
          ? ({ type: 'escape', selectOpen } as const)
          : ({ type: 'scrim' } as const);
      if (this.serviceState().kind === 'open') {
        this.dispatchServicePrefill(event);
      } else {
        this.dispatch(event);
      }
    }),
  ];

  /**
   * Delegated plain left clicks on `[data-contact-cta]` inside `host`. Register before
   * `SectionNavigation.listen` so a handled click is already `defaultPrevented` for it.
   * Template `(click)` bindings would make Angular inline an event-replay script that CSP forbids.
   */
  listen(host: HTMLElement): () => void {
    const handler = (event: MouseEvent) => {
      const cta = (event.target as Element | null)?.closest?.<HTMLElement>('[data-contact-cta]');
      if (!cta || !host.contains(cta) || !isPlainClick(event)) return;
      const source = cta.dataset['contactCta'];
      if (source === 'service') {
        const serviceId = cta.dataset['serviceId'];
        if (serviceId !== undefined && this.requestServicePrefill(serviceId)) {
          event.preventDefault();
        }
        return;
      }
      if (isSource(source) && this.request(source)) event.preventDefault();
    };
    host.addEventListener('click', handler);
    return () => host.removeEventListener('click', handler);
  }

  /** Close the composer from its Cerrar or Listo button. */
  close(): boolean {
    if (this.serviceState().kind === 'open') {
      return this.dispatchServicePrefill({ type: 'close-button' });
    }
    return this.dispatch({ type: 'close-button' });
  }

  /** Opens the composer; with the Mobile menu open it closes first, and a failed close opens nothing. */
  request(source: ContactCtaSource): boolean {
    if (this.serviceState().kind === 'open') return false;
    if (!this.closeMobileMenuIfOpen()) return false;
    return this.dispatch({ type: 'open', source });
  }

  /** Opens the composer pre-filled for `serviceId`; closes the Mobile menu first when open. */
  requestServicePrefill(serviceId: string): boolean {
    if (this.state().kind === 'open') return false;
    if (!this.closeMobileMenuIfOpen()) return false;
    return this.dispatchServicePrefill({
      type: 'open-from-service',
      serviceId,
      knownServiceIds: this.knownServiceIds(),
    });
  }

  /** Replaces the current Project detail with a composer pre-filled for its Service. */
  requestProjectPrefill(projectId: string, serviceId: string): boolean {
    return this.dispatchServicePrefill({
      type: 'open-from-project',
      projectId,
      serviceId,
      knownServiceIds: this.knownServiceIds(),
    });
  }

  /** Applies a non-null `contact-cta` result once; false for `null` or a refused layer effect. */
  dispatch(event: ContactCtaEvent): boolean {
    if (event.type === 'open' && this.serviceState().kind === 'open') return false;
    const previous = this.state();
    const result = contactCta.transition(previous, event);
    if (!result) return false;
    this.state.set(result.state);
    for (const effect of result.effects) {
      if (!this.run(effect)) {
        this.state.set(previous);
        return false;
      }
    }
    return true;
  }

  /** Applies a non-null `service-cta-prefill` result once; false for `null` or a refused layer effect. */
  dispatchServicePrefill(event: ServiceCtaPrefillEvent): boolean {
    if (
      (event.type === 'open-from-service' || event.type === 'open-from-project') &&
      this.state().kind === 'open'
    )
      return false;
    if (event.type === 'open-from-project' && this.layers.active() !== 'project-detail')
      return false;
    const previous = this.serviceState();
    const result = serviceCtaPrefill.transition(previous, event);
    if (!result) return false;
    this.serviceState.set(result.state);
    for (const effect of result.effects) {
      if (!this.run(effect)) {
        this.serviceState.set(previous);
        return false;
      }
    }
    return true;
  }

  ngOnDestroy(): void {
    for (const stop of this.stopLayerHandlers) stop();
  }

  private knownServiceIds(): readonly string[] {
    return this.content.services.map((service) => service.id);
  }

  private closeMobileMenuIfOpen(): boolean {
    if (!this.menu.open()) return true;
    this.menu.dispatch({ type: 'close' });
    return this.layers.active() !== 'mobile-menu';
  }

  /** Returns false when the layer refused an `open` or `close`, so state rolls back and later effects skip. */
  private run(effect: Effect): boolean {
    switch (effect.kind) {
      case 'layer':
        return this.effects.layer(effect);
      case 'focus':
        this.effects.focus(effect);
        break;
      default:
        break;
    }
    return true;
  }
}
