import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
} from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { ContactCta } from '../../core/contact/contact-cta';
import { ContactDraft } from '../../core/contact/contact-draft';
import { PrivacyNoticeCta } from '../../core/contact/privacy-notice-cta';
import { ContentFacade } from '../../core/content/content-facade';
import {
  COMPOSER_EMAIL_ID,
  COMPOSER_INTRO_ID,
  COMPOSER_TITLE_ID,
} from '../../core/layers/overlay-components';

/** Contact composer shell: markup bound to the in-memory draft; validation and submit are Story 3.3. */
@Component({
  selector: 'app-contact-composer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon],
  templateUrl: './contact-composer.html',
  styleUrl: './contact-composer.scss',
})
export class ContactComposer {
  private readonly content = inject(ContentFacade);
  private readonly cta = inject(ContactCta);
  protected readonly draft = inject(ContactDraft);

  protected readonly titleId = COMPOSER_TITLE_ID;
  protected readonly introId = COMPOSER_INTRO_ID;
  protected readonly emailId = COMPOSER_EMAIL_ID;
  protected readonly hintId = 'composer-email-hint';
  protected readonly serviceId = 'composer-service';
  protected readonly consentId = 'composer-consent';

  protected readonly title = this.content.format('composerTitle');
  protected readonly intro = this.content.format('composerIntro');
  protected readonly requiredNote = this.content.format('requiredNote');
  protected readonly closeLabel = this.content.format('overlayClose');
  protected readonly emailLabel = this.content.format('emailLabel');
  protected readonly emailHint = this.content.format('emailHint');
  protected readonly serviceLabel = this.content.format('serviceLabel');
  protected readonly serviceEmpty = this.content.format('serviceEmpty');
  protected readonly consentLabel = this.content.format('consentLabel');
  protected readonly consentLink = this.content.format('consentLink');
  protected readonly services = this.content.services.map(({ id, name }) => ({ id, name }));
  private readonly knownIds = new Set(this.services.map((service) => service.id));

  /** An unknown stored id shows the empty option. */
  protected readonly selectedService = computed(() => {
    const id = this.draft.serviceId();
    return this.knownIds.has(id) ? id : '';
  });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const privacy = inject(PrivacyNoticeCta);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => destroyRef.onDestroy(privacy.listen(host)));
  }

  protected close(): void {
    this.cta.close();
  }

  protected onEmail(event: Event): void {
    this.draft.setEmail((event.target as HTMLInputElement).value);
  }

  protected onService(event: Event): void {
    this.draft.setServiceId((event.target as HTMLSelectElement).value);
  }

  protected onConsent(event: Event): void {
    this.draft.setConsent((event.target as HTMLInputElement).checked);
  }
}
