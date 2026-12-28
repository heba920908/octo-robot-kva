import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import {
  ContentFacade,
  resolveNosotros,
  type NosotrosContent,
} from '../../core/content/content-facade';
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';

@Component({
  selector: 'app-nosotros',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ResponsiveImage],
  templateUrl: './nosotros.html',
  styleUrl: './nosotros.scss',
})
export class Nosotros {
  private readonly facade = inject(ContentFacade);
  readonly content = input<NosotrosContent | null | undefined>(undefined);
  protected readonly data = computed(() => {
    const supplied = this.content();
    return resolveNosotros(supplied === undefined ? this.facade.nosotros : supplied);
  });
  protected readonly title = this.facade.format('aboutTitle');
  protected readonly photo = this.facade.images['electrical-panel-technician'];
  protected readonly imageSizes = '(min-width: 1024px) 42vw, 100vw';
}
