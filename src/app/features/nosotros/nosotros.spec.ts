import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { ContentFacade } from '../../core/content/content-facade';
import { nosotros, type NosotrosContent } from '../../core/content/nosotros.content';
import { Nosotros } from './nosotros';
import { nosotros as localNosotros } from './nosotros-data';

async function render(data?: NosotrosContent | null) {
  await TestBed.configureTestingModule({ imports: [Nosotros] }).compileComponents();
  const fixture = TestBed.createComponent(Nosotros);
  if (data !== undefined) fixture.componentRef.setInput('content', data);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

describe('Nosotros section (5.1)', () => {
  it('prerenders semantic headings and all launch content (5.1-AC-02)', async () => {
    const { element } = await render();
    const section = element.querySelector('section#nosotros')!;
    const title = section.querySelector('h2')!;
    expect(section.getAttribute('aria-labelledby')).toBe(title.id);
    expect(title.id).toBe('nosotros-title');
    expect(title.tabIndex).toBe(-1);
    expect(title.textContent?.trim()).toBe(TestBed.inject(ContentFacade).format('navAbout'));
    expect(
      Array.from(section.querySelectorAll('h3'), (heading) => heading.textContent?.trim()),
    ).toEqual([
      nosotros.philosophyHeading,
      nosotros.missionHeading,
      nosotros.visionHeading,
      nosotros.valuesHeading,
    ]);
    expect(section.querySelector('.nosotros-essence')?.textContent?.trim()).toBe(
      nosotros.essenceHeading,
    );
    for (const text of [nosotros.philosophy, nosotros.mission, nosotros.vision]) {
      expect(section.textContent).toContain(text);
    }
    const terms = Array.from(section.querySelectorAll('dl dt'), (term) => term.textContent?.trim());
    const definitions = Array.from(section.querySelectorAll('dl dd'), (definition) =>
      definition.textContent?.trim(),
    );
    expect(terms).toEqual(nosotros.values.map(({ name }) => name));
    expect(definitions).toEqual(nosotros.values.map(({ description }) => description));
    expect(section.querySelector('button')).toBeNull();
  });

  it('uses the photo with a dark overlay and decorative bracket frames (5.1-AC-02)', async () => {
    const { element } = await render();
    const photo = element.querySelector('.nosotros-photo')!;
    const image = photo.querySelector('img')!;
    expect(image.getAttribute('src')).toContain('electrical-panel-technician');
    expect(image.getAttribute('loading')).toBe('lazy');
    expect(image.getAttribute('decoding')).toBe('async');
    expect(image.getAttribute('alt')).toBe('');
    expect(photo.querySelector('.nosotros-overlay')?.getAttribute('aria-hidden')).toBe('true');
    expect(photo.querySelector('.nosotros-title-frame')?.getAttribute('aria-hidden')).toBe('true');
    expect(element.querySelector('.nosotros-panel-frame')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    expect(element.querySelectorAll('.nosotros-subhead-rule')).toHaveLength(2);
    expect(
      element.querySelector('.nosotros-subhead-rule--mission')?.getAttribute('aria-hidden'),
    ).toBe('true');
    expect(
      element.querySelector('.nosotros-subhead-rule--vision')?.getAttribute('aria-hidden'),
    ).toBe('true');
    expect(photo.querySelector('h2')).not.toBeNull();
  });

  it('renders fixtures and reflects additions/removals without component changes (5.1-AC-03)', async () => {
    const data = {
      ...nosotros,
      philosophy: 'Una filosofía de prueba.',
      values: [{ name: 'Responsabilidad', description: 'Cuidamos lo acordado.' }],
    };
    const { fixture, element } = await render(data);
    expect(element.textContent).toContain(data.philosophy);
    expect(element.querySelectorAll('dl dt')).toHaveLength(1);
    expect(element.querySelector('dl dt')?.textContent?.trim()).toBe('Responsabilidad');
    fixture.componentRef.setInput('content', {
      ...data,
      values: [...data.values, nosotros.values[0]],
    });
    fixture.detectChanges();
    expect(element.querySelectorAll('dl dt')).toHaveLength(2);
    fixture.componentRef.setInput('content', null);
    fixture.detectChanges();
    expect(element.querySelector('section')).toBeNull();
  });

  it('omits both section and placeholder for explicit absence (5.1-AC-04)', async () => {
    const { element } = await render(null);
    expect(element.querySelector('section')).toBeNull();
    expect(element.textContent?.trim()).toBe('');
  });

  it('validates supplied and default content before publication', async () => {
    expect(localNosotros).toBe(nosotros);
    await TestBed.configureTestingModule({ imports: [Nosotros] }).compileComponents();
    const fixture = TestBed.createComponent(Nosotros);
    fixture.componentRef.setInput('content', { ...nosotros, philosophy: 'Somos KVA.' });
    expect(() => fixture.detectChanges()).toThrow(/nosotros.*philosophy/i);
    fixture.componentRef.setInput('content', {
      ...nosotros,
      values: [nosotros.values[0], { ...nosotros.values[0], name: 'excelencia' }],
    });
    expect(() => fixture.detectChanges()).toThrow(/nosotros.*values\.1\.name/i);
  });

  it('uses token-driven split, mobile band, two-column values and non-clipping layouts', () => {
    const css = readFileSync('src/app/features/nosotros/nosotros.scss', 'utf8');
    expect(css).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)/);
    expect(css).toMatch(/grid-template-columns:\s*minmax\(0, 5fr\) minmax\(0, 7fr\)/);
    expect(css).toMatch(/@media \(min-width: 768p\\78\)/);
    expect(css).toMatch(/@media \(min-width: 1024p\\78\)/);
    expect(css).toMatch(/grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
    expect(css).toContain('--kva-spacing-photo-band');
    expect(css).toContain('--kva-color-overlay');
    expect(css).toContain('--kva-color-paper');
    expect(css).toContain('--kva-spacing-frame-offset');
    expect(css).toContain('--kva-spacing-bracket-arm');
    expect(css).toMatch(/\.nosotros-panel-frame\s*{[^}]*display:\s*none/);
    expect(css).toMatch(
      /@media \(min-width: 1024p\\78\)\s*{[\s\S]*\.nosotros-panel-frame\s*{[^}]*display:\s*block/,
    );
    expect(css).toMatch(/\.nosotros-subhead-rule--mission::after\s*{[^}]*bottom:\s*0/);
    expect(css).toMatch(/\.nosotros-subhead-rule--vision::after\s*{[^}]*top:\s*100%/);
    expect(css).not.toMatch(/overflow:\s*hidden/);
  });
});
