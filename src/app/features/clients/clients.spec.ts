import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { clients, type ClientGroup } from '../../core/content/clients.content';
import { uiStrings } from '../../core/content/ui-strings.content';
import { Clients } from './clients';

function render(groups?: readonly ClientGroup[]) {
  const fixture = TestBed.createComponent(Clients);
  if (groups !== undefined) fixture.componentRef.setInput('groups', groups);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

describe('Clients (5.3)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Clients] }).compileComponents();
  });

  it('does not serve a heading, names, scopes or items by default or with an explicit empty input', () => {
    for (const groups of [undefined, []]) {
      const { element } = render(groups);
      expect(element.querySelector('h3')).toBeNull();
      expect(element.querySelector('.clients')).toBeNull();
      expect(element.innerHTML).not.toContain('Oficinas');
      expect(element.innerHTML).not.toContain('Red Ambiental');
      expect(element.innerHTML).not.toContain('Remodelación');
    }
  });

  it('serves only permitted groups in order with semantic headings and unchanged item order', () => {
    const groups = [
      { ...clients[1], permission: true, order: 9 },
      { ...clients[0], permission: false },
      { ...clients[2], permission: true, order: 2 },
      { ...clients[3], permission: true },
    ];
    const { element } = render(groups);
    expect(element.querySelector('h3')?.textContent?.trim()).toBe(uiStrings.clientsHeading.text);
    expect(element.querySelector('h3')?.classList.contains('kva-type-h2')).toBe(true);
    expect(element.querySelector('h4')?.classList.contains('kva-type-h3')).toBe(true);
    expect(element.querySelector('ul')?.getAttribute('role')).toBe('list');
    expect(element.querySelector('[id="confianza"]')).toBeNull();
    expect(element.querySelector('.clients')?.getAttribute('aria-labelledby')).toBe(
      'clientes-title',
    );
    expect(Array.from(element.querySelectorAll('h4'), (item) => item.textContent?.trim())).toEqual([
      clients[2].name,
      clients[3].name,
      clients[1].name,
    ]);
    expect(element.innerHTML).not.toContain(clients[0].name);
    expect(element.innerHTML).not.toContain(clients[0].items[0]);
    expect(
      Array.from(element.querySelectorAll('.clients-scope'), (item) => item.textContent?.trim()),
    ).not.toContain(clients[0].scope);
    expect(
      element.querySelector('.clients-group:nth-child(2) .clients-scope')?.textContent?.trim(),
    ).toBe(clients[3].scope);
    expect(element.querySelector('.clients-group:nth-child(1) .clients-scope')).toBeNull();
    expect(
      Array.from(element.querySelectorAll('.clients-group:nth-child(3) li'), (item) =>
        item.textContent?.trim(),
      ),
    ).toEqual(clients[1].items);
  });

  it('updates when optional data changes and never falls back for an empty explicit input', () => {
    const { fixture, element } = render([{ ...clients[0], permission: true }]);
    expect(element.textContent).toContain(clients[0].name);
    fixture.componentRef.setInput('groups', []);
    fixture.detectChanges();
    expect(element.querySelector('.clients')).toBeNull();
  });

  it('uses token-driven responsive columns and preserves wrap at narrow widths', () => {
    const css = readFileSync('src/app/features/clients/clients.scss', 'utf8');
    expect(css).toContain('1024p\\78');
    expect(css).toContain('768p\\78');
    expect(css).toContain('--kva-spacing-gutter');
    expect(css).toContain('overflow-wrap: anywhere');
    expect(css).toMatch(
      /@media \(min-width: 768p\\78\) \{\s*\.clients-items \{\s*grid-template-columns: repeat\(2,/,
    );
    expect(css).toMatch(
      /@media \(min-width: 1024p\\78\) \{\s*\.clients-grid \{\s*grid-template-columns: repeat\(2,/,
    );
    expect(css).toMatch(/\.clients-group:nth-child\(even\) \{\s*text-align: right;/);
  });
});
