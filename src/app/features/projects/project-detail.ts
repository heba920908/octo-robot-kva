import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { ContentFacade, projectClientName } from '../../core/content/content-facade';
import { OVERLAY_INPUT, PROJECT_DETAIL_TITLE_ID } from '../../core/layers/overlay-components';
import { ProjectCarousel, type CarouselPhoto } from './project-carousel';
import { ProjectDetailController } from './project-detail-controller';

/** The Project detail accepts the facade contract and explicitly supplied fixtures. */
export interface ProjectDetailContent {
  readonly id: string;
  readonly title: string;
  readonly serviceId: string;
  readonly placeholder?: boolean;
  readonly isPlaceholder?: boolean;
  readonly summary?: string;
  readonly scope?: string;
  readonly outcome?: string;
  readonly location?: string;
  readonly year?: string | number;
  readonly standards?: string | readonly string[];
  readonly client?: string;
  readonly clientGroupId?: string;
  readonly photos: readonly ProjectDetailPhoto[];
}

export interface ProjectDetailPhoto {
  readonly id: string;
  readonly alt?: string;
  readonly source?: string;
  readonly license?: string;
  readonly base?: string;
  readonly widths?: readonly number[];
  readonly width?: number;
  readonly height?: number;
}

interface DetailProof {
  readonly label: string;
  readonly value: string;
}

function text(value: string | number | readonly string[] | undefined): string {
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return value.trim();
  return value?.filter((item) => item.trim()).join(', ') ?? '';
}

/** Project dialog shell. */
@Component({
  selector: 'app-project-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon, ProjectCarousel],
  templateUrl: './project-detail.html',
  styleUrl: './project-detail.scss',
})
export class ProjectDetail {
  private readonly content = inject(ContentFacade);
  private readonly controller = inject(ProjectDetailController);
  private readonly overlayInput = inject(OVERLAY_INPUT, { optional: true });

  readonly project = input<ProjectDetailContent | null>(null);

  protected readonly titleId = PROJECT_DETAIL_TITLE_ID;
  protected readonly closeLabel = this.content.format('overlayClose');
  protected readonly placeholderLabel = this.content.format('placeholder');
  protected readonly scopeLabel = this.content.format('projectScope');
  protected readonly outcomeLabel = this.content.format('projectOutcome');
  protected readonly quoteLabel = this.content.format('projectQuote');
  protected readonly clientLabel = this.content.format('projectClient');
  protected readonly locationLabel = this.content.format('projectLocation');
  protected readonly yearLabel = this.content.format('projectYear');
  protected readonly standardsLabel = this.content.format('projectStandards');

  protected readonly detail = computed<ProjectDetailContent | null>(() => {
    const supplied = this.project();
    if (supplied) return supplied;
    const projectId =
      this.overlayInput && 'projectId' in this.overlayInput ? this.overlayInput.projectId : null;
    return this.content.projects.find((item) => item.id === projectId) ?? null;
  });

  protected readonly service = computed(
    () =>
      this.content.services.find((service) => service.id === this.detail()?.serviceId)?.name ?? '',
  );

  protected readonly placeholder = computed(
    () => this.detail()?.placeholder === true || this.detail()?.isPlaceholder === true,
  );

  protected readonly scope = computed(() => text(this.detail()?.scope));
  protected readonly outcome = computed(() => text(this.detail()?.outcome));

  protected readonly proof = computed<readonly DetailProof[]>(() => {
    const item = this.detail();
    if (!item) return [];
    const groupId = item.clientGroupId ?? item.client;
    const fields = [
      {
        label: this.clientLabel,
        value: groupId ? projectClientName(item, this.content.clientGroups) : '',
      },
      { label: this.locationLabel, value: text(item.location) },
      { label: this.yearLabel, value: text(item.year) },
      { label: this.standardsLabel, value: text(item.standards) },
    ];
    return fields.filter((field) => field.value.length > 0);
  });

  protected readonly photos = computed<readonly CarouselPhoto[]>(() =>
    (this.detail()?.photos ?? []).map((photo) => ({
      id: photo.id,
      alt: photo.alt ?? '',
      source: photo.source ?? '',
      license: photo.license ?? '',
    })),
  );

  protected close(): void {
    this.controller.close();
  }

  protected quote(): boolean {
    const item = this.detail();
    return item ? this.controller.quote(item.serviceId) : false;
  }
}
