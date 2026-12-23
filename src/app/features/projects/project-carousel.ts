import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import {
  createProjectCarouselState,
  projectCarousel,
  type ProjectCarouselEvent,
} from '../../behaviors/project-carousel.behavior';
import { ContentFacade } from '../../core/content/content-facade';
import type { ResponsiveImageMetadata } from '../../core/content/images.content';
import { EffectRunner } from '../../core/effects/effects';
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';

export interface CarouselPhoto {
  readonly id: string;
  readonly alt: string;
  readonly source: string;
  readonly license: string;
}

interface CarouselItem {
  readonly photo: CarouselPhoto;
  readonly image?: ResponsiveImageMetadata;
  readonly position: string;
  readonly goTo: string;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

@Component({
  selector: 'app-project-carousel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ResponsiveImage, MatIcon],
  templateUrl: './project-carousel.html',
  styleUrl: './project-carousel.scss',
})
export class ProjectCarousel {
  readonly photos = input<readonly CarouselPhoto[]>([]);
  readonly title = input('');

  private readonly content = inject(ContentFacade);
  private readonly effects = inject(EffectRunner);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly state = linkedSignal(() => createProjectCarouselState(this.photos().length));
  private readonly enhanced = signal(false);
  private readonly loaded = signal<ReadonlySet<string>>(new Set());
  protected readonly liveMessage = linkedSignal(() => {
    const photos = this.photos();
    return photos.length
      ? this.content.format('carouselAnnouncement', { i: 1, n: photos.length, alt: photos[0].alt })
      : '';
  });

  protected readonly name = computed(() =>
    this.content.format('carouselName', { title: this.title() }),
  );
  protected readonly role = this.content.format('carouselRole');
  protected readonly slideRole = this.content.format('carouselSlideRole');
  protected readonly previous = this.content.format('carouselPrevious');
  protected readonly next = this.content.format('carouselNext');
  protected readonly multiple = computed(() => this.photos().length > 1);
  protected readonly index = computed(() => this.state().index);
  protected readonly position = computed(() => this.positionAt(this.index()));
  protected readonly items = computed<readonly CarouselItem[]>(() =>
    this.photos().map((photo, index) => ({
      photo,
      image: this.imageFor(photo),
      position: this.positionAt(index),
      goTo: this.content.format('carouselGoTo', { i: index + 1 }),
    })),
  );

  private readonly preloads: HTMLLinkElement[] = [];
  private preloadKey = '';
  private cancelAnnouncement: (() => void) | undefined;
  private pointer: Point | null = null;
  private touch: Point | null = null;

  constructor() {
    let cleanup: (() => void) | undefined;
    afterNextRender(() => {
      const region = this.host.querySelector<HTMLElement>('[data-carousel-region]');
      if (!region) return;
      const listeners: Array<[string, EventListener, boolean?]> = [
        ['click', (event) => this.onClick(event)],
        ['keydown', (event) => this.onKey(event)],
        ['touchstart', (event) => this.onTouchStart(event), true],
        ['touchend', (event) => this.onTouchEnd(event), true],
        ['touchcancel', () => (this.touch = null), true],
        ['pointerdown', (event) => this.onPointerStart(event), true],
        ['pointerup', (event) => this.onPointerEnd(event), true],
        ['pointercancel', () => (this.pointer = null), true],
        ['load', (event) => this.onImage(event, true), true],
        ['error', (event) => this.onImage(event, false), true],
      ];
      for (const [type, listener, capture] of listeners)
        region.addEventListener(type, listener, capture);
      cleanup = () => {
        for (const [type, listener, capture] of listeners)
          region.removeEventListener(type, listener, capture);
      };
      this.enhanced.set(true);
    });
    effect(() => {
      const index = this.index();
      const photos = this.photos();
      if (this.enhanced()) this.preloadAdjacent(index, photos);
    });
    this.destroyRef.onDestroy(() => {
      cleanup?.();
      this.cancelAnnouncement?.();
      this.clearPreloads();
    });
  }

  protected isReady(id: string): boolean {
    return this.loaded().has(id);
  }

  protected fallbackVisible(item: CarouselItem): boolean {
    return !item.image || !this.isReady(item.photo.id);
  }

  protected fallbackAccessible(item: CarouselItem): boolean | null {
    return item.image ? true : null;
  }

  protected imageSizes = '(min-width: 1024px) 630px, 100vw';

  private imageFor(photo: CarouselPhoto): ResponsiveImageMetadata | undefined {
    const image = Object.hasOwn(this.content.images, photo.id)
      ? (this.content.images as Readonly<Record<string, ResponsiveImageMetadata>>)[photo.id]
      : undefined;
    return image ? { ...image, alt: photo.alt } : undefined;
  }

