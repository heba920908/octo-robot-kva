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
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';

export interface ProjectCardOpen {
  readonly projectId: string;
  readonly invokerId: string;
}

@Component({
  selector: 'app-projects',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ResponsiveImage],
  templateUrl: './projects.html',
  styleUrl: './projects.scss',
})
export class Projects {
  private readonly content = inject(ContentFacade);
  private readonly facadeProjects =
    (this.content as ContentFacade & { readonly projects?: readonly ProjectContent[] }).projects ??
    [];
  readonly projects = input<readonly ProjectContent[]>();
  readonly visibleProjectIds = input<readonly string[] | null>(null);
  readonly projectOpen = output<ProjectCardOpen>();
  protected readonly enhanced = signal(false);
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
    return (this.projects() ?? this.facadeProjects)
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
    return this.published()
      .filter(({ project }) => visible === null || visible.has(project.id))
      .map((card) => ({ ...card, cardImage: { ...card.photos[0], alt: '' } }));
  });
  protected readonly hasProjects = computed(() => this.published().length > 0);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const onClick = (event: Event) => {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest<HTMLButtonElement>('button[data-project-id]');
        if (!button || !host.contains(button)) return;
        const projectId = button.dataset['projectId'];
        if (projectId) this.projectOpen.emit({ projectId, invokerId: button.id });
      };
      host.addEventListener('click', onClick);
      destroyRef.onDestroy(() => host.removeEventListener('click', onClick));
      this.enhanced.set(true);
    });
  }
}
