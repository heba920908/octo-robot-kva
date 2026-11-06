import { Injectable, inject, signal, type OnDestroy } from '@angular/core';
import {
  privacyNotice,
  type PrivacyNoticeEvent,
  type PrivacyNoticeSource,
  type PrivacyNoticeState,
} from '../../behaviors/privacy-notice.behavior';
import { EffectRunner, type Effect } from '../effects/effects';
import { LayerController } from '../layers/layers';
import { isPlainClick } from '../navigation/section-navigation';

const SOURCES: readonly string[] = ['footer', 'composer'];

function isSource(value: string | undefined): value is PrivacyNoticeSource {
  return value !== undefined && SOURCES.includes(value);
}

/** Adapter: feeds events to the `privacy-notice` model and applies each result once. */
@Injectable({ providedIn: 'root' })
export class PrivacyNoticeCta implements OnDestroy {
  private readonly effects = inject(EffectRunner);
  private readonly layers = inject(LayerController);
  private readonly state = signal<PrivacyNoticeState>({ kind: 'closed' });
  private readonly stopLayerHandlers = [
    this.layers.onBack((overlay) => {
      if (overlay === 'privacy-notice') this.dispatch({ type: 'back' });
    }),
    this.layers.onDismiss((overlay, reason) => {
      if (overlay === 'privacy-notice') this.dispatch({ type: reason });
    }),
  ];

  /**
   * Delegated plain left clicks on `[data-privacy-cta]` inside `host`. Template `(click)` bindings
   * would make Angular inline an event-replay script that CSP forbids.
   */
  listen(host: HTMLElement): () => void {
    const handler = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const cta = (event.target as Element | null)?.closest?.<HTMLElement>('[data-privacy-cta]');
      if (!cta || !host.contains(cta) || !isPlainClick(event)) return;
      const source = cta.dataset['privacyCta'];
      if (isSource(source) && this.dispatch({ type: 'open', source })) event.preventDefault();
    };
    host.addEventListener('click', handler);
    return () => host.removeEventListener('click', handler);
  }

  /** Close the notice from its Cerrar button. */
  close(): boolean {
    return this.dispatch({ type: 'close-button' });
  }

  /** Applies a non-null result exactly once; false for `null` (nothing applied) or a refused open. */
  dispatch(event: PrivacyNoticeEvent): boolean {
    const result = privacyNotice.transition(this.state(), event);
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
