import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ContentFacade } from '../../core/content/content-facade';
import type { ResponsiveImageMetadata } from '../../core/content/images.content';
import type { ProjectContent } from '../../core/content/projects.content';
import { ContactCta } from '../../core/contact/contact-cta';
import { isPlainClick } from '../../core/navigation/section-navigation';
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';
import { ProjectDetailController } from './project-detail-controller';
import { ProjectFilter } from './project-filter';

export interface ProjectCardOpen {
  readonly projectId: string;
  readonly invokerId: string;
}

@Component({
  selector: 'app-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ProjectFilter, ResponsiveImage],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
})
export class Projects {
  private readonly content = inject(ContentFacade);
  private readonly controller = inject(ProjectDetailController);
  private readonly contact = inject(ContactCta);
  readonly projects = input<readonly ProjectContent[]>();
  readonly visibleProjectIds = input<readonly string[] | null>(null);
  readonly projectOpen = output<ProjectCardOpen>();
  protected readonly enhanced = signal(false);
  protected readonly selectedService = signal<string | null>(null);
  protected readonly title = this.content.format('projectsTitle');
  protected readonly placeholder = this.content.format('placeholder');
  protected readonly band = this.content.images['wiring-technician'];
  protected readonly logo = this.content.site.headerLogo;
  protected readonly logoSrcset = `${this.logo.src} 1x, ${this.logo.src2x} 2x`;
  protected readonly logoAlt = '';
  protected readonly imageSizes = '(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw';
  private readonly published = computed(() => {
    const services = new Map(this.content.services.map((service) => [service.id, service.name]));
    const imageMetadata: Readonly<Record<string, ResponsiveImageMetadata>> = this.content.images;
    return (this.projects() ?? this.content.projects)
      .filter((project) => services.has(project.serviceId))
      .map((project) => ({
        project,
        service: services.get(project.serviceId),
        photos: project.photos
          .filter((photo) => Object.hasOwn(imageMetadata, photo.id))
          .map((photo) => ({ ...imageMetadata[photo.id], ...photo })),
      }))
      .filter((card) => card.photos.length);
  });
  protected readonly cards = computed(() => {
    const ids = this.visibleProjectIds();
    const visible = ids === null ? null : new Set(ids);
    const selected = this.selectedService();
    return this.published()
      .filter(
        ({ project }) =>
          (visible === null || visible.has(project.id)) &&
          (selected === null || selected === project.serviceId),
      )
      .map((card) => ({ ...card, cardImage: { ...card.photos[0], alt: '' } }));
  });
  protected readonly hasProjects = computed(() => this.published().length > 0);
  protected readonly filterServices = computed(() =>
    this.content.services.map((service) => ({
      id: service.id,
      name: service.name,
      projectCount: this.published().filter(({ project }) => project.serviceId === service.id)
        .length,
    })),
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(
      this.controller.setQuoteCallback(({ projectId, serviceId }) => {
        if (!this.contact.requestProjectPrefill(projectId, serviceId)) return false;
        this.controller.release();
        return true;
      }),
    );
    afterNextRender(() => {
      const onClick = (event: Event) => {
        if (!(event instanceof MouseEvent) || !isPlainClick(event)) return;
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest<HTMLButtonElement>('button[data-project-id]');
        if (!button || !host.contains(button)) return;
        const projectId = button.dataset['projectId'];
        if (projectId) {
          this.projectOpen.emit({ projectId, invokerId: button.id });
          if (this.controller.open(projectId, button.id)) event.preventDefault();
        }
      };
      host.addEventListener('click', onClick);
      destroyRef.onDestroy(() => host.removeEventListener('click', onClick));
      this.enhanced.set(true);
    });
  }
}
