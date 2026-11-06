import { Injectable, inject, signal, type OnDestroy } from '@angular/core';
import {
  contactCta,
  type ContactCtaEvent,
  type ContactCtaSource,
  type ContactCtaState,
} from '../../behaviors/contact-cta.behavior';
import { EffectRunner, type Effect } from '../effects/effects';
import { LayerController } from '../layers/layers';
import { MobileMenu } from '../navigation/mobile-menu';
import { isPlainClick } from '../navigation/section-navigation';

const SOURCES: readonly string[] = ['header', 'header-sheet', 'hero', 'contact-section'];

function isSource(value: string | undefined): value is ContactCtaSource {
  return value !== undefined && SOURCES.includes(value);
}

/** Adapter: feeds events to the `contact-cta` model and applies each result once. */
@Injectable({ providedIn: 'root' })
export class ContactCta implements OnDestroy {
  private readonly effects = inject(EffectRunner);
  private readonly layers = inject(LayerController);
  private readonly menu = inject(MobileMenu);
  private readonly state = signal<ContactCtaState>({ kind: 'closed' });
  private readonly stopLayerHandlers = [
    this.layers.onBack((overlay) => {
      if (overlay === 'contact-composer') this.dispatch({ type: 'back' });
    }),
    this.layers.onDismiss((overlay, reason, selectOpen) => {
      if (overlay !== 'contact-composer') return;
      this.dispatch(reason === 'escape' ? { type: 'escape', selectOpen } : { type: 'scrim' });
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
      if (isSource(source) && this.request(source)) event.preventDefault();
    };
    host.addEventListener('click', handler);
    return () => host.removeEventListener('click', handler);
  }

  /** Close the composer from its Cerrar button. */
  close(): boolean {
    return this.dispatch({ type: 'close-button' });
  }

  /** Opens the composer; with the Mobile menu open it closes first, and a failed close opens nothing. */
  request(source: ContactCtaSource): boolean {
    if (this.menu.open()) {
      this.menu.dispatch({ type: 'close' });
      if (this.layers.active() === 'mobile-menu') return false;
    }
    return this.dispatch({ type: 'open', source });
  }

  /** Applies a non-null result exactly once; false for `null` (nothing applied) or a refused open. */
  dispatch(event: ContactCtaEvent): boolean {
    const result = contactCta.transition(this.state(), event);
    if (!result) return false;
    this.state.set(result.state);
    let applied = true;
    for (const effect of result.effects) applied = this.run(effect) && applied;
    return applied;
  }

  ngOnDestroy(): void {
    for (const stop of this.stopLayerHandlers) stop();
  }

  /** Returns false when the layer refused an `open`, so the caller keeps the native behavior. */
  private run(effect: Effect): boolean {
    switch (effect.kind) {
      case 'layer':
        // The layer can refuse (no overlay registered, another one open): then nothing is open.
        if (!this.effects.layer(effect) && effect.action === 'open') {
          this.state.set({ kind: 'closed' });
          return false;
        }
        break;
      case 'focus':
        this.effects.focus(effect);
        break;
      default:
        break;
    }
    return true;
  }
}
