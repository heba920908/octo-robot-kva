import { Injectable, inject, signal, type OnDestroy } from '@angular/core';
import {
  projectCardInvokerId,
  projectDetail,
  type ProjectDetailEvent,
  type ProjectDetailState,
} from '../../behaviors/project-detail.behavior';
import { EffectRunner, type Effect } from '../../core/effects/effects';
import { LayerController } from '../../core/layers/layers';
import { isPlainClick } from '../../core/navigation/section-navigation';

export interface ProjectQuoteRequest {
  readonly projectId: string;
  readonly serviceId: string;
}

export type ProjectQuoteCallback = (request: ProjectQuoteRequest) => boolean;

/** Coordinates detail activation/dismissal; Story 4.5 supplies the quote handoff. */
@Injectable({ providedIn: 'root' })
export class ProjectDetailController implements OnDestroy {
  private readonly effects = inject(EffectRunner);
  private readonly layers = inject(LayerController);
  private readonly state = signal<ProjectDetailState>({ kind: 'closed' });
  private quoteCallback: ProjectQuoteCallback | null = null;
  private readonly stopLayerHandlers = [
    this.layers.onBack((overlay) => {
      if (overlay === 'project-detail') this.dispatch({ type: 'back' });
    }),
    this.layers.onDismiss((overlay, reason) => {
      if (overlay === 'project-detail') this.dispatch({ type: reason });
    }),
  ];

  readonly current = this.state.asReadonly();

  /** Delegated plain left clicks; keyboard-generated button clicks also reach this listener. */
  listen(host: HTMLElement): () => void {
    const handler = (event: MouseEvent) => {
      if (!isPlainClick(event)) return;
      const button = (event.target as Element | null)?.closest?.<HTMLButtonElement>(
        'button[data-project-id]',
      );
      if (!button || !host.contains(button) || button.disabled) return;
      const projectId = button.dataset['projectId'];
      if (projectId && this.open(projectId, button.id)) event.preventDefault();
    };
    host.addEventListener('click', handler);
    return () => host.removeEventListener('click', handler);
  }

  open(projectId: string, invokerId = projectCardInvokerId(projectId)): boolean {
    return this.dispatch({ type: 'open', projectId, invokerId });
  }

  close(): boolean {
    return this.dispatch({ type: 'close-button' });
  }

  /** Clear detail ownership after another controller has replaced its layer. */
  release(): void {
    this.state.set({ kind: 'closed' });
  }

  /** Register a quote integration; the returned cleanup only unregisters its own callback. */
  setQuoteCallback(callback: ProjectQuoteCallback | null): () => void {
    this.quoteCallback = callback;
    return () => {
      if (this.quoteCallback === callback) this.quoteCallback = null;
    };
  }

  quote(serviceId: string): boolean {
    const current = this.state();
    return current.kind === 'open' && serviceId.trim().length > 0
      ? this.openQuote({ projectId: current.projectId, serviceId })
      : false;
  }

  /** Typed handoff seam; Story 4.5 supplies the integration without changing this controller. */
  openQuote(request: ProjectQuoteRequest): boolean {
    const current = this.state();
    return current.kind === 'open' &&
      current.projectId === request.projectId &&
      request.serviceId.trim().length > 0
      ? (this.quoteCallback?.(request) ?? false)
      : false;
  }

  dispatch(event: ProjectDetailEvent): boolean {
    const previous = this.state();
    const result = projectDetail.transition(previous, event);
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

  ngOnDestroy(): void {
    for (const stop of this.stopLayerHandlers) stop();
    this.quoteCallback = null;
  }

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
