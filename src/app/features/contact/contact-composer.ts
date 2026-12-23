import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import {
  COMPOSER_POST_SUBMIT_HEADING_ID,
  contactComposer,
  createInitialComposerState,
  invalidComposerFields,
  validateComposerDraft,
  type ComposerDraftValues,
  type ContactComposerEvent,
  type ContactComposerField,
  type ContactComposerState,
} from '../../behaviors/contact-composer.behavior';
import {
  copyAddress,
  type CopyAddressEvent,
  type CopyAddressState,
} from '../../behaviors/copy-address.behavior';
import { ContactCta } from '../../core/contact/contact-cta';
import { ContactDraft } from '../../core/contact/contact-draft';
import { buildComposerMailtoLink } from '../../core/contact/contact-links';
import { PrivacyNoticeCta } from '../../core/contact/privacy-notice-cta';
import { ContentFacade } from '../../core/content/content-facade';
import { COPY_STATUS_HOLD_MS, EffectRunner, type Effect } from '../../core/effects/effects';
import {
  COMPOSER_EMAIL_ID,
  COMPOSER_INTRO_ID,
  COMPOSER_TITLE_ID,
  OVERLAY_INPUT,
} from '../../core/layers/overlay-components';

/** Contact composer: validation, tagged `mailto:` hand-off, post-submit fallback and draft restore. */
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
  private readonly effects = inject(EffectRunner);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly overlayInput = inject(OVERLAY_INPUT, { optional: true });
  protected readonly draft = inject(ContactDraft);

  private readonly fallbackEmailElement = viewChild<ElementRef<HTMLElement>>('fallbackEmail');
  private readonly fallbackParagraphElement =
    viewChild<ElementRef<HTMLElement>>('fallbackParagraph');

  protected readonly titleId = COMPOSER_TITLE_ID;
  protected readonly introId = COMPOSER_INTRO_ID;
  protected readonly emailId = COMPOSER_EMAIL_ID;
  protected readonly hintId = 'composer-email-hint';
  protected readonly emailErrorId = 'composer-email-error';
  protected readonly serviceId = 'composer-service';
  protected readonly serviceErrorId = 'composer-service-error';
  protected readonly consentId = 'composer-consent';
  protected readonly consentErrorId = 'composer-consent-error';
  protected readonly postSubmitHeadingId = COMPOSER_POST_SUBMIT_HEADING_ID;
  protected readonly postSubmitFallbackId = 'composer-post-submit-fallback';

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
  protected readonly submitLabel = this.content.format('submit');
  protected readonly postSubmitHeading = this.content.format('postSubmitHeading');
  protected readonly postSubmitDone = this.content.format('postSubmitDone');
  protected readonly postSubmitEdit = this.content.format('postSubmitEdit');
  protected readonly postSubmitCopy = this.content.format('postSubmitCopy');

  protected readonly contactEmail = this.content.site.contact.email;
  protected readonly copyLabel = this.content.format('copyName', { address: this.contactEmail });
  private readonly copySuccessMessage = this.content.format('copySuccess');
  private readonly copyFailureMessage = this.content.format('copyFailure');
  private readonly emailRequiredMessage = this.content.format('emailRequired');
  private readonly emailInvalidMessage = this.content.format('emailInvalid');
  private readonly serviceRequiredMessage = this.content.format('serviceRequired');
  private readonly consentRequiredMessage = this.content.format('consentRequired');
  private readonly fieldSummaryLabels: Readonly<Record<ContactComposerField, string>> = {
    email: this.emailLabel,
    service: this.serviceLabel,
    consent: this.content.format('footerPrivacy'),
  };

  private readonly fallbackText = this.content.format('postSubmitFallback');
  private readonly fallbackEmailIndex = this.fallbackText.indexOf(this.contactEmail);
  protected readonly fallbackPrefix =
    this.fallbackEmailIndex >= 0
      ? this.fallbackText.slice(0, this.fallbackEmailIndex)
      : this.fallbackText;
  protected readonly fallbackAddress = this.fallbackEmailIndex >= 0 ? this.contactEmail : '';
  protected readonly fallbackSuffix =
    this.fallbackEmailIndex >= 0
      ? this.fallbackText.slice(this.fallbackEmailIndex + this.contactEmail.length)
      : '';

  protected readonly services = this.content.services.map(({ id, name }) => ({ id, name }));
  private readonly knownServiceIds = this.services.map((service) => service.id);
  private readonly knownIds = new Set(this.knownServiceIds);
  private readonly serviceNamesById = new Map(
    this.services.map((service) => [service.id, service.name]),
  );

  private readonly state = signal<ContactComposerState>(this.buildInitialState());
  protected readonly errorSummary = signal('');
  protected readonly copyState = signal<CopyAddressState>({ kind: 'idle' });
  protected readonly copyLiveStatus = signal('');

  private cancelSummaryAnnounce: (() => void) | null = null;
  private cancelCopyAnnounce: (() => void) | null = null;
  private copyToken = 0;
  private destroyed = false;

  protected readonly submitted = computed(() => this.state().kind === 'submitted');

  /** An unknown stored id shows the empty option. */
  protected readonly selectedService = computed(() => {
    const id = this.draft.serviceId();
    return this.knownIds.has(id) ? id : '';
  });

  protected readonly emailError = computed(() => {
    const error = this.state().errors.email;
    if (error === 'required') return this.emailRequiredMessage;
    if (error === 'invalid') return this.emailInvalidMessage;
    return null;
  });

  protected readonly serviceError = computed(() =>
    this.state().errors.service === 'required' ? this.serviceRequiredMessage : null,
  );

  protected readonly consentError = computed(() =>
    this.state().errors.consent === 'required' ? this.consentRequiredMessage : null,
  );

  protected readonly emailDescribedBy = computed(() =>
    this.emailError() ? `${this.hintId} ${this.emailErrorId}` : this.hintId,
  );

  protected readonly showCopiedIcon = computed(
    () => this.copyState().kind === 'copied' && this.copyLiveStatus().length > 0,
  );

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const privacy = inject(PrivacyNoticeCta);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => destroyRef.onDestroy(privacy.listen(host)));
    destroyRef.onDestroy(() => {
      this.destroyed = true;
      this.copyToken += 1;
      this.cancelSummaryAnnounce?.();
      this.cancelSummaryAnnounce = null;
      this.cancelCopyAnnounce?.();
      this.cancelCopyAnnounce = null;
    });
  }

  protected close(): void {
    this.cta.close();
  }

  protected onEmail(event: Event): void {
    this.dispatchComposer({
      type: 'edit',
      field: 'email',
      value: (event.target as HTMLInputElement).value,
    });
  }

  protected onService(event: Event): void {
    this.dispatchComposer({
      type: 'edit',
      field: 'service',
      value: (event.target as HTMLSelectElement).value,
      knownServiceIds: this.knownServiceIds,
    });
  }

  protected onConsent(event: Event): void {
    this.dispatchComposer({
      type: 'edit',
      field: 'consent',
      value: (event.target as HTMLInputElement).checked,
    });
  }

  protected onBlur(field: ContactComposerField): void {
    if (field === 'service') {
      this.dispatchComposer({
        type: 'blur',
        field: 'service',
        knownServiceIds: this.knownServiceIds,
      });
      return;
    }
    this.dispatchComposer({ type: 'blur', field });
  }

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const draft = this.syncedState().draft;
    const errors = validateComposerDraft(draft, this.knownServiceIds);
    const invalid = invalidComposerFields(errors);
    if (invalid.length > 0) {
      this.dispatchComposer({
        type: 'submit',
        knownServiceIds: this.knownServiceIds,
        errorSummary: this.formatErrorSummary(invalid),
      });
      return;
    }
    const serviceName = this.serviceNamesById.get(draft.serviceId) ?? '';
    const trimmedEmail = draft.email.trim();
    const mailtoHref = buildComposerMailtoLink({
      to: this.contactEmail,
      service: serviceName,
      email: trimmedEmail,
      subject: this.content.format('mailSubjectComposer', { servicio: serviceName }),
      body: this.content.format('mailBody', { servicio: serviceName, email: trimmedEmail }),
    });
    this.dispatchComposer({
      type: 'submit',
      knownServiceIds: this.knownServiceIds,
      mailtoHref,
    });
  }

  protected onEditAgain(): void {
    this.dispatchComposer({ type: 'edit-again' });
  }

  protected async onCopyAddress(): Promise<void> {
    await this.dispatchCopy({ type: 'request-copy', address: this.contactEmail });
  }

  private buildInitialState(): ContactComposerState {
    const prefillServiceId = this.overlayInput?.serviceId;
    if (typeof prefillServiceId === 'string' && this.knownIds.has(prefillServiceId)) {
      this.draft.setServiceId(prefillServiceId);
    }
    return createInitialComposerState({
      email: this.draft.email(),
      serviceId: this.draft.serviceId(),
      consent: this.draft.consent(),
    });
  }

  /** Keeps `state().draft` aligned with live external `ContactDraft` updates while the form is open. */
  private syncedState(): ContactComposerState {
    const current = this.state();
    if (current.kind === 'submitted') return current;
    const email = this.draft.email();
    const serviceId = this.draft.serviceId();
    const consent = this.draft.consent();
    if (
      current.draft.email === email &&
      current.draft.serviceId === serviceId &&
      current.draft.consent === consent
    ) {
      return current;
    }
    const synced: ContactComposerState = {
      ...current,
      draft: { email, serviceId, consent },
    };
    this.state.set(synced);
    return synced;
  }

  private dispatchComposer(event: ContactComposerEvent): boolean {
    const previous = this.syncedState();
    const result = contactComposer.transition(previous, event);
    if (!result) return false;
    this.state.set(result.state);
    this.syncDraft(result.state.draft);
    if (event.type === 'edit' || result.state.kind !== 'field-error') {
      this.cancelSummaryAnnounce?.();
      this.cancelSummaryAnnounce = null;
      this.errorSummary.set('');
    }
    if (previous.kind === 'submitted' && result.state.kind !== 'submitted') {
      this.resetCopyStatus();
    }
    if (result.effects.length > 0) {
      this.cdr.detectChanges();
    }
    for (const effect of result.effects) {
      this.runComposerEffect(effect);
    }
    return true;
  }

  private runComposerEffect(effect: Effect): void {
    switch (effect.kind) {
      case 'navigate':
        this.effects.navigate(effect);
        break;
      case 'focus':
        this.effects.focus(effect);
        break;
      case 'announce':
        this.cancelSummaryAnnounce?.();
        this.cancelSummaryAnnounce = this.effects.announce(effect, (text) =>
          this.errorSummary.set(text),
        );
        break;
      default:
        break;
    }
  }

  private syncDraft(values: ComposerDraftValues): void {
    if (this.draft.email() !== values.email) this.draft.setEmail(values.email);
    if (this.draft.serviceId() !== values.serviceId) this.draft.setServiceId(values.serviceId);
    if (this.draft.consent() !== values.consent) this.draft.setConsent(values.consent);
  }

  private formatErrorSummary(fields: readonly ContactComposerField[]): string {
    const labels = fields.map((field) => this.fieldSummaryLabels[field]);
    const lista = labels.join(', ');
    return labels.length === 1
      ? this.content.format('errorSummarySingle', { lista })
      : this.content.format('errorSummaryPlural', { n: labels.length, lista });
  }

  private resetCopyStatus(): void {
    this.copyToken += 1;
    this.cancelCopyAnnounce?.();
    this.cancelCopyAnnounce = null;
    this.copyState.set({ kind: 'idle' });
    this.copyLiveStatus.set('');
  }

  private async dispatchCopy(event: CopyAddressEvent): Promise<void> {
    const result = copyAddress.transition(this.copyState(), event);
    if (!result) return;
    this.copyState.set(result.state);
    for (const effect of result.effects) {
      await this.runCopyEffect(effect);
    }
  }

  private async runCopyEffect(effect: Effect): Promise<void> {
    switch (effect.kind) {
      case 'copy': {
        const token = ++this.copyToken;
        this.cancelCopyAnnounce?.();
        this.cancelCopyAnnounce = null;
        this.copyLiveStatus.set('');
        const ok = await this.effects.copy(effect);
        if (this.destroyed || !this.submitted() || token !== this.copyToken) return;
        if (ok) {
          await this.dispatchCopy({
            type: 'copy-succeeded',
            message: this.copySuccessMessage,
          });
        } else {
          const target = this.fallbackAddress
            ? (this.fallbackEmailElement()?.nativeElement ?? null)
            : (this.fallbackParagraphElement()?.nativeElement ?? null);
          this.effects.selectElementText(target);
          await this.dispatchCopy({
            type: 'copy-failed',
            message: this.copyFailureMessage,
          });
        }
        break;
      }
      case 'announce': {
        const isCopied = this.copyState().kind === 'copied';
        this.cancelCopyAnnounce?.();
        this.cancelCopyAnnounce = this.effects.announce(
          effect,
          (text) => this.copyLiveStatus.set(text),
          isCopied
            ? {
                holdMs: COPY_STATUS_HOLD_MS,
                onHoldComplete: () => {
                  this.copyLiveStatus.set('');
                  void this.dispatchCopy({ type: 'status-timeout' });
                },
              }
            : undefined,
        );
        break;
      }
      default:
        break;
    }
  }
}
