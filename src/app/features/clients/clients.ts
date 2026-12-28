import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { ClientGroup } from '../../core/content/clients.content';
import { ContentFacade } from '../../core/content/content-facade';

@Component({
  selector: 'app-clients',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './clients.html',
  styleUrl: './clients.scss',
})
export class Clients {
  private readonly content = inject(ContentFacade);
  readonly groups = input<readonly ClientGroup[] | undefined>(undefined);
  protected readonly heading = this.content.format('clientsHeading');
  protected readonly visibleGroups = computed(() => {
    const supplied = this.groups();
    const fallback =
      (this.content as ContentFacade & { readonly clients?: readonly ClientGroup[] }).clients ?? [];
    return (supplied ?? fallback)
      .filter((group) => group.permission === true)
      .sort((a, b) => a.order - b.order);
  });
}
