import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { appConfig } from '../../app.config';
import { projectFilter } from '../../behaviors/project-filter.behavior';
import { ContentFacade } from '../../core/content/content-facade';
import { EffectRunner } from '../../core/effects/effects';
import { ProjectFilter, type ProjectFilterService } from './project-filter';

const services: readonly ProjectFilterService[] = [
  { id: 'instalaciones', name: 'Instalaciones', projectCount: 7 },
  { id: 'validaciones', name: 'Puesta en marcha y Validaciones', projectCount: 2 },
  { id: 'empty', name: 'Empty', projectCount: 0 },
  { id: 'negative', name: 'Negative', projectCount: -1 },
];

function render(enhanced = true, items = services, active: string | null = null, count = 9) {
  const fixture = TestBed.createComponent(ProjectFilter);
  fixture.componentRef.setInput('services', items);
  fixture.componentRef.setInput('enhanced', enhanced);
  fixture.componentRef.setInput('active', active);
  fixture.componentRef.setInput('count', count);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

function buttons(element: HTMLElement): HTMLButtonElement[] {
  return Array.from(element.querySelectorAll('button'));
}

describe('ProjectFilter (4.2-AC-01)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectFilter],
      providers: [...appConfig.providers, provideHttpClientTesting()],
    }).compileComponents();
  });

  it('renders no filter or live status before enhancement or with fewer than two populated Services', () => {
    const { fixture, element } = render(false);
    expect(element.querySelector('[role="group"]')).toBeNull();
    expect(element.querySelector('[role="status"]')).toBeNull();
    fixture.componentRef.setInput('enhanced', true);
    fixture.componentRef.setInput('services', services.slice(0, 1));
    fixture.detectChanges();
    expect(element.querySelector('[role="group"]')).toBeNull();
    fixture.componentRef.setInput('services', []);
    fixture.detectChanges();
    expect(element.querySelector('[role="group"]')).toBeNull();
  });

  it('renders Todos and only populated chips in order with an accessible group and pressed state', () => {
    const { element } = render();
    const group = element.querySelector('[role="group"]');
    const chips = buttons(element);
    expect(group?.getAttribute('aria-label')).toBe(
      TestBed.inject(ContentFacade).format('projectFilter'),
    );
    expect(chips.map((button) => button.textContent?.trim())).toEqual([
      'Todos',
      'Instalaciones',
      'Puesta en marcha y Validaciones',
    ]);
    expect(chips.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
    ]);
    expect(chips.every((button) => button.type === 'button')).toBe(true);
    expect(chips[0].querySelector('mat-icon svg path')).not.toBeNull();
    expect(chips[1].querySelector('mat-icon')).toBeNull();
    expect(chips[0].querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      '9 proyectos en total',
    );
  });

  it('uses facade counts and updates the polite visible status when selection or count changes', () => {
    const { fixture, element } = render(true, services, 'instalaciones', 7);
    const status = element.querySelector('[role="status"]');
    expect(status?.getAttribute('aria-live')).toBe('polite');
    expect(status?.getAttribute('aria-atomic')).toBe('true');
    expect(status?.hasAttribute('hidden')).toBe(false);
    expect(status?.textContent?.trim()).toBe('7 proyectos: Instalaciones');
    expect(buttons(element).map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    fixture.componentRef.setInput('count', 0);
    fixture.detectChanges();
    expect(status?.textContent?.trim()).toBe('0 proyectos: Instalaciones');
    fixture.componentRef.setInput('active', 'unknown');
    fixture.detectChanges();
    expect(status?.textContent?.trim()).toBe('0 proyectos en total');
  });

  it('emits only changes and applies focus once, without mutating its controlled input', () => {
    const { fixture, element } = render();
    const selected = vi.fn();
    fixture.componentInstance.selected.subscribe(selected);
    const focus = vi.spyOn(TestBed.inject(EffectRunner), 'focus');
    const chips = buttons(element);

    chips[0].click();
    expect(selected).not.toHaveBeenCalled();
    expect(focus).not.toHaveBeenCalled();
    chips[1].click();
    expect(selected).toHaveBeenCalledExactlyOnceWith('instalaciones');
    expect(focus).toHaveBeenCalledExactlyOnceWith({
      kind: 'focus',
      target: chips[1].id,
    });
    expect(document.activeElement).toBe(chips[1]);
    expect(chips[0].getAttribute('aria-pressed')).toBe('true');

    fixture.componentRef.setInput('active', 'instalaciones');
    fixture.detectChanges();
    chips[1].click();
    expect(selected).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(chips[1].getAttribute('aria-pressed')).toBe('true');
    chips[2].click();
    expect(selected).toHaveBeenLastCalledWith('validaciones');
    expect(focus).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(chips[2]);

    fixture.componentRef.setInput('active', 'validaciones');
    fixture.detectChanges();
    chips[0].click();
    expect(selected).toHaveBeenLastCalledWith(null);
    expect(selected).toHaveBeenCalledTimes(3);
    expect(focus).toHaveBeenCalledTimes(3);
    expect(document.activeElement).toBe(chips[0]);
  });

  it('uses the production model and does not apply effects for an unsupported event', () => {
    const { fixture, element } = render();
    const transition = vi.spyOn(projectFilter, 'transition');
    const focus = vi.spyOn(TestBed.inject(EffectRunner), 'focus');
    const selected = vi.fn();
    fixture.componentInstance.selected.subscribe(selected);
    const chips = buttons(element);
    chips[1].click();
    expect(transition).toHaveBeenCalledOnce();
    expect(focus).toHaveBeenCalledOnce();
    expect(selected).toHaveBeenCalledOnce();
    transition.mockReturnValue(null);
    chips[2].click();
    expect(focus).toHaveBeenCalledOnce();
    expect(selected).toHaveBeenCalledOnce();
    transition.mockRestore();
  });

  it('makes no network requests when rendering or pressing any chip', () => {
    const { element } = render();
    const http = TestBed.inject(HttpTestingController);
    for (const chip of buttons(element)) chip.click();
    http.expectNone(() => true);
    http.verify();
  });

  it('uses wrapping and filter/focus design tokens without fixed color values', () => {
    const css = readFileSync('src/app/features/projects/project-filter.scss', 'utf8');
    expect(css).toContain('flex-wrap: wrap');
    expect(css).toContain('--kva-component-filter-chip-min-height');
    expect(css).toContain('--kva-component-filter-chip-active-background-color');
    expect(css).toContain('--kva-component-filter-chip-active-text-color');
    expect(css).toContain('--kva-component-focus-ring-on-light-stroke-color');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
