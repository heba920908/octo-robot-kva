import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { trustItems, type TrustItem } from '../../core/content/trust.content';
import { Trust } from './trust';

function render(items?: readonly TrustItem[]) {
  const fixture = TestBed.createComponent(Trust);
  if (items !== undefined) fixture.componentRef.setInput('items', items);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

function fixtureItem(id: string, confirmed = true, evidence?: string): TrustItem {
  return { id, claim: `Dato ${id}`, kind: 'general', confirmed, ...(evidence && { evidence }) };
}

describe('Trust rows (5.2-AC-02/04)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Trust] }).compileComponents();
  });

  it('renders only the two launch rows in content order without a shell or section title', () => {
    const { element } = render();
    const rows = Array.from(element.querySelectorAll<HTMLElement>('.trust-item'));
    expect(rows.map((row) => row.dataset['trustId'])).toEqual([
      '3-anos',
      'cobertura-en-todo-mexico',
    ]);
    expect(rows.map((row) => row.querySelector('.trust-stat')?.textContent?.trim())).toEqual([
      '3+',
      'México',
    ]);
    expect(rows.map((row) => row.querySelector('.trust-caption')?.textContent?.trim())).toEqual([
      'años',
      'Cobertura en todo',
    ]);
    expect(
      rows.map((row) =>
        row.querySelector('.trust-claim')?.textContent?.trim().replace(/\s+/g, ' '),
      ),
    ).toEqual(['3+ años', 'Cobertura en todo México']);
    expect(element.querySelector('.trust-evidence')).toBeNull();
    expect(element.querySelector('ul')?.getAttribute('role')).toBe('list');
    expect(element.querySelector('section, h1, h2, #confianza')).toBeNull();
    expect(element.textContent).not.toContain(trustItems[2].claim);
  });

  it('filters fixture data, preserves input order and renders evidence beside its own row', () => {
    const { element } = render([
      fixtureItem('segundo', true, 'Referencia editorial'),
      fixtureItem('oculto', false),
      fixtureItem('primero'),
    ]);
    const rows = Array.from(element.querySelectorAll<HTMLElement>('.trust-item'));
    expect(rows.map((row) => row.dataset['trustId'])).toEqual(['segundo', 'primero']);
    expect(rows.map((row) => row.querySelector('.trust-stat')?.textContent?.trim())).toEqual([
      'Dato segundo',
      'Dato primero',
    ]);
    expect(rows[0].querySelector('.trust-evidence')?.textContent?.trim()).toBe(
      'Referencia editorial',
    );
    expect(rows[1].querySelector('.trust-evidence')).toBeNull();
    expect(element.textContent).not.toContain('Dato oculto');
  });

  it('keeps the exact claim visible when optional display parts do not compose that claim', () => {
    const { element } = render([
      { ...fixtureItem('fixture'), stat: 'Dato', caption: 'fixture' },
      { ...fixtureItem('otro'), stat: 'No sustituye', caption: 'Detalle' },
    ]);
    const rows = Array.from(element.querySelectorAll<HTMLElement>('.trust-item'));
    expect(rows[0].querySelector('.trust-stat')?.textContent?.trim()).toBe('Dato');
    expect(rows[0].querySelector('.trust-caption')?.textContent?.trim()).toBe('fixture');
    expect(rows[1].querySelector('.trust-stat')?.textContent?.trim()).toBe('Dato otro');
    expect(rows[1].querySelector('.trust-caption')?.textContent?.trim()).toBe('Detalle');
    const duplicate = render([{ ...fixtureItem('fixture'), caption: 'fixture' }]).element;
    expect(duplicate.querySelector('.trust-caption')).toBeNull();
  });

  it('emits no rows or wrapper for explicit empty or unconfirmed input and can react to new input', () => {
    const { fixture, element } = render([]);
    expect(element.querySelector('.trust-items')).toBeNull();
    expect(element.querySelector('.trust-item')).toBeNull();
    expect(element.textContent?.trim()).toBe('');
    fixture.componentRef.setInput('items', [fixtureItem('oculto', false)]);
    fixture.detectChanges();
    expect(element.querySelector('.trust-items')).toBeNull();
    fixture.componentRef.setInput('items', [fixtureItem('nuevo')]);
    fixture.detectChanges();
    expect(element.querySelector('.trust-item')?.textContent).toContain('Dato nuevo');
  });

  it('uses token-based responsive layout with rows stacking below 768px', () => {
    const css = readFileSync('src/app/features/trust/trust.scss', 'utf8');
    expect(css).toMatch(/\.trust-items\s*\{[^}]*flex-wrap:\s*wrap/s);
    expect(css).toContain('max(0%, calc((2 - var(--kva-services-columns)) * 100%))');
    const shell = readFileSync('src/styles.scss', 'utf8');
    expect(shell).toContain('--kva-services-columns: 1');
    expect(shell).toMatch(/@media \(width >= 768px\)\s*\{[^}]*--kva-services-columns: 2/s);
    expect(css).toContain('--kva-spacing-gutter');
    expect(css).toContain('--kva-color-muted');
    expect(css).toContain('--kva-color-ink');
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|(?:gap|padding|margin):\s*\d+px/i);
  });
});
