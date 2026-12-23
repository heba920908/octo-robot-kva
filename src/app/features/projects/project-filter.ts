import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { projectFilter, type ProjectFilterEvent } from '../../behaviors/project-filter.behavior';
import { ContentFacade } from '../../core/content/content-facade';
import { EffectRunner } from '../../core/effects/effects';

export interface ProjectFilterService {
  readonly id: string;
  readonly name: string;
  readonly projectCount: number;
}

@Component({
  selector: 'app-project-filter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon],
  templateUrl: './project-filter.html',
  styleUrl: './project-filter.scss',
})
export class ProjectFilter {
  private readonly content = inject(ContentFacade);
  private readonly effects = inject(EffectRunner);

  readonly services = input<readonly ProjectFilterService[]>([]);
  readonly active = input<string | null>(null);
  readonly enhanced = input(false);
  readonly count = input(0);
  readonly selected = output<string | null>();

  protected readonly label = this.content.format('projectFilter');
  protected readonly allLabel = this.content.format('filterAll');
  protected readonly allChipId = 'project-filter-all';

  protected readonly populated = computed(() =>
    this.services().filter(
      (service) =>
        service.id.trim().length > 0 && service.name.trim().length > 0 && service.projectCount > 0,
    ),
  );
  protected readonly visible = computed(() => this.enhanced() && this.populated().length >= 2);
  protected readonly status = computed(() => {
    const active = this.active();
    const service =
      active === null ? undefined : this.populated().find((item) => item.id === active);
    return service
      ? this.content.format('filterCount', { n: this.count(), servicio: service.name })
      : this.content.format('filterTotal', { n: this.count() });
  });

  protected chipId(serviceId: string): string {
    return `project-filter-service-${serviceId}`;
  }

  protected select(serviceId: string | null): void {
    if (
      !this.visible() ||
      (serviceId !== null && !this.populated().some((s) => s.id === serviceId))
    ) {
      return;
    }
    const current = this.active();
    const chipId = serviceId === null ? this.allChipId : this.chipId(serviceId);
    const event: ProjectFilterEvent =
      current === serviceId
        ? { type: 'active-chip-press', serviceId }
        : serviceId === null
          ? { type: 'select-all', chipId }
          : { type: 'select-service', serviceId, chipId };
    const result = projectFilter.transition({ active: current }, event);
    if (!result) return;
    for (const effect of result.effects) {
      if (effect.kind === 'focus') this.effects.focus(effect);
    }
    if (result.state.active !== current) this.selected.emit(result.state.active);
  }
}
