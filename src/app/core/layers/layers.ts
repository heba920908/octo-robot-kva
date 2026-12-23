import { Overlay } from '@angular/cdk/overlay';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  Injectable,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  inject,
  signal,
  type OnDestroy,
} from '@angular/core';
import { MatDialog, type MatDialogRef } from '@angular/material/dialog';
import {
  MODAL_LAYERS,
  OVERLAY_COMPONENTS,
  OVERLAY_INPUT,
  isModalLayer,
  type ModalLayerId,
  type OverlayInput,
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

/** One open overlay; the stack holds the Contact composer beneath at most one Privacy notice. */
interface Frame {
  readonly overlay: LayerId;
  dialogRef: MatDialogRef<unknown> | null;
  inertElements: Element[];
  stopModalListeners: (() => void) | null;
  selectOpen: boolean;
}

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
  private pendingBackTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly frames: Frame[] = [];
  private readonly dialog = inject(MatDialog);
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);
  private readonly components = inject(OVERLAY_COMPONENTS, { optional: true }) ?? {};
  private readonly backHandlers = new Set<(overlay: LayerId) => void>();
  private readonly dismissHandlers = new Set<
    (overlay: LayerId, reason: DismissReason, selectOpen: boolean) => void
  >();
  private readonly listener = () => this.onPopState();
  private readonly fragmentState = signal(this.window?.location.hash ?? '');
  private readonly activeState = signal<LayerId | null>(null);

  /** Current URL fragment, including the leading `#` (empty when none). */
  readonly fragment = this.fragmentState.asReadonly();

  /** The topmost open overlay, `null` when none. */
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

  /**
   * Open an overlay: inert page, scroll lock and one history entry. False if one is already open,
   * except the Privacy notice, which may stack above the Contact composer.
   */
  open(overlay: LayerId, input?: OverlayInput): boolean {
    const view = this.window;
    if (!view || !this.canOpen(overlay)) return false;
    const component = this.component(overlay);
    if (isModalLayer(overlay) && !component) return false;
    this.openFrame(overlay, input, component);
    this.enqueue((done) => {
      view.history.pushState({ [LAYER_STATE_KEY]: overlay }, '');
      done();
    });
    return true;
  }

  /**
   * Replace the current Project detail with the composer in its existing history entry.
   * The old dialog is closed without traversal; Privacy may subsequently stack above the composer.
   */
  replace(overlay: LayerId, input?: OverlayInput): boolean {
    const view = this.window;
    const previous = this.frames.at(-1);
    if (
      !view ||
      overlay !== 'contact-composer' ||
      this.frames.length !== 1 ||
      previous?.overlay !== 'project-detail' ||
      !this.ownsCurrentEntry(previous.overlay)
    )
      return false;
    const component = this.component(overlay);
    if (!component) return false;
    this.releaseFrame(previous);
    this.closeDialog(previous);
    const frame = this.openFrame(overlay, input, component);
    this.focusComposer(frame);
    afterNextRender(() => this.focusComposer(frame), { injector: this.injector });
    this.enqueue((done) => {
      const state: unknown = view.history.state;
      const retained =
        typeof state === 'object' && state !== null ? (state as Record<string, unknown>) : {};
      view.history.replaceState({ ...retained, [LAYER_STATE_KEY]: overlay }, '');
      done();
    });
    return true;
  }

  private focusComposer(frame: Frame): void {
    if (this.frames.at(-1) !== frame || !frame.dialogRef) return;
    const emails = this.document.querySelectorAll<HTMLElement>('#composer-email');
    // The old dialog can briefly coexist while its close animation finishes.
    emails.item(emails.length - 1)?.focus({ preventScroll: true });
  }

  private component(overlay: LayerId) {
    const modal = isModalLayer(overlay);
    return modal && MODAL_LAYERS[overlay] && Object.hasOwn(this.components, overlay)
      ? (this.components[overlay] ?? null)
      : null;
  }

  private openFrame(
    overlay: LayerId,
    input: OverlayInput | undefined,
    component: NonNullable<(typeof this.components)[ModalLayerId]> | null,
  ): Frame {
    const below = this.frames.at(-1);
    if (below) below.selectOpen = false;
    const frame: Frame = {
      overlay,
      dialogRef: null,
      inertElements: [],
      stopModalListeners: null,
      selectOpen: false,
    };
    this.frames.push(frame);
    this.activeState.set(overlay);
    this.lockPage(frame);
    if (isModalLayer(overlay) && component) this.openDialog(frame, overlay, component, input);
    return frame;
  }

  /**
   * Close the topmost overlay. Inert and scroll lock are released at once so focus can move; the
   * history entry is then consumed by a guarded `history.back()` that later operations wait for.
   */
  close(overlay: LayerId): boolean {
    const view = this.window;
    const frame = this.frames.at(-1);
    if (!view || !frame || frame.overlay !== overlay) return false;
    this.releaseFrame(frame);
    this.closeDialog(frame);
    this.enqueue((done) => {
      if (!this.ownsCurrentEntry(overlay)) {
        done();
        return;
      }
      const finish = () => {
        clearTimeout(timer);
        if (this.pendingBackTimer === timer) this.pendingBackTimer = null;
        if (this.pendingBack === finish) this.pendingBack = null;
        done();
      };
      const timer = setTimeout(finish, BACK_FALLBACK_MS);
      this.pendingBackTimer = timer;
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
    if (this.pendingBackTimer !== null) {
      clearTimeout(this.pendingBackTimer);
      this.pendingBackTimer = null;
    }
    this.pendingBack = null;
    this.queue.length = 0;
    this.busy = false;
    for (let frame = this.frames.at(-1); frame; frame = this.frames.at(-1)) {
      this.releaseFrame(frame);
      this.closeDialog(frame);
    }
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
    const frame = this.frames.at(-1);
    if (!frame) return;
    this.releaseFrame(frame);
    this.closeDialog(frame);
    for (const handler of [...this.backHandlers]) handler(frame.overlay);
  }

  private canOpen(overlay: LayerId): boolean {
    if (this.frames.length === 0) return true;
    return (
      this.frames.length === 1 &&
      this.frames[0].overlay === 'contact-composer' &&
      overlay === 'privacy-notice'
    );
  }

  private openDialog(
    frame: Frame,
    overlay: ModalLayerId,
    component: NonNullable<(typeof this.components)[ModalLayerId]>,
    input?: OverlayInput,
  ): void {
    const definition = MODAL_LAYERS[overlay];
    if (!definition) return;
    const sizing = definition as typeof definition & {
      readonly width?: string;
      readonly maxHeight?: string;
    };
    const injector =
      input !== undefined
        ? Injector.create({
            providers: [{ provide: OVERLAY_INPUT, useValue: input }],
            parent: this.injector,
          })
        : undefined;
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
      height: definition.height,
      ...(sizing.width !== undefined ? { width: sizing.width } : {}),
      ...(sizing.maxHeight !== undefined ? { maxHeight: sizing.maxHeight } : {}),
      position: definition.position,
      enterAnimationDuration: 0,
      exitAnimationDuration: 0,
      ...(injector ? { injector } : {}),
    });
    frame.dialogRef = ref;
    const stopBackdrop = ref.backdropClick().subscribe(() => this.dismiss(frame, 'scrim'));
    const stopKeys = this.trackModalKeys(frame);
    frame.stopModalListeners = () => {
      stopBackdrop.unsubscribe();
      stopKeys();
    };
    ref.afterClosed().subscribe(() => {
      if (frame.dialogRef !== ref) return;
      // Closed from outside the controller (for example its component was destroyed).
      frame.dialogRef = null;
      frame.stopModalListeners?.();
      frame.stopModalListeners = null;
      const index = this.frames.indexOf(frame);
      if (index === -1) return;
      if (index !== this.frames.length - 1) {
        // A lower dialog went away under the notice: the page stays inert until the notice closes.
        this.frames[index + 1].inertElements.push(...frame.inertElements);
        frame.inertElements = [];
        this.releaseFrame(frame);
        return;
      }
      this.close(frame.overlay);
      for (const handler of [...this.backHandlers]) handler(frame.overlay);
    });
  }

  private closeDialog(frame: Frame): void {
    const ref = frame.dialogRef;
    frame.dialogRef = null;
    frame.stopModalListeners?.();
    frame.stopModalListeners = null;
    frame.selectOpen = false;
    ref?.close();
  }

  private dismiss(frame: Frame, reason: DismissReason, selectOpen = false): void {
    if (this.frames.at(-1) !== frame) return;
    for (const handler of [...this.dismissHandlers]) handler(frame.overlay, reason, selectOpen);
  }

  // Esc and the open state of native `<select>` popups, which the page cannot read directly.
  // Only the topmost frame reacts, so a lower dialog never sees keys meant for the one above.
  private trackModalKeys(frame: Frame): () => void {
    const doc = this.document;
    const isTop = () => this.frames.at(-1) === frame;
    const isSelect = (event: Event) => (event.target as Element | null)?.tagName === 'SELECT';
    const onMouseDown = (event: MouseEvent) => {
      if (!isTop()) return;
      // A scrim press must not blur the dialog: the CDK would otherwise pull focus back into it
      // after the dismissal already returned focus to the invoker.
      if (
        event.button === 0 &&
        (event.target as Element | null)?.classList?.contains('cdk-overlay-backdrop')
      ) {
        event.preventDefault();
      }
      if (isSelect(event) && event.button === 0) frame.selectOpen = !frame.selectOpen;
      else if (frame.selectOpen) frame.selectOpen = false;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isTop()) return;
      if (event.key === 'Escape') {
        if (
          event.isComposing ||
          event.repeat ||
          event.defaultPrevented ||
          event.ctrlKey ||
          event.altKey ||
          event.metaKey ||
          event.shiftKey
        ) {
          return;
        }
        const selectOpen = frame.selectOpen;
        frame.selectOpen = false;
        this.dismiss(frame, 'escape', selectOpen);
      } else if (isSelect(event)) {
        if (event.key === 'Tab') {
          frame.selectOpen = false;
        } else if (
          SELECT_OPEN_KEYS.has(event.key) ||
          (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp'))
        ) {
          frame.selectOpen = !frame.selectOpen;
        }
      }
    };
    // Browsers may hand Esc to the native popup: only the keyup reaches the page.
    const onKeyUp = (event: KeyboardEvent) => {
      if (isTop() && event.key === 'Escape') frame.selectOpen = false;
    };
    const clearSelect = (event: Event) => {
      if (isTop() && isSelect(event)) frame.selectOpen = false;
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

  private lockPage(frame: Frame): void {
    const overlay = frame.overlay;
    // A modal puts everything but the CDK overlay container out of reach; the menu only the page body.
    // A modal above another one puts the dialogs already in the container out of reach instead.
    let targets: Element[];
    if (this.frames.length > 1) {
      targets = Array.from(this.document.querySelector(OVERLAY_CONTAINER_SELECTOR)?.children ?? []);
    } else if (isModalLayer(overlay)) {
      targets = Array.from(this.document.body.children).filter(
        (element) => !element.matches(OVERLAY_CONTAINER_SELECTOR),
      );
    } else {
      targets = Array.from(this.document.querySelectorAll(INERT_SELECTOR));
    }
    frame.inertElements = targets.filter((element) => !element.hasAttribute('inert'));
    for (const element of frame.inertElements) element.setAttribute('inert', '');
    this.document.documentElement.setAttribute('data-kva-layer', overlay);
  }

  private releaseFrame(frame: Frame): void {
    for (const element of frame.inertElements) element.removeAttribute('inert');
    frame.inertElements = [];
    const index = this.frames.indexOf(frame);
    if (index !== -1) this.frames.splice(index, 1);
    const top = this.frames.at(-1);
    if (top) this.document.documentElement.setAttribute('data-kva-layer', top.overlay);
    else this.document.documentElement.removeAttribute('data-kva-layer');
    this.activeState.set(top?.overlay ?? null);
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
