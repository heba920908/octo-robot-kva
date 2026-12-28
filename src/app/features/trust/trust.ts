import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { resolveTrustItems, type TrustItem } from '../../core/content/trust-items';

@Component({
  selector: 'app-trust',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trust.html',
  styleUrl: './trust.scss',
})
export class Trust {
  readonly items = input<readonly TrustItem[] | undefined>(undefined);
  protected readonly rows = computed(() =>
    resolveTrustItems(this.items()).map((item) => {
      const captionFirst =
        !!item.stat && !!item.caption && item.claim === `${item.caption} ${item.stat}`;
      const statFirst =
        !!item.stat && !!item.caption && item.claim === `${item.stat} ${item.caption}`;
      const split = captionFirst || statFirst;
      return {
        item,
        stat: split || item.stat === item.claim ? (item.stat ?? item.claim) : item.claim,
        caption:
          item.caption === item.claim ||
          (!item.stat && item.caption && item.claim.endsWith(` ${item.caption}`))
            ? undefined
            : item.caption,
        captionFirst,
        separator: ' ',
      };
    }),
  );
}