  private positionAt(index: number): string {
    return this.content.format('carouselPosition', { i: index + 1, n: this.photos().length });
  }

  private onClick(event: Event): void {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('button[data-carousel-action]');
    if (!button || button.disabled) return;
    const action = button.dataset['carouselAction'];
    if (action === 'previous' || action === 'next') this.dispatch({ type: action });
    if (action === 'select') {
      const index = Number(button.dataset['carouselIndex']);
      if (button.dataset['carouselIndex'] !== undefined) this.dispatch({ type: 'select', index });
    }
  }

  private onKey(event: Event): void {
    const key = event as KeyboardEvent;
    if (!this.document.activeElement || !this.host.contains(this.document.activeElement)) return;
    if (key.key !== 'ArrowLeft' && key.key !== 'ArrowRight') return;
    if (key.altKey || key.ctrlKey || key.metaKey || key.shiftKey) return;
    if (this.dispatch({ type: key.key === 'ArrowLeft' ? 'previous' : 'next' })) {
      key.preventDefault();
    }
  }

  private onTouchStart(event: Event): void {
    const touch = this.touchPoint(event as TouchEvent);
    if (touch) this.touch = { x: touch.clientX, y: touch.clientY };
  }

  private onTouchEnd(event: Event): void {
    const touch = this.touchPoint(event as TouchEvent);
    if (!touch || !this.touch) return;
    this.swipe(this.touch, { x: touch.clientX, y: touch.clientY });
    this.touch = null;
  }

  private touchPoint(event: TouchEvent): Touch | undefined {
    return event.changedTouches?.[0] ?? event.touches?.[0];
  }

  private onPointerStart(event: Event): void {
    const pointer = event as PointerEvent;
    if (
      pointer.pointerType === 'touch' ||
      (pointer.pointerType === 'mouse' && pointer.button !== 0)
    )
      return;
    this.pointer = { x: pointer.clientX, y: pointer.clientY };
  }

  private onPointerEnd(event: Event): void {
    const pointer = event as PointerEvent;
    if (pointer.pointerType === 'touch' || !this.pointer) return;
    this.swipe(this.pointer, { x: pointer.clientX, y: pointer.clientY });
    this.pointer = null;
  }

  private swipe(start: Point, end: Point): void {
    if (
      !Number.isFinite(start.x) ||
      !Number.isFinite(start.y) ||
      !Number.isFinite(end.x) ||
      !Number.isFinite(end.y)
    )
      return;
    this.dispatch({ type: 'swipe', deltaX: end.x - start.x, deltaY: end.y - start.y });
  }

  private dispatch(event: ProjectCarouselEvent): boolean {
    const messages = this.photos().map((photo, index) =>
      this.content.format('carouselAnnouncement', {
        i: index + 1,
        n: this.photos().length,
        alt: photo.alt,
      }),
    );
    const result = projectCarousel.transition(this.state(), { ...event, messages });
    if (!result) return false;
    this.state.set(result.state);
    for (const effect of result.effects) {
      if (effect.kind === 'announce') {
        this.cancelAnnouncement?.();
        this.cancelAnnouncement = this.effects.announce(effect, (message) =>
          this.liveMessage.set(message),
        );
      }
    }
    return true;
  }

  private onImage(event: Event, loaded: boolean): void {
    const target = event.target;
    if (!(target instanceof HTMLImageElement)) return;
    const slide = target.closest<HTMLElement>('[data-carousel-photo]');
    const id = slide?.dataset['carouselPhoto'];
    if (!id) return;
    if (loaded && (target.currentSrc || target.getAttribute('src'))) {
      this.loaded.update((ids) => new Set([...ids, id]));
    } else if (!loaded) {
      this.loaded.update((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  }

  private clearPreloads(): void {
    for (const link of this.preloads.splice(0)) link.remove();
    this.preloadKey = '';
  }

  private preloadAdjacent(index: number, photos: readonly CarouselPhoto[]): void {
    if (photos.length < 2) {
      this.clearPreloads();
      return;
    }
    const adjacent = [
      ...new Set([(index - 1 + photos.length) % photos.length, (index + 1) % photos.length]),
    ];
    const items = adjacent
      .map((position) => photos[position])
      .filter((photo) => this.imageFor(photo));
    const key = items.map((photo) => photo.id).join('|');
    if (key === this.preloadKey) return;
    this.clearPreloads();
    this.preloadKey = key;
    for (const photo of items) {
      const image = this.imageFor(photo);
      if (!image) continue;
      const width = image.widths.find((candidate) => candidate >= 960) ?? image.widths.at(-1);
      if (width === undefined) continue;
      const link = this.document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = `${image.base}-${width}.jpg`;
      link.setAttribute('data-project-carousel-preload', photo.id);
      this.document.head.appendChild(link);
      this.preloads.push(link);
    }
  }
}
