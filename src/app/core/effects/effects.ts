import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, InjectionToken, PLATFORM_ID, inject, type OnDestroy } from '@angular/core';
import { LayerController, type LayerId } from '../layers/layers';
import type { OverlayInput } from '../layers/overlay-components';

/** Closed effect union; only the effect runner executes these. */

export type OverlayId = LayerId;

/** Move keyboard focus to the element whose id is `target`; `preventScroll` leaves motion to a scroll effect. */
export interface FocusEffect {
  readonly kind: 'focus';
  readonly target: string;
  readonly preventScroll?: boolean;
}

/** Open, replace or close an overlay through the layer controller. */
export type LayerEffect =
  | {
      readonly kind: 'layer';
      readonly action: 'open' | 'replace';
      readonly overlay: OverlayId;
      readonly input?: OverlayInput;
    }
  | {
      readonly kind: 'layer';
      readonly action: 'close';
      readonly overlay: OverlayId;
    };

/** Update the fragment through the layer controller or hand off to a `mailto:` URI without pushing history. */
export type NavigateEffect =
  | {
      readonly kind: 'navigate';
      readonly fragment: string;
      readonly replace: boolean;
    }
  | {
      readonly kind: 'navigate';
      readonly href: string;
    };

/** Hook used by `EffectRunner.navigate` for `mailto:` hand-offs; override in tests. */
export const MAILTO_NAVIGATOR = new InjectionToken<(href: string) => void>('MAILTO_NAVIGATOR', {
  providedIn: 'root',
  factory: () => {
    const doc = inject(DOCUMENT);
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    return (href: string) => {
      if (!browser) return;
      const view = doc.defaultView;
      if (view) view.location.href = href;
    };
  },
});

export function isMailtoHref(href: string): boolean {
  return (
    typeof href === 'string' &&
    !/[\s\x00-\x1f\x7f]/.test(href) &&
    /^mailto:[^/?#\s@]+@[^/?#\s@]+/.test(href)
  );
}

/** Write plain text to the clipboard. */
export interface CopyEffect {
  readonly kind: 'copy';
  readonly text: string;
}

/** Announce `message` politely in the persistent live region. */
export interface AnnounceEffect {
  readonly kind: 'announce';
  readonly message: string;
}

/** Scroll the element whose id is `target` into view; `instant` disables smooth motion. */
export interface ScrollEffect {
  readonly kind: 'scroll';
  readonly target: string;
  readonly instant: boolean;
}

export type Effect =
  FocusEffect | LayerEffect | NavigateEffect | CopyEffect | AnnounceEffect | ScrollEffect;

export const ANNOUNCEMENT_DELAY_MS = 100;
export const COPY_STATUS_HOLD_MS = 2500;

export interface AnnounceOptions {
  readonly holdMs?: number;
  readonly onHoldComplete?: () => void;
}

@Injectable({ providedIn: 'root' })
export class EffectRunner implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly layers = inject(LayerController);
  private readonly mailtoNavigate = inject(MAILTO_NAVIGATOR);
  private readonly cancelers = new Set<() => void>();

  /** Focus the target; false when absent. */
  focus(effect: FocusEffect): boolean {
    const element = this.document.getElementById(effect.target);
    if (!element) return false;
    element.focus({ preventScroll: effect.preventScroll === true });
    return true;
  }

  /** Scroll the target to the top, honouring scroll-padding; false when absent. */
  scroll(effect: ScrollEffect): boolean {
    const element = this.document.getElementById(effect.target);
    if (!element || typeof element.scrollIntoView !== 'function') return false;
    element.scrollIntoView({ behavior: effect.instant ? 'auto' : 'smooth', block: 'start' });
    return true;
  }

  /** Replace a fragment through `core/layers` or hand off a `mailto:` URI; never pushes history. */
  navigate(effect: NavigateEffect): boolean {
    if ('href' in effect) {
      if (!isMailtoHref(effect.href)) return false;
      this.mailtoNavigate(effect.href);
      return true;
    }
    return effect.replace && this.layers.replaceFragment(effect.fragment);
  }

  /** Open, replace or close an overlay through the layer controller; false when it had no effect. */
  layer(effect: LayerEffect): boolean {
    if (effect.action === 'replace') {
      return effect.input !== undefined
        ? this.layers.replace(effect.overlay, effect.input)
        : this.layers.replace(effect.overlay);
    }
    if (effect.action === 'open') {
      return effect.input !== undefined
        ? this.layers.open(effect.overlay, effect.input)
        : this.layers.open(effect.overlay);
    }
    return this.layers.close(effect.overlay);
  }

  async copy(effect: CopyEffect): Promise<boolean> {
    const clipboard = this.document.defaultView?.navigator?.clipboard;
    if (!clipboard || typeof clipboard.writeText !== 'function') {
      return false;
    }
    try {
      await clipboard.writeText(effect.text);
      return true;
    } catch {
      return false;
    }
  }

  selectElementText(element: HTMLElement | null): boolean {
    if (!element) return false;
    try {
      const selection = this.document.getSelection();
      if (!selection) return false;
      const range = this.document.createRange();
      range.selectNodeContents(element);
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    } catch {
      return false;
    }
  }

  announce(
    effect: AnnounceEffect,
    setLiveText: (message: string) => void,
    options?: AnnounceOptions,
  ): () => void {
    let delayId: ReturnType<typeof setTimeout> | null = null;
    let holdId: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    const cancel = () => {
      if (!active) return;
      active = false;
      if (delayId !== null) {
        clearTimeout(delayId);
        delayId = null;
      }
      if (holdId !== null) {
        clearTimeout(holdId);
        holdId = null;
      }
      this.cancelers.delete(cancel);
    };

    this.cancelers.add(cancel);
    setLiveText('');
    delayId = setTimeout(() => {
      delayId = null;
      if (!active) return;
      setLiveText(effect.message);
      if (options?.holdMs && options.holdMs > 0) {
        holdId = setTimeout(() => {
          holdId = null;
          if (!active) return;
          active = false;
          this.cancelers.delete(cancel);
          options.onHoldComplete?.();
        }, options.holdMs);
      } else {
        active = false;
        this.cancelers.delete(cancel);
      }
    }, ANNOUNCEMENT_DELAY_MS);

    return cancel;
  }

  clearAnnounceTimers(): void {
    for (const cancel of [...this.cancelers]) cancel();
  }

  ngOnDestroy(): void {
    this.clearAnnounceTimers();
  }
}
