import { ApplicationInitStatus, type WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { images } from '../../core/content/images.content';
import { projects, type ProjectContent } from '../../core/content/projects.content';
import { uiStrings } from '../../core/content/ui-strings.content';
import { Projects } from './projects';

function render(docs: readonly ProjectContent[] = projects) {
  const fixture = TestBed.createComponent(Projects);
  fixture.componentRef.setInput('projects', docs);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

async function enhance(fixture: ReturnType<typeof render>['fixture']) {
  await TestBed.inject(ApplicationInitStatus).donePromise;
  await fixture.whenStable();
  fixture.detectChanges();
}

function staticOnly(fixture: ReturnType<typeof render>['fixture']) {
  (fixture.componentInstance as unknown as { enhanced: WritableSignal<boolean> }).enhanced.set(
    false,
  );
  fixture.detectChanges();
}

describe('Projects grid (4.1)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Projects] }).compileComponents();
  });

  it('prerenders all titles and static cards, with a decorative lazy 4:3 first photo (4.1-AC-02/05)', () => {
    const { fixture, element } = render();
    staticOnly(fixture);
    const section = element.querySelector('#proyectos') as HTMLElement;
    const cards = Array.from(section.querySelectorAll('article'));
    expect(section.getAttribute('aria-labelledby')).toBe('proyectos-title');
    expect(section.querySelector('h2')?.textContent?.trim()).toBe(uiStrings.projectsTitle.text);
    expect(section.querySelector('.projects-band img')?.getAttribute('src')).toContain(
      images['wiring-technician'].base,
    );
    expect(section.querySelector('.projects-logo')?.getAttribute('src')).toContain(
      'kva-logo-white',
    );
    expect(section.querySelector('.projects-logo')?.getAttribute('alt')).toBe('');
    expect(section.querySelector('.kva-corner-rule')?.getAttribute('aria-hidden')).toBe('true');
    expect(cards).toHaveLength(9);
    for (const [index, card] of cards.entries()) {
      const project = projects[index];
      expect(card.id).toBe(`project-card-${project.id}`);
      expect(card.querySelector('h3')?.textContent?.trim()).toBe(project.title);
      expect(card.querySelector('h3')?.classList.contains('kva-project-title')).toBe(true);
      expect(card.querySelector('.project-service')?.textContent?.trim()).toBe(
        project.serviceId === 'instalaciones' ? 'Instalaciones' : 'Puesta en marcha y Validaciones',
      );
      const img = card.querySelector('.project-image img') as HTMLImageElement;
      expect(img.getAttribute('alt')).toBe('');
      expect(img.getAttribute('loading')).toBe('lazy');
      expect(img.getAttribute('width')).toBe(
        String(images[project.photos[0].id as keyof typeof images].width),
      );
      expect(img.getAttribute('height')).toBe(
        String(images[project.photos[0].id as keyof typeof images].height),
      );
      expect(card.querySelector('button')).toBeNull();
      expect(card.querySelector('.project-summary')).toBeNull();
    }
  });

  it('renders optional summary and a visible placeholder, without empty labels (4.1-AC-03)', () => {
    const { fixture, element } = render([
      { ...projects[0], placeholder: true, summary: 'Trabajo de ejemplo.' },
    ]);
    staticOnly(fixture);
    const card = element.querySelector('article') as HTMLElement;
    expect(card.querySelector('.project-badge')?.textContent?.trim()).toBe(
      uiStrings.placeholder.text,
    );
    expect(card.querySelector('.project-summary')?.textContent?.trim()).toBe('Trabajo de ejemplo.');
    expect(card.querySelector('button')).toBeNull();
  });

  it('hides the section when there are no publishable Projects (4.1-AC-04)', () => {
    expect(render([]).element.querySelector('#proyectos')).toBeNull();
    const { element } = render([{ ...projects[0], photos: [] }]);
    expect(element.querySelector('#proyectos')).toBeNull();
  });

  it('retains 4:3 boxes and titles when images load or fail, and filters only when explicitly supplied', () => {
    const css = readFileSync('src/app/features/projects/projects.scss', 'utf8');
    expect(css).toMatch(/\.project-image\s*{[^}]*aspect-ratio:\s*4 \/ 3/);
    expect(css).toContain('--kva-color-paper-2');
    const { fixture, element } = render();
    const first = element.querySelector('article') as HTMLElement;
    const img = first.querySelector('img') as HTMLImageElement;
    img.dispatchEvent(new Event('error'));
    expect(first.querySelector('h3')?.textContent?.trim()).toBe(projects[0].title);
    fixture.componentRef.setInput('visibleProjectIds', [projects[2].id]);
    fixture.detectChanges();
    expect(element.querySelectorAll('article')).toHaveLength(1);
    expect(element.querySelector('h3')?.textContent?.trim()).toBe(projects[2].title);
    fixture.componentRef.setInput('visibleProjectIds', []);
    fixture.detectChanges();
    expect(element.querySelector('#proyectos')).not.toBeNull();
    expect(element.querySelectorAll('article')).toHaveLength(0);
  });

  it('adds enhanced-only accessible title buttons and emits a stable focus target (integration seam)', async () => {
    const { fixture, element } = render([
      { ...projects[0], placeholder: true, summary: 'Resumen' },
    ]);
    const opened: unknown[] = [];
    fixture.componentInstance.projectOpen.subscribe((value) => opened.push(value));
    await enhance(fixture);
    const button = element.querySelector<HTMLButtonElement>('button')!;
    expect(button.id).toBe('project-card-red-ambiental');
    expect(button.dataset['projectId']).toBe('red-ambiental');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-describedby')).toBe(
      'project-service-red-ambiental project-summary-red-ambiental',
    );
    expect(button.textContent).toContain(uiStrings.placeholder.text);
    button.click();
    expect(opened).toEqual([
      { projectId: 'red-ambiental', invokerId: 'project-card-red-ambiental' },
    ]);
  });
});
