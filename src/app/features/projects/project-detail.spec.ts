import { TestBed } from '@angular/core/testing';
import { appConfig } from '../../app.config';
import { ContentFacade } from '../../core/content/content-facade';
import {
  MODAL_LAYERS,
  OVERLAY_INPUT,
  PROJECT_DETAIL_TITLE_ID,
} from '../../core/layers/overlay-components';
import { ProjectDetail, type ProjectDetailContent } from './project-detail';
import { ProjectDetailController } from './project-detail-controller';

const project: ProjectDetailContent = {
  id: 'red-ambiental',
  title: 'Red Ambiental',
  serviceId: 'instalaciones',
  placeholder: true,
  summary: 'Resumen',
  scope: 'Alcance de prueba',
  outcome: 'Resultado de prueba',
  location: 'Ciudad de México',
  year: 2025,
  standards: ['NOM-001', 'NOM-002'],
  clientGroupId: 'permitted',
  photos: [{ id: 'red-ambiental-01', alt: 'Una oficina con luz natural' }],
};

describe('ProjectDetail (4.3-AC-02, AC-03)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectDetail],
      providers: [...appConfig.providers],
    }).compileComponents();
  });

  function render(item: ProjectDetailContent | null = project) {
    TestBed.overrideProvider(ContentFacade, {
      useFactory: () =>
        Object.assign(new ContentFacade(), {
          clientGroups: [
            { id: 'permitted', name: 'Cliente permitido', permission: true },
            { id: 'private', name: 'Cliente privado', permission: false },
          ],
        }),
    });
    const fixture = TestBed.createComponent(ProjectDetail);
    fixture.componentRef.setInput('project', item);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('registers a paper dialog at 1080/90vh labeled and focused by its heading', () => {
    expect(MODAL_LAYERS['project-detail']).toEqual({
      panelClass: 'kva-project-detail-panel',
      backdropClass: 'kva-scrim',
      autoFocus: `#${PROJECT_DETAIL_TITLE_ID}`,
      labelledBy: PROJECT_DETAIL_TITLE_ID,
      describedBy: null,
      width: '1080px',
      maxHeight: '90vh',
    });
  });

  it('orders close, title, photo, details and quote; renders populated proof and badge', () => {
    const { element } = render();
    const title = element.querySelector('h2')!;
    expect(title.id).toBe(PROJECT_DETAIL_TITLE_ID);
    expect(title.getAttribute('tabindex')).toBe('-1');
    expect(title.textContent?.trim()).toBe('Red Ambiental');
    expect(element.querySelector('.detail-service')?.textContent?.trim()).toBe('Instalaciones');
    expect(element.querySelector('.detail-badge')?.textContent?.trim()).toBe('Ejemplo Ilustrativo');
    expect(element.querySelector('app-project-carousel img')?.getAttribute('alt')).toBe(
      'Una oficina con luz natural',
    );
    expect(
      Array.from(element.querySelectorAll('dl dt')).map((item) => item.textContent?.trim()),
    ).toEqual(['Cliente', 'Ubicación', 'Año', 'Normas aplicadas']);
    expect(
      Array.from(element.querySelectorAll('dl dd')).map((item) => item.textContent?.trim()),
    ).toEqual(['Cliente permitido', 'Ciudad de México', '2025', 'NOM-001, NOM-002']);
    expect(
      Array.from(element.querySelectorAll('h3')).map((item) => item.textContent?.trim()),
    ).toEqual(['Alcance', 'Resultado']);
    expect(element.querySelector('button')?.textContent?.trim()).toBe('Cerrar');
    expect(element.querySelector('.detail-quote')?.textContent?.trim()).toBe(
      'Cotiza un proyecto similar',
    );
    expect(
      element
        .querySelector('.detail-title-block')
        ?.compareDocumentPosition(element.querySelector('app-project-carousel')!),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('omits missing, blank, and empty proof and placeholder badge', () => {
    const { element } = render({
      id: 'simple',
      title: 'Simple',
      serviceId: 'instalaciones',
      placeholder: false,
      scope: ' ',
      outcome: '',
      location: '',
      standards: [],
      photos: [],
    });
    expect(element.querySelector('dl')).toBeNull();
    expect(element.querySelector('.detail-badge')).toBeNull();
    expect(element.querySelector('.detail-field')).toBeNull();
    expect(element.querySelector('app-project-carousel')).toBeNull();
  });

  it('only displays a permitted client group and never discloses an unpermitted project proof', () => {
    const { element } = render({ ...project, clientGroupId: 'private' });
    expect(element.textContent).not.toContain('Cliente privado');
    expect(
      Array.from(element.querySelectorAll('dl dt')).map((item) => item.textContent?.trim()),
    ).not.toContain('Cliente');
  });

  it('resolves a typed overlay project from the facade without needing a component input', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ProjectDetail],
      providers: [
        ...appConfig.providers,
        { provide: OVERLAY_INPUT, useValue: { projectId: project.id } },
        {
          provide: ContentFacade,
          useFactory: () =>
            Object.assign(new ContentFacade(), {
              projects: [project],
              clientGroups: [{ id: 'permitted', name: 'Cliente permitido', permission: true }],
            }),
        },
      ],
    });
    const fixture = TestBed.createComponent(ProjectDetail);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('h2')?.textContent).toBe(
      project.title,
    );
  });

  it('forwards Cerrar and quote to the controller', () => {
    const { element } = render();
    const controller = TestBed.inject(ProjectDetailController);
    const close = vi.spyOn(controller, 'close').mockReturnValue(true);
    const quote = vi.spyOn(controller, 'quote').mockReturnValue(true);
    (element.querySelector('.detail-close') as HTMLButtonElement).click();
    (element.querySelector('.detail-quote') as HTMLButtonElement).click();
    expect(close).toHaveBeenCalledOnce();
    expect(quote).toHaveBeenCalledExactlyOnceWith('instalaciones');
  });
});
