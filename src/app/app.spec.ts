import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { App } from './app';
import { clientGroups } from './core/content/clients.content';
import { ContentFacade } from './core/content/content-facade';
import { hero } from './core/content/hero.content';
import { siteContent } from './core/content/site.content';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('renders the Hero headline as the only h1, inside #inicio', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const headings = root.querySelectorAll('h1');

    expect(headings).toHaveLength(1);
    expect(headings[0].textContent?.trim()).toBe(hero.headline);
    expect(headings[0].closest('section#inicio')).not.toBeNull();
    expect(root.querySelector('main > p')).toBeNull();
  });

  it('renders the brand name', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(siteContent.brandName);
  });

  it('places the skip link first, then the sticky header, before main#main (1.8-AC-01, AC-05)', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const main = root.querySelector('main') as HTMLElement;
    const focusable = root.querySelector('a[href], button, [tabindex="0"]') as HTMLElement;

    expect(root.firstElementChild?.tagName).toBe('APP-SKIP-LINK');
    expect(focusable.getAttribute('href')).toBe('#main');
    expect(root.children[1].tagName).toBe('APP-HEADER');
    expect(root.querySelector('app-header a[href="#inicio"]')).not.toBeNull();
    expect(root.querySelector('app-header a[href="#contacto"]')).not.toBeNull();
    expect(root.querySelector('app-header a[href="#servicios"]')).not.toBeNull();
    expect(main.id).toBe('main');
    expect(main.getAttribute('tabindex')).toBe('-1');
    expect(root.querySelector('.site-header')).toBeNull();
  });

  it('sets the document title and description from site content', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect(TestBed.inject(Title).getTitle()).toBe(siteContent.pageTitle);
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toBe(
      siteContent.description,
    );
  });

  it('reads rendered copy and metadata through the injected facade', async () => {
    const site = {
      ...siteContent,
      pageTitle: 'Título de prueba',
      description: 'Descripción de prueba',
    };
    const heroContent = { ...hero, headline: 'Encabezado de prueba' };
    TestBed.overrideProvider(ContentFacade, {
      useFactory: () => Object.assign(new ContentFacade(), { site, hero: heroContent }),
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('h1')?.textContent?.trim()).toBe(
      heroContent.headline,
    );
    expect(TestBed.inject(Title).getTitle()).toBe(site.pageTitle);
    expect(TestBed.inject(Meta).getTag('name="description"')?.content).toBe(site.description);
  });

  it('places the Hero first, the contact section before the privacy notice in main and the footer after main (1.5-AC-03, AC-04, 1.6-AC-02, 1.7)', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const main = root.querySelector('main') as HTMLElement;
    const contact = main.querySelector('app-contact') as HTMLElement;
    const privacy = main.querySelector('app-privacy') as HTMLElement;

    expect(main.firstElementChild?.tagName).toBe('APP-HERO');
    expect(main.querySelector('app-hero section#inicio')).not.toBeNull();
    expect(root.querySelector('a[href="#servicios"]')).not.toBeNull();
    expect(main.children[1].tagName).toBe('APP-SERVICES');
    expect(main.querySelector('app-services section#servicios')).not.toBeNull();
    expect(main.querySelectorAll('app-services article')).toHaveLength(4);
    expect(main.children[2].tagName).toBe('APP-PROJECTS');
    expect(main.querySelector('app-projects section#proyectos')).not.toBeNull();
    expect(main.children[3].tagName).toBe('APP-NOSOTROS');
    expect(main.querySelector('app-nosotros section#nosotros')).not.toBeNull();
    expect(main.children[4].id).toBe('confianza');
    expect(main.querySelector('section#confianza h2')?.textContent?.trim()).toBe('Confianza');
    expect(main.children[5].tagName).toBe('APP-CONTACT');
    expect(contact).not.toBeNull();
    expect(contact.querySelector('section#contacto')).not.toBeNull();
    expect(contact.nextElementSibling).toBe(privacy);
    expect(main.lastElementChild?.tagName).toBe('APP-PRIVACY');
    expect(main.querySelector('section#aviso')).not.toBeNull();
    expect(main.nextElementSibling?.tagName).toBe('APP-FOOTER');
    expect(root.querySelector('footer a[href="#aviso"]')).not.toBeNull();
    expect(root.querySelectorAll('h1')).toHaveLength(1);
  });

  it('renders no Services section while servicios is not visible (2.1-AC-02)', async () => {
    TestBed.overrideProvider(ContentFacade, {
      useFactory: () =>
        Object.assign(new ContentFacade(), { visibleSections: ['hero', 'contacto'] }),
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('app-services')).toBeNull();
    expect(root.querySelector('#servicios')).toBeNull();
  });

  it('renders no Projects section or header link when proyectos is not visible (4.1-AC-04)', async () => {
    TestBed.overrideProvider(ContentFacade, {
      useFactory: () =>
        Object.assign(new ContentFacade(), { visibleSections: ['hero', 'contacto'] }),
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('app-projects')).toBeNull();
    expect(root.querySelector('#proyectos')).toBeNull();
    expect(root.querySelector('app-header a[href="#proyectos"]')).toBeNull();
  });

  it('hides Nosotros and Confianza independently and retains the Hero proof (5.1/5.2)', async () => {
    TestBed.overrideProvider(ContentFacade, {
      useFactory: () =>
        Object.assign(new ContentFacade(), {
          nosotros: null,
          trust: [],
          clients: [],
          visibleSections: ['hero', 'contacto'],
        }),
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('#nosotros')).toBeNull();
    expect(root.querySelector('app-header a[href="#nosotros"]')).toBeNull();
    expect(root.querySelector('#confianza')).toBeNull();
    expect(root.querySelector('app-header a[href="#confianza"]')).toBeNull();
    expect(root.querySelector('.hero-proof')?.textContent).toContain('3+ años');
  });

  it('keeps Confianza for permitted clients alone and never publishes unpermitted group data', async () => {
    const permitted = { ...clientGroups[0], permission: true };
    TestBed.overrideProvider(ContentFacade, {
      useFactory: () =>
        Object.assign(new ContentFacade(), {
          trust: [],
          clients: [permitted],
          visibleSections: ['hero', 'confianza', 'contacto'],
        }),
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('#confianza')).not.toBeNull();
    expect(root.querySelector('app-header a[href="#confianza"]')).not.toBeNull();
    expect(root.querySelector('#confianza')?.textContent).toContain(permitted.name);
    expect(root.querySelector('#confianza')?.textContent).not.toContain(clientGroups[1].name);
    expect(root.querySelector('app-trust')).toBeNull();
  });
});
