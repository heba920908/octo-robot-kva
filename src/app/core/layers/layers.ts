import { Overlay } from '@angular/cdk/overlay';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal, type OnDestroy } from '@angular/core';
import { MatDialog, type MatDialogRef } from '@angular/material/dialog';
import {
  MODAL_LAYERS,
  OVERLAY_COMPONENTS,
  isModalLayer,
  type ModalLayerId,
} from './overlay-components';

const FRAGMENT_PATTERN = /^#[A-Za-z][\w-]*$/;
const LAYER_STATE_KEY = 'kvaLayer';
const INERT_SELECTOR = 'main, footer';
const OVERLAY_CONTAINER_SELECTOR = '.cdk-overlay-container';
const SELECT_OPEN_KEYS = new Set([' ', 'Enter', 'F4']);

/** Longest wait for a traversal to report back before the next history operation proceeds. */
export const BACK_FALLBACK_MS = 500;

/** Overlays that `core/layers` can open; mirrors the `OverlayId` effect payload. */
export type LayerId = 'mobile-menu' | ModalLayerId;

/** How a modal was dismissed by the Visitor outside its own controls. */
export type DismissReason = 'escape' | 'scrim';

type Operation = (done: () => void) => void;

/** Sole owner of history mutation and the only `popstate` listener (AD-5). */
@Injectable({ providedIn: 'root' })
export class LayerController implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly window = isPlatformBrowser(inject(PLATFORM_ID))
    ? this.document.defaultView
    : null;
  private readonly queue: Operation[] = [];
  private busy = false;
  private pendingBack: (() => void) | null = null;
  private inertElements: Element[] = [];
  private readonly dialog = inject(MatDialog);
  private readonly overlay = inject(Overlay);
  private readonly components = inject(OVERLAY_COMPONENTS, { optional: true }) ?? {};
  private readonly backHandlers = new Set<(overlay: LayerId) => void>();
  private readonly dismissHandlers = new Set<
    (overlay: LayerId, reason: DismissReason, selectOpen: boolean) => void
  >();
  private dialogRef: MatDialogRef<unknown> | null = null;
  private stopModalListeners: (() => void) | null = null;
  private selectOpen = false;
  private readonly listener = () => this.onPopState();
  private readonly fragmentState = signal(this.window?.location.hash ?? '');
  private readonly activeState = signal<LayerId | null>(null);

  /** Current URL fragment, including the leading `#` (empty when none). */
  readonly fragment = this.fragmentState.asReadonly();

  /** The open overlay, `null` when none; only one overlay is active at a time. */
  readonly active = this.activeState.asReadonly();

  constructor() {
    this.window?.addEventListener('popstate', this.listener);
  }

  /** Replace the fragment without adding a history entry; returns false for an invalid fragment. */
  replaceFragment(fragment: string): boolean {
    const view = this.window;
    if (!view || !FRAGMENT_PATTERN.test(fragment)) return false;
    this.enqueue((done) => {
      const { pathname, search } = view.location;
      view.history.replaceState(view.history.state, '', `${pathname}${search}${fragment}`);
      this.fragmentState.set(fragment);
      done();
    });
    return true;
  }

  /** Open an overlay: inert page, scroll lock and one history entry. False if one is already open. */
  open(overlay: LayerId): boolean {
    const view = this.window;
    if (!view || this.activeState() !== null) return false;
    const modal = isModalLayer(overlay);
    const component =
      modal && Object.hasOwn(this.components, overlay) ? this.components[overlay] : null;
    if (modal && (!component || !MODAL_LAYERS[overlay])) return false;
    this.activeState.set(overlay);
    this.lockPage(overlay);
    if (modal && component) this.openDialog(overlay, component);
    this.enqueue((done) => {
      view.history.pushState({ [LAYER_STATE_KEY]: overlay }, '');
      done();
    });
    return true;
  }

  /**
   * Close an overlay. Inert and scroll lock are released at once so focus can move; the history
   * entry is then consumed by a guarded `history.back()` that later operations wait for.
   */
  close(overlay: LayerId): boolean {
    const view = this.window;
    if (!view || this.activeState() !== overlay) return false;
    this.releasePage();
    this.closeDialog();
    this.enqueue((done) => {
      if (!this.ownsCurrentEntry(overlay)) {
        done();
        return;
      }
      const finish = () => {
        clearTimeout(timer);
        if (this.pendingBack === finish) this.pendingBack = null;
        done();
      };
      const timer = setTimeout(finish, BACK_FALLBACK_MS);
      this.pendingBack = finish;
      view.history.back();
    });
    return true;
  }

  /** Register a handler for browser Back on an open overlay; returns the unsubscribe function. */
  onBack(handler: (overlay: LayerId) => void): () => void {
    this.backHandlers.add(handler);
    return () => this.backHandlers.delete(handler);
  }

  /**
   * Register a handler for dismissals of an open modal by Esc or its scrim; returns the
   * unsubscribe function. `selectOpen` is true when a native `<select>` popup was open for Esc.
   */
  onDismiss(
    handler: (overlay: LayerId, reason: DismissReason, selectOpen: boolean) => void,
  ): () => void {
    this.dismissHandlers.add(handler);
    return () => this.dismissHandlers.delete(handler);
  }

  ngOnDestroy(): void {
    this.window?.removeEventListener('popstate', this.listener);
    this.releasePage();
    this.closeDialog();
    this.backHandlers.clear();
    this.dismissHandlers.clear();
  }

  private onPopState(): void {
    const view = this.window;
    this.fragmentState.set(view?.location.hash ?? '');
    const pending = this.pendingBack;
    if (pending) {
      pending();
      return;
    }
    const overlay = this.activeState();
    if (overlay === null) return;
    this.releasePage();
    this.closeDialog();
    for (const handler of [...this.backHandlers]) handler(overlay);
  }

  private openDialog(
    overlay: ModalLayerId,
    component: NonNullable<(typeof this.components)[ModalLayerId]>,
  ): void {
    const definition = MODAL_LAYERS[overlay];
    if (!definition) return;
    const ref = this.dialog.open(component, {
      role: 'dialog',
      ariaModal: true,
      ariaLabelledBy: definition.labelledBy,
      ariaDescribedBy: definition.describedBy,
      panelClass: definition.panelClass,
      backdropClass: definition.backdropClass,
      hasBackdrop: true,
      closeOnNavigation: false,
      disableClose: true,
      restoreFocus: false,
      autoFocus: definition.autoFocus,
      scrollStrategy: this.overlay.scrollStrategies.noop(),
      maxWidth: '100vw',
      height: '100%',
      position: { top: '0', right: '0' },
      enterAnimationDuration: 0,
      exitAnimationDuration: 0,
    });
    this.dialogRef = ref;
    const stopBackdrop = ref.backdropClick().subscribe(() => this.dismiss(overlay, 'scrim'));
    const stopKeys = this.trackModalKeys(overlay);
    this.stopModalListeners = () => {
      stopBackdrop.unsubscribe();
      stopKeys();
    };
    ref.afterClosed().subscribe(() => {
      if (this.dialogRef !== ref) return;
      // Closed from outside the controller (for example its component was destroyed).
      this.dialogRef = null;
      this.stopModalListeners?.();
      this.stopModalListeners = null;
      if (this.activeState() !== overlay) return;
      this.close(overlay);
      for (const handler of [...this.backHandlers]) handler(overlay);
    });
  }

  private closeDialog(): void {
    const ref = this.dialogRef;
    this.dialogRef = null;
    this.stopModalListeners?.();
    this.stopModalListeners = null;
    this.selectOpen = false;
    ref?.close();
  }

  private dismiss(overlay: LayerId, reason: DismissReason, selectOpen = false): void {
    if (this.activeState() !== overlay) return;
    for (const handler of [...this.dismissHandlers]) handler(overlay, reason, selectOpen);
  }

  // Esc and the open state of native `<select>` popups, which the page cannot read directly.
  private trackModalKeys(overlay: LayerId): () => void {
    const doc = this.document;
    const isSelect = (event: Event) => (event.target as Element | null)?.tagName === 'SELECT';
    const onMouseDown = (event: MouseEvent) => {
      if (isSelect(event) && event.button === 0) this.selectOpen = !this.selectOpen;
      else if (this.selectOpen) this.selectOpen = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        const selectOpen = this.selectOpen;
        this.selectOpen = false;
        this.dismiss(overlay, 'escape', selectOpen);
      } else if (isSelect(event)) {
        const opens =
          SELECT_OPEN_KEYS.has(event.key) ||
          (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp'));
        this.selectOpen = opens ? !this.selectOpen : false;
      }
    };
    // Browsers may hand Esc to the native popup: only the keyup reaches the page.
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Escape') this.selectOpen = false;
    };
    const clearSelect = (event: Event) => {
      if (isSelect(event)) this.selectOpen = false;
    };
    doc.addEventListener('mousedown', onMouseDown, true);
    doc.addEventListener('keydown', onKeyDown, true);
    doc.addEventListener('keyup', onKeyUp, true);
    doc.addEventListener('change', clearSelect, true);
    doc.addEventListener('focusout', clearSelect, true);
    return () => {
      doc.removeEventListener('mousedown', onMouseDown, true);
      doc.removeEventListener('keydown', onKeyDown, true);
      doc.removeEventListener('keyup', onKeyUp, true);
      doc.removeEventListener('change', clearSelect, true);
      doc.removeEventListener('focusout', clearSelect, true);
    };
  }

  private ownsCurrentEntry(overlay: LayerId): boolean {
    const state: unknown = this.window?.history.state;
    return (
      typeof state === 'object' &&
      state !== null &&
      (state as Record<string, unknown>)[LAYER_STATE_KEY] === overlay
    );
  }

  private lockPage(overlay: LayerId): void {
    // A modal puts everything but the CDK overlay container out of reach; the menu only the page body.
    const targets = isModalLayer(overlay)
      ? Array.from(this.document.body.children).filter(
          (element) => !element.matches(OVERLAY_CONTAINER_SELECTOR),
        )
      : Array.from(this.document.querySelectorAll(INERT_SELECTOR));
    this.inertElements = targets.filter((element) => !element.hasAttribute('inert'));
    for (const element of this.inertElements) element.setAttribute('inert', '');
    this.document.documentElement.setAttribute('data-kva-layer', overlay);
  }

  private releasePage(): void {
    for (const element of this.inertElements) element.removeAttribute('inert');
    this.inertElements = [];
    this.document.documentElement.removeAttribute('data-kva-layer');
    this.activeState.set(null);
  }

  // History operations run one at a time, in request order, even when re-entered; an operation
  // may finish later (a traversal), and the next one waits for it.
  private enqueue(operation: Operation): void {
    this.queue.push(operation);
    this.pump();
  }

  private pump(): void {
    if (this.busy) return;
    const next = this.queue.shift();
    if (!next) return;
    this.busy = true;
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      this.busy = false;
      this.pump();
    };
    try {
      next(done);
    } catch (error) {
      done();
      throw error;
    }
  }
}
