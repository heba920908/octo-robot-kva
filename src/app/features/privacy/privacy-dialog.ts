import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { PrivacyNoticeCta } from '../../core/contact/privacy-notice-cta';
import { ContentFacade } from '../../core/content/content-facade';
import { PRIVACY_BODY_ID, PRIVACY_TITLE_ID } from '../../core/layers/overlay-components';

/** Privacy notice dialog: the privacy Content doc over the page or the Contact composer. */
@Component({
  selector: 'app-privacy-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon],
  templateUrl: './privacy-dialog.html',
  styleUrl: './privacy-dialog.scss',
})
export class PrivacyDialog {
  private readonly content = inject(ContentFacade);
  private readonly cta = inject(PrivacyNoticeCta);

  protected readonly notice = this.content.privacy;
  protected readonly titleId = PRIVACY_TITLE_ID;
  protected readonly bodyId = PRIVACY_BODY_ID;
  protected readonly closeLabel = this.content.format('overlayClose');

  protected close(): void {
    this.cta.close();
  }
}
