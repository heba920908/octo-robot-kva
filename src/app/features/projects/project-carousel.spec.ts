import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { projectCarousel } from '../../behaviors/project-carousel.behavior';
import { ContentFacade } from '../../core/content/content-facade';
import { EffectRunner } from '../../core/effects/effects';
import { provideKvaIcons } from '../../core/icons/icons';
import { ProjectCarousel, type CarouselPhoto } from './project-carousel';

const photos: readonly CarouselPhoto[] = [
  {
    id: 'larousse-01',
    alt: 'Sala de juntas.',
    source: 'Brochure kVA 2025',
    license: 'supplied by kVA',
  },
  {
    id: 'larousse-02',
    alt: 'Área interior.',
    source: 'Brochure kVA 2025',
    license: 'supplied by kVA',
  },
  {
    id: 'red-ambiental-01',
    alt: 'Área de convivencia.',
    source: 'Brochure kVA 2025',
    license: 'supplied by kVA',
  },
];

function render(items = photos) {
  const fixture = TestBed.createComponent(ProjectCarousel);
  fixture.componentRef.setInput('photos', items);
  fixture.componentRef.setInput('title', 'Larousse');
  fixture.detectChanges();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

function control(host: HTMLElement, action: string, index?: number): HTMLButtonElement {
  return host.querySelector<HTMLButtonElement>(
    `button[data-carousel-action="${action}"]${index === undefined ? '' : `[data-carousel-index="${index}"]`}`,
  )!;
}

function active(host: HTMLElement): HTMLElement {
  return host.querySelector<HTMLElement>('.carousel-slide:not([hidden])')!;
}

function touch(host: HTMLElement, type: string, x: number, y = 0): void {
  const event = new Event(type, { bubbles: true });
  Object.defineProperty(event, 'changedTouches', { value: [{ clientX: x, clientY: y }] });
  host.dispatchEvent(event);
}

function pointer(host: HTMLElement, type: string, x: number, y = 0): void {
  const event = new Event(type, { bubbles: true });
  Object.defineProperties(event, {
    clientX: { value: x },
    clientY: { value: y },
    pointerType: { value: 'mouse' },
    button: { value: 0 },
  });
  host.dispatchEvent(event);
}

describe('ProjectCarousel (4.4-AC-01)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectCarousel],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideKvaIcons()],
    }).compileComponents();
  });

  afterEach(() => vi.useRealTimers());

  it('uses facade strings, semantic roles, slide labels and facade image metadata', () => {
    const { host } = render();
    const content = TestBed.inject(ContentFacade);
    const region = host.querySelector('section')!;
    expect(region.getAttribute('role')).toBe('region');
    expect(region.getAttribute('aria-label')).toBe(
      content.format('carouselName', { title: 'Larousse' }),
    );
    expect(region.getAttribute('aria-roledescription')).toBe(content.format('carouselRole'));
    expect(control(host, 'previous').getAttribute('aria-label')).toBe(
      content.format('carouselPrevious'),
    );
    expect(control(host, 'next').getAttribute('aria-label')).toBe(content.format('carouselNext'));
    const slides = [...host.querySelectorAll<HTMLElement>('.carousel-slide')];
    expect(slides).toHaveLength(3);
    for (const [index, slide] of slides.entries()) {
      expect(slide.getAttribute('role')).toBe('group');
      expect(slide.getAttribute('aria-roledescription')).toBe(content.format('carouselSlideRole'));
      expect(slide.getAttribute('aria-label')).toBe(
        content.format('carouselPosition', { i: index + 1, n: 3 }),
      );
      expect(slide.querySelector('img')?.getAttribute('alt')).toBe(photos[index].alt);
      expect(slide.querySelector('img')?.getAttribute('src')).toContain(
        content.images[photos[index].id as keyof typeof content.images].base,
      );
    }
    expect(slides[0].querySelector('img')?.getAttribute('loading')).toBe('eager');
    expect(slides[1].querySelector('img')?.getAttribute('loading')).toBe('lazy');
    expect(host.querySelector('.carousel-live')?.getAttribute('aria-live')).toBe('polite');
    expect(host.querySelector('.carousel-live')?.getAttribute('role')).toBe('status');
    expect(host.querySelector('.carousel-live')?.textContent).toBe('Foto 1 de 3: Sala de juntas.');
  });

  it('navigates, wraps and selects thumbnails while retaining control focus and announcing once', () => {
    vi.useFakeTimers();
    const { fixture, host } = render();
    const effects = TestBed.inject(EffectRunner);
    const announce = vi.spyOn(effects, 'announce');
    const next = control(host, 'next');
    next.focus();
    next.click();
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('larousse-02');
    expect(document.activeElement).toBe(next);
    expect(host.querySelector('.carousel-position')?.textContent?.trim()).toBe('2 de 3');
    expect(control(host, 'select', 1).getAttribute('aria-current')).toBe('true');
    vi.advanceTimersByTime(100);
    fixture.detectChanges();
    expect(host.querySelector('.carousel-live')?.textContent).toBe('Foto 2 de 3: Área interior.');
    expect(announce).toHaveBeenCalledTimes(1);
    const third = control(host, 'select', 2);
    host.querySelector<HTMLElement>('.carousel-thumbnails')!.style.display = 'flex';
    third.focus();
    third.click();
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('red-ambiental-01');
    expect(document.activeElement).toBe(third);
    next.click();
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('larousse-01');
    control(host, 'previous').click();
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('red-ambiental-01');
    vi.advanceTimersByTime(100);
    expect(announce).toHaveBeenCalledTimes(4);
  });

  it('uses arrows only while focus is inside and ignores unsupported selections', () => {
    const { fixture, host } = render();
    const announce = vi.spyOn(TestBed.inject(EffectRunner), 'announce');
    const next = control(host, 'next');
    const key = (target: EventTarget, value: string) => {
      const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event;
    };
    expect(key(host, 'ArrowRight').defaultPrevented).toBe(false);
    next.focus();
    expect(key(next, 'ArrowRight').defaultPrevented).toBe(true);
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('larousse-02');
    expect(key(next, 'ArrowLeft').defaultPrevented).toBe(true);
    fixture.detectChanges();
    control(host, 'select', 0).click();
    expect(announce).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(next);
  });

  it('recognizes at least 40 px touch and pointer swipes, but not vertical or short gestures', () => {
    const { fixture, host } = render();
    const stage = host.querySelector<HTMLElement>('.carousel-stage')!;
    touch(stage, 'touchstart', 100);
    touch(stage, 'touchend', 61);
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('larousse-01');
    touch(stage, 'touchstart', 100);
    touch(stage, 'touchend', 60);
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('larousse-02');
    touch(stage, 'touchstart', 100);
    touch(stage, 'touchend', 140);
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('larousse-01');
    pointer(stage, 'pointerdown', 100);
    pointer(stage, 'pointerup', 50, 60);
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('larousse-01');
    pointer(stage, 'pointerdown', 100);
    pointer(stage, 'pointerup', 50);
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('larousse-02');
  });

  it('renders only the image and fallback for a single or unknown image, without extra controls', () => {
    const { fixture, host } = render([
      { id: 'unknown', alt: 'Sin imagen.', source: 'Brochure', license: 'kVA' },
    ]);
    expect(host.querySelector('button')).toBeNull();
    expect(host.querySelector('.carousel-position')).toBeNull();
    expect(host.querySelector('.carousel-thumbnails')).toBeNull();
    expect(host.querySelector('img')).toBeNull();
    expect(host.querySelector('.carousel-fallback')?.textContent?.trim()).toBe('Sin imagen.');
    expect(host.querySelector('.carousel-fallback')?.hasAttribute('aria-hidden')).toBe(false);
    const stage = host.querySelector<HTMLElement>('.carousel-stage')!;
    touch(stage, 'touchstart', 100);
    touch(stage, 'touchend', 0);
    fixture.detectChanges();
    expect(active(host).dataset['carouselPhoto']).toBe('unknown');
  });

  it('keeps a fixed ink stage and visible alt on loading or failure, then reveals loaded images', () => {
    const { fixture, host } = render();
    const css = readFileSync('src/app/features/projects/project-carousel.scss', 'utf8');
    expect(css).toContain('aspect-ratio: 4 / 3');
    expect(css).toContain('--kva-component-carousel-stage-background-color');
    expect(css).toContain('object-fit: contain');
    expect(css).toContain('$tablet: 768');
    expect(css).toContain('@media (width >= #{$tablet}px)');
    const slide = active(host);
    const image = slide.querySelector('img')!;
    expect(slide.querySelector('.carousel-fallback')?.textContent?.trim()).toBe(photos[0].alt);
    expect(slide.querySelector('.carousel-fallback')?.getAttribute('aria-hidden')).toBe('true');
    image.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(slide.querySelector('.carousel-fallback')).not.toBeNull();
    image.dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(slide.querySelector('.carousel-fallback')).toBeNull();
    expect(slide.querySelector('app-responsive-image')?.classList.contains('ready')).toBe(true);
    image.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(slide.querySelector('.carousel-fallback')).not.toBeNull();
  });

  it('preloads distinct adjacent native links, updates them, and removes only owned links', () => {
    const { fixture, host } = render();
    const links = () => [
      ...document.head.querySelectorAll<HTMLLinkElement>('link[data-project-carousel-preload]'),
    ];
    expect(links()).toHaveLength(2);
    expect(links().map((link) => link.getAttribute('data-project-carousel-preload'))).toEqual([
      'red-ambiental-01',
      'larousse-02',
    ]);
    expect(links().every((link) => link.rel === 'preload' && link.as === 'image')).toBe(true);
    control(host, 'next').click();
    fixture.detectChanges();
    expect(links().map((link) => link.getAttribute('data-project-carousel-preload'))).toEqual([
      'larousse-01',
      'red-ambiental-01',
    ]);
    fixture.destroy();
    expect(links()).toHaveLength(0);
  });

  it('deduplicates adjacent preload for two photos and never preloads for one', () => {
    const { fixture, host } = render(photos.slice(0, 2));
    expect(document.head.querySelectorAll('link[data-project-carousel-preload]')).toHaveLength(1);
    fixture.componentRef.setInput('photos', photos.slice(0, 1));
    fixture.detectChanges();
    expect(host.querySelector('button')).toBeNull();
    expect(document.head.querySelectorAll('link[data-project-carousel-preload]')).toHaveLength(0);
  });

  it('applies model effects once and none when the production transition is null', () => {
    const { host } = render();
    const announce = vi.spyOn(TestBed.inject(EffectRunner), 'announce');
    const model = vi.spyOn(projectCarousel, 'transition');
    control(host, 'select', 0).click();
    expect(model).toHaveBeenCalledTimes(1);
    expect(announce).not.toHaveBeenCalled();
    control(host, 'next').click();
    expect(model).toHaveBeenCalledTimes(2);
    expect(announce).toHaveBeenCalledTimes(1);
  });
});
