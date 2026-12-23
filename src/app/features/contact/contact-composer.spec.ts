import { DOCUMENT } from '@angular/common';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { appConfig } from '../../app.config';
import { contactComposer } from '../../behaviors/contact-composer.behavior';
import { copyAddress } from '../../behaviors/copy-address.behavior';
import { ContactCta } from '../../core/contact/contact-cta';
import { ContactDraft } from '../../core/contact/contact-draft';
import { PrivacyNoticeCta } from '../../core/contact/privacy-notice-cta';
import { ContentFacade } from '../../core/content/content-facade';
import {
  ANNOUNCEMENT_DELAY_MS,
  COPY_STATUS_HOLD_MS,
  EffectRunner,
  MAILTO_NAVIGATOR,
} from '../../core/effects/effects';
import { OVERLAY_INPUT } from '../../core/layers/overlay-components';
import { ContactComposer } from './contact-composer';

function render() {
  const fixture = TestBed.createComponent(ContactComposer);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

describe('ContactComposer (3.1-AC-03..04, 3.2-AC-02..03, 3.3-AC-01..06)', () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  let mailtoSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    mailtoSpy = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ContactComposer],
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: MAILTO_NAVIGATOR, useValue: mailtoSpy },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard);
    } else {
      delete (navigator as { clipboard?: unknown }).clipboard;
    }
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('renders the title, intro and required note from UI strings', () => {
    const { element } = render();

    expect(element.querySelector('h2#composer-title')?.textContent?.trim()).toBe(
      'Cotiza tu proyecto',
    );
    expect(element.querySelector('p#composer-intro')?.textContent?.trim()).toBe(
      'Preparamos un correo para kVA; tú lo envías desde tu app de correo.',
    );
    expect(element.querySelector('.composer-note')?.textContent?.trim()).toBe(
      'Todos los campos son obligatorios.',
    );
  });

  it('renders a labelled email field with the hint, aria-required and the right input hints', () => {
    const { element } = render();
    const input = element.querySelector('input#composer-email') as HTMLInputElement;
    const label = element.querySelector('label[for="composer-email"]') as HTMLElement;

    expect(label.textContent?.trim()).toBe('Tu correo electrónico');
    expect(input.type).toBe('email');
    expect(input.getAttribute('autocomplete')).toBe('email');
    expect(input.getAttribute('inputmode')).toBe('email');
    expect(input.getAttribute('aria-required')).toBe('true');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.getAttribute('aria-describedby')).toBe('composer-email-hint');
    expect(element.querySelector('#composer-email-hint')?.textContent?.trim()).toBe(
      'Ahí te responderemos.',
    );
  });

  it('lists every Service in content order by id with "Elige un servicio" first', () => {
    const { element } = render();
    const select = element.querySelector('select#composer-service') as HTMLSelectElement;
    const options = Array.from(select.options);
    const services = TestBed.inject(ContentFacade).services;

    expect(element.querySelector('label[for="composer-service"]')?.textContent?.trim()).toBe(
      'Servicio de interés',
    );
    expect(select.getAttribute('aria-required')).toBe('true');
    expect(select.hasAttribute('aria-describedby')).toBe(false);
    expect(options[0].value).toBe('');
    expect(options[0].textContent?.trim()).toBe('Elige un servicio');
    expect(options.slice(1).map((option) => option.value)).toEqual(
      services.map((service) => service.id),
    );
    expect(options.slice(1).map((option) => option.textContent?.trim())).toEqual(
      services.map((service) => service.name),
    );
    expect(select.value).toBe('');
  });

  it('renders the novalidate form, consent checkbox, never-disabled submit and persistent summary region', () => {
    const { element } = render();
    const form = element.querySelector('form.composer-form') as HTMLFormElement;
    const checkbox = element.querySelector('input#composer-consent') as HTMLInputElement;
    const submit = element.querySelector('button[type="submit"]') as HTMLButtonElement;
    const summary = element.querySelector('p[role="status"]') as HTMLElement;

    expect(form).not.toBeNull();
    expect(form.noValidate).toBe(true);
    expect(checkbox.type).toBe('checkbox');
    expect(checkbox.getAttribute('aria-required')).toBe('true');
    expect(element.querySelector('label[for="composer-consent"]')?.textContent?.trim()).toBe(
      'He leído y acepto el Aviso de privacidad.',
    );
    expect(submit.textContent?.trim()).toBe('Abrir mi correo');
    expect(submit.disabled).toBe(false);
    expect(summary.getAttribute('aria-live')).toBe('polite');
    expect(summary.getAttribute('aria-atomic')).toBe('true');
    expect(summary.textContent?.trim()).toBe('');
    expect(element.querySelector('[aria-invalid], [role="alert"]')).toBeNull();
  });

  it('links the Privacy notice after the consent row, outside its label (3.2-AC-02)', () => {
    const { element } = render();
    const link = element.querySelector('a#composer-privacy-link') as HTMLAnchorElement;
    const row = element.querySelector('.composer-consent') as HTMLElement;

    expect(link.textContent?.trim()).toBe('Leer el Aviso de privacidad');
    expect(link.getAttribute('href')).toBe('#aviso');
    expect(link.dataset['privacyCta']).toBe('composer');
    expect(link.getAttribute('aria-haspopup')).toBe('dialog');
    expect(row.contains(link)).toBe(false);
    expect(row.nextElementSibling).toBe(link);
    expect(element.querySelectorAll('a')).toHaveLength(1);
  });

  it('asks the adapter to open the notice from the link on a plain click (3.2-AC-03)', () => {
    const { fixture, element } = render();
    const open = vi.spyOn(TestBed.inject(PrivacyNoticeCta), 'dispatch').mockReturnValue(true);
    const link = element.querySelector('#composer-privacy-link') as HTMLAnchorElement;
    document.body.appendChild(element);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });

    link.dispatchEvent(event);
    element.remove();

    expect(fixture.componentRef).toBeDefined();
    expect(open).toHaveBeenCalledExactlyOnceWith({ type: 'open', source: 'composer' });
    expect(event.defaultPrevented).toBe(true);
  });

  it('has a Cerrar button that asks the adapter to close', () => {
    const close = vi.spyOn(TestBed.inject(ContactCta), 'close').mockReturnValue(true);
    const { element } = render();
    const button = element.querySelector('button.composer-close') as HTMLButtonElement;

    button.click();

    expect(button.textContent).toContain('Cerrar');
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('writes input, selection and consent to the in-memory draft only', () => {
    const { element } = render();
    const draft = TestBed.inject(ContactDraft);
    const input = element.querySelector('#composer-email') as HTMLInputElement;
    const select = element.querySelector('#composer-service') as HTMLSelectElement;
    const checkbox = element.querySelector('#composer-consent') as HTMLInputElement;
    const first = TestBed.inject(ContentFacade).services[1].id;

    input.value = 'ana@empresa.com';
    input.dispatchEvent(new Event('input'));
    select.value = first;
    select.dispatchEvent(new Event('change'));
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));

    expect(draft.email()).toBe('ana@empresa.com');
    expect(draft.serviceId()).toBe(first);
    expect(draft.consent()).toBe(true);
  });

  it('reopens showing the earlier choice and nothing pre-selected when none (3.3-AC-06)', () => {
    const draft = TestBed.inject(ContactDraft);
    const id = TestBed.inject(ContentFacade).services[2].id;
    draft.setServiceId(id);
    draft.setEmail('ana@empresa.com');
    draft.setConsent(true);

    const { element } = render();

    expect((element.querySelector('#composer-service') as HTMLSelectElement).value).toBe(id);
    expect((element.querySelector('#composer-email') as HTMLInputElement).value).toBe(
      'ana@empresa.com',
    );
    expect((element.querySelector('#composer-consent') as HTMLInputElement).checked).toBe(true);
    expect(element.querySelector('#composer-post-submit-heading')).toBeNull();
  });

  it('shows the empty option for an unknown stored id', () => {
    TestBed.inject(ContactDraft).setServiceId('ya-no-existe');

    const { element } = render();

    expect((element.querySelector('#composer-service') as HTMLSelectElement).value).toBe('');
  });

  it('keeps the select value in sync with live draft serviceId updates and submits the updated service', () => {
    const draft = TestBed.inject(ContactDraft);
    const [first, second] = TestBed.inject(ContentFacade).services;
    const { fixture, element } = render();
    const select = element.querySelector('#composer-service') as HTMLSelectElement;

    draft.setEmail('  ana@empresa.com  ');
    draft.setConsent(true);
    select.value = first.id;
    select.dispatchEvent(new Event('change'));
    expect(draft.serviceId()).toBe(first.id);

    draft.setServiceId(second.id);
    fixture.detectChanges();
    expect(select.value).toBe(second.id);

    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(mailtoSpy).toHaveBeenCalledTimes(1);
    const href = mailtoSpy.mock.calls[0][0] as string;
    expect(href).toContain(encodeURIComponent(`[kvainstalaciones.mx] ${second.name}`));
    expect(decodeURIComponent(href.split('&body=')[1])).toBe(
      `Hola, kVA:\r\nMe interesa: ${second.name}\r\nMi correo: ana@empresa.com`,
    );

    // Return to form and verify clearing draft serviceId resets the select
    (element.querySelector('button.composer-action-secondary') as HTMLButtonElement).click();
    fixture.detectChanges();
    draft.setServiceId('');
    fixture.detectChanges();
    expect((element.querySelector('#composer-service') as HTMLSelectElement).value).toBe('');
  });

  it('leaves a modified click on the privacy link native and stops listening on destroy', async () => {
    const open = vi.spyOn(TestBed.inject(PrivacyNoticeCta), 'dispatch').mockReturnValue(true);
    const { fixture, element } = render();
    await fixture.whenStable();
    const link = element.querySelector('#composer-privacy-link') as HTMLAnchorElement;
    document.body.appendChild(element);

    const modified = new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
      ctrlKey: true,
    });
    link.dispatchEvent(modified);
    expect(open).not.toHaveBeenCalled();
    expect(modified.defaultPrevented).toBe(false);

    fixture.destroy();
    const afterDestroy = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(afterDestroy);
    element.remove();
    expect(open).not.toHaveBeenCalled();
    expect(afterDestroy.defaultPrevented).toBe(false);
  });

  it('shows no inline error when blurring untouched fields (3.3-AC-02)', () => {
    const { fixture, element } = render();
    const runner = TestBed.inject(EffectRunner);
    const focusSpy = vi.spyOn(runner, 'focus');

    for (const selector of ['#composer-email', '#composer-service', '#composer-consent']) {
      element.querySelector(selector)?.dispatchEvent(new Event('blur'));
    }
    fixture.detectChanges();

    expect(element.querySelector('[aria-invalid]')).toBeNull();
    expect(element.querySelector('.composer-error')).toBeNull();
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('validates edited fields on blur without moving focus and clears error on valid edit (3.3-AC-02)', () => {
    const { fixture, element } = render();
    const runner = TestBed.inject(EffectRunner);
    const focusSpy = vi.spyOn(runner, 'focus');
    const email = element.querySelector('#composer-email') as HTMLInputElement;

    email.value = 'ana@';
    email.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.querySelector('#composer-email-error')).toBeNull();

    email.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(email.getAttribute('aria-describedby')).toBe('composer-email-hint composer-email-error');
    expect(email.classList.contains('composer-control--invalid')).toBe(true);
    const error = element.querySelector('#composer-email-error') as HTMLElement;
    expect(error.textContent?.trim()).toBe(
      'Revisa tu correo: debe tener el formato nombre@empresa.com.',
    );
    expect(error.querySelector('mat-icon[svgicon="error"], mat-icon')).not.toBeNull();
    expect(focusSpy).not.toHaveBeenCalled();

    email.value = 'ana@empresa.com';
    email.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(email.hasAttribute('aria-invalid')).toBe(false);
    expect(email.getAttribute('aria-describedby')).toBe('composer-email-hint');
    expect(element.querySelector('#composer-email-error')).toBeNull();

    // Dirty service & consent blur validation
    const service = element.querySelector('#composer-service') as HTMLSelectElement;
    const consent = element.querySelector('#composer-consent') as HTMLInputElement;
    const firstService = TestBed.inject(ContentFacade).services[0].id;

    service.value = firstService;
    service.dispatchEvent(new Event('change'));
    service.value = '';
    service.dispatchEvent(new Event('change'));
    service.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(service.getAttribute('aria-invalid')).toBe('true');
    expect(service.getAttribute('aria-describedby')).toBe('composer-service-error');
    expect(element.querySelector('#composer-service-error')?.textContent?.trim()).toBe(
      'Elige un servicio.',
    );

    consent.checked = true;
    consent.dispatchEvent(new Event('change'));
    consent.checked = false;
    consent.dispatchEvent(new Event('change'));
    consent.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(consent.getAttribute('aria-invalid')).toBe('true');
    expect(consent.getAttribute('aria-describedby')).toBe('composer-consent-error');
    expect(element.querySelector('#composer-consent-error')?.textContent?.trim()).toBe(
      'Para continuar, acepta el Aviso de privacidad.',
    );
    expect(focusSpy).not.toHaveBeenCalled();
  });

  it('flags all invalid fields on submit, focuses first invalid, announces singular/plural summary and keeps submit enabled (3.3-AC-03)', () => {
    vi.useFakeTimers();
    const { fixture, element } = render();
    document.body.appendChild(element);
    try {
      const form = element.querySelector('form') as HTMLFormElement;
      const submit = element.querySelector('button[type="submit"]') as HTMLButtonElement;
      const summary = element.querySelector('p[role="status"]') as HTMLElement;
      const email = element.querySelector('#composer-email') as HTMLInputElement;
      const service = element.querySelector('#composer-service') as HTMLSelectElement;
      const consent = element.querySelector('#composer-consent') as HTMLInputElement;

      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      fixture.detectChanges();

      expect(submit.disabled).toBe(false);
      expect(email.getAttribute('aria-invalid')).toBe('true');
      expect(service.getAttribute('aria-invalid')).toBe('true');
      expect(service.getAttribute('aria-describedby')).toBe('composer-service-error');
      expect(consent.getAttribute('aria-invalid')).toBe('true');
      expect(consent.getAttribute('aria-describedby')).toBe('composer-consent-error');
      expect(document.activeElement).toBe(email);
      expect(element.querySelector('#composer-email-error')?.textContent?.trim()).toBe(
        'Escribe tu correo electrónico.',
      );
      expect(element.querySelector('#composer-service-error')?.textContent?.trim()).toBe(
        'Elige un servicio.',
      );
      expect(element.querySelector('#composer-consent-error')?.textContent?.trim()).toBe(
        'Para continuar, acepta el Aviso de privacidad.',
      );

      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
      fixture.detectChanges();
      expect(summary.textContent?.trim()).toBe(
        'Revisa 3 campos: Tu correo electrónico, Servicio de interés, Aviso de privacidad.',
      );

      // Partial edit while still in field-error clears stale error summary
      email.value = 'ana@empresa.com';
      email.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(summary.textContent?.trim()).toBe('');

      // Fix service -> only consent remains invalid (singular summary, focus consent)
      const firstService = TestBed.inject(ContentFacade).services[0].id;
      service.value = firstService;
      service.dispatchEvent(new Event('change'));
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      fixture.detectChanges();

      expect(document.activeElement).toBe(consent);
      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
      fixture.detectChanges();
      expect(summary.textContent?.trim()).toBe('Revisa 1 campo: Aviso de privacidad.');

      // Full fix leaves field-error and clears summary
      consent.checked = true;
      consent.dispatchEvent(new Event('change'));
      fixture.detectChanges();
      expect(summary.textContent?.trim()).toBe('');
      expect(element.querySelector('[aria-invalid]')).toBeNull();
    } finally {
      element.remove();
    }
  });

  it('hands off the encoded mailto: on valid submit, swaps to post-submit and moves focus to h3 (3.3-AC-04, 3.3-AC-05)', () => {
    const { fixture, element } = render();
    document.body.appendChild(element);
    try {
      const firstService = TestBed.inject(ContentFacade).services[0];
      const email = element.querySelector('#composer-email') as HTMLInputElement;
      const service = element.querySelector('#composer-service') as HTMLSelectElement;
      const consent = element.querySelector('#composer-consent') as HTMLInputElement;
      const form = element.querySelector('form') as HTMLFormElement;

      email.value = '  ana@empresa.com  ';
      email.dispatchEvent(new Event('input'));
      service.value = firstService.id;
      service.dispatchEvent(new Event('change'));
      consent.checked = true;
      consent.dispatchEvent(new Event('change'));

      const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
      form.dispatchEvent(submitEvent);
      fixture.detectChanges();

      expect(submitEvent.defaultPrevented).toBe(true);
      expect(mailtoSpy).toHaveBeenCalledTimes(1);
      const href = mailtoSpy.mock.calls[0][0] as string;
      expect(href).toMatch(/^mailto:proyectos1@kvainstalaciones\.mx\?subject=/);
      expect(href).toContain(encodeURIComponent(`[kvainstalaciones.mx] ${firstService.name}`));
      expect(href).toContain('%0D%0A');
      expect(decodeURIComponent(href.split('&body=')[1])).toBe(
        `Hola, kVA:\r\nMe interesa: ${firstService.name}\r\nMi correo: ana@empresa.com`,
      );

      expect(element.querySelector('h2#composer-title')).not.toBeNull();
      expect(element.querySelector('button.composer-close')).not.toBeNull();
      const intro = element.querySelector('p#composer-intro') as HTMLElement;
      expect(intro).not.toBeNull();
      expect(intro.hidden).toBe(true);
      expect(element.querySelector('form')).toBeNull();

      const heading = element.querySelector('h3#composer-post-submit-heading') as HTMLElement;
      const fallback = element.querySelector('p#composer-post-submit-fallback') as HTMLElement;
      expect(heading.textContent?.trim()).toBe('Abrimos tu app de correo');
      expect(heading.getAttribute('tabindex')).toBe('-1');
      expect(heading.getAttribute('aria-describedby')).toBe('composer-post-submit-fallback');
      expect(document.activeElement).toBe(heading);
      expect(fallback.textContent?.trim()).toBe(
        'Si no se abrió tu correo, escríbenos a proyectos1@kvainstalaciones.mx',
      );
      expect(fallback.textContent).toContain(TestBed.inject(ContentFacade).site.contact.email);
      expect(fallback.querySelector('span')?.textContent).toBe('proyectos1@kvainstalaciones.mx');
    } finally {
      element.remove();
    }
  });

  it('supports Listo, Editar datos and Copiar correo (success & fallback) in post-submit (3.3-AC-05)', async () => {
    vi.useFakeTimers();
    const closeSpy = vi.spyOn(TestBed.inject(ContactCta), 'close').mockReturnValue(true);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const draft = TestBed.inject(ContactDraft);
    const firstService = TestBed.inject(ContentFacade).services[0];
    draft.setEmail('ana@empresa.com');
    draft.setServiceId(firstService.id);
    draft.setConsent(true);

    const { fixture, element } = render();
    document.body.appendChild(element);
    try {
      element
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      fixture.detectChanges();

      const copyButton = element.querySelector('button.composer-action-text') as HTMLButtonElement;
      const copyStatus = element.querySelector('.composer-copy-status') as HTMLElement;
      expect(copyButton.getAttribute('aria-label')).toBe(
        'Copiar correo proyectos1@kvainstalaciones.mx',
      );
      expect(copyStatus.getAttribute('role')).toBe('status');
      expect(copyStatus.getAttribute('aria-atomic')).toBe('true');

      // Success copy path
      copyButton.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      expect(writeText).toHaveBeenCalledExactlyOnceWith('proyectos1@kvainstalaciones.mx');
      expect(copyStatus.textContent?.trim()).toBe('');

      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
      fixture.detectChanges();
      expect(copyStatus.textContent?.trim()).toBe('Copiado');
      expect(copyStatus.querySelector('mat-icon')).not.toBeNull();

      vi.advanceTimersByTime(COPY_STATUS_HOLD_MS);
      fixture.detectChanges();
      expect(copyStatus.textContent?.trim()).toBe('');

      // Failure copy path selects only the email span
      writeText.mockRejectedValueOnce(new Error('Clipboard blocked'));
      const doc = TestBed.inject(DOCUMENT);
      copyButton.click();
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();

      expect(doc.getSelection()?.toString()).toBe('proyectos1@kvainstalaciones.mx');
      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
      fixture.detectChanges();
      expect(copyStatus.classList.contains('composer-copy-status--failed')).toBe(true);
      expect(copyStatus.textContent?.trim()).toBe(
        'No se pudo copiar. Selecciona el correo y cópialo.',
      );
      doc.getSelection()?.removeAllRanges();

      // Listo closes via ContactCta.close()
      (element.querySelector('button.composer-action-primary') as HTMLButtonElement).click();
      expect(closeSpy).toHaveBeenCalledTimes(1);

      // Editar datos restores the filled form, focuses #composer-email, and clears prior copy status
      (element.querySelector('button.composer-action-secondary') as HTMLButtonElement).click();
      fixture.detectChanges();
      const restoredEmail = element.querySelector('#composer-email') as HTMLInputElement;
      expect(restoredEmail.value).toBe('ana@empresa.com');
      expect((element.querySelector('#composer-service') as HTMLSelectElement).value).toBe(
        firstService.id,
      );
      expect((element.querySelector('#composer-consent') as HTMLInputElement).checked).toBe(true);
      expect(document.activeElement).toBe(restoredEmail);
      expect(element.querySelector('p[role="status"]')?.textContent?.trim()).toBe('');

      // Resubmit starts with clean copy status
      element
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      fixture.detectChanges();
      expect(element.querySelector('.composer-copy-status')?.textContent?.trim()).toBe('');
      expect(
        element
          .querySelector('.composer-copy-status')
          ?.classList.contains('composer-copy-status--failed'),
      ).toBe(false);
    } finally {
      element.remove();
    }
  });

  it('ignores a stale deferred copy promise after Editar datos + resubmit and cancels active timers on destroy (3.3-AC-05)', async () => {
    vi.useFakeTimers();
    let resolveFirstCopy!: () => void;
    const writeText = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            resolveFirstCopy = resolve;
          }),
      )
      .mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const draft = TestBed.inject(ContactDraft);
    draft.setEmail('ana@empresa.com');
    draft.setServiceId(TestBed.inject(ContentFacade).services[0].id);
    draft.setConsent(true);

    const { fixture, element } = render();
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    // Start first copy, then Editar datos + resubmit before first promise resolves
    (element.querySelector('button.composer-action-text') as HTMLButtonElement).click();
    (element.querySelector('button.composer-action-secondary') as HTMLButtonElement).click();
    fixture.detectChanges();
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    resolveFirstCopy();
    await Promise.resolve();
    await Promise.resolve();
    vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
    fixture.detectChanges();
    expect(element.querySelector('.composer-copy-status')?.textContent?.trim()).toBe('');

    // Start an active copy timer and destroy before delay fires -> no leaked timer or status update
    (element.querySelector('button.composer-action-text') as HTMLButtonElement).click();
    await Promise.resolve();
    await Promise.resolve();
    fixture.destroy();
    vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS + COPY_STATUS_HOLD_MS);
    expect(element.querySelector('.composer-copy-status')?.textContent?.trim()).toBe('');
  });

  it('falls back to selecting the fallback paragraph when postSubmitFallback does not include the address', async () => {
    const facade = TestBed.inject(ContentFacade);
    const formatSpy = vi.spyOn(facade, 'format').mockImplementation(((
      key: string,
      values?: unknown,
    ) => {
      if (key === 'postSubmitFallback') return 'Escríbenos directamente a nuestro correo.';
      return ContentFacade.prototype.format.call(facade, key as never, values as never);
    }) as typeof facade.format);

    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const draft = TestBed.inject(ContactDraft);
    draft.setEmail('ana@empresa.com');
    draft.setServiceId(facade.services[0].id);
    draft.setConsent(true);

    const { fixture, element } = render();
    document.body.appendChild(element);
    try {
      element
        .querySelector('form')!
        .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      fixture.detectChanges();

      (element.querySelector('button.composer-action-text') as HTMLButtonElement).click();
      await Promise.resolve();
      await Promise.resolve();

      expect(TestBed.inject(DOCUMENT).getSelection()?.toString().trim()).toBe(
        'Escríbenos directamente a nuestro correo.',
      );
      TestBed.inject(DOCUMENT).getSelection()?.removeAllRanges();
    } finally {
      formatSpy.mockRestore();
      element.remove();
    }
  });

  it('applies zero effects when contactComposer or copyAddress transition returns null and never clears global announce timers on destroy (3.3-AC-01)', async () => {
    const { fixture, element } = render();
    const runner = TestBed.inject(EffectRunner);
    const navSpy = vi.spyOn(runner, 'navigate');
    const focusSpy = vi.spyOn(runner, 'focus');
    const announceSpy = vi.spyOn(runner, 'announce');
    const copySpy = vi.spyOn(runner, 'copy').mockResolvedValue(true);
    const clearAllSpy = vi.spyOn(runner, 'clearAnnounceTimers');

    vi.spyOn(contactComposer, 'transition').mockReturnValueOnce(null);
    element
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(navSpy).not.toHaveBeenCalled();
    expect(focusSpy).not.toHaveBeenCalled();
    expect(announceSpy).not.toHaveBeenCalled();

    vi.spyOn(copyAddress, 'transition').mockReturnValueOnce(null);
    await (
      fixture.componentInstance as unknown as { onCopyAddress(): Promise<void> }
    ).onCopyAddress();
    expect(copySpy).not.toHaveBeenCalled();

    fixture.destroy();
    expect(clearAllSpy).not.toHaveBeenCalled();
  });

  describe('OVERLAY_INPUT Service pre-fill (3.4-AC-02, 3.4-AC-03)', () => {
    it('pre-fills a known serviceId in pristine state while preserving existing email and consent', () => {
      TestBed.overrideProvider(OVERLAY_INPUT, {
        useValue: { serviceId: 'puesta-en-marcha-y-validaciones' },
      });
      const services = TestBed.inject(ContentFacade).services;
      const draft = TestBed.inject(ContactDraft);
      draft.setEmail('ana@empresa.com');
      draft.setServiceId(services[0].id);
      draft.setConsent(true);

      const { element } = render();

      expect(draft.serviceId()).toBe('puesta-en-marcha-y-validaciones');
      expect((element.querySelector('#composer-service') as HTMLSelectElement).value).toBe(
        'puesta-en-marcha-y-validaciones',
      );
      expect((element.querySelector('#composer-email') as HTMLInputElement).value).toBe(
        'ana@empresa.com',
      );
      expect((element.querySelector('#composer-consent') as HTMLInputElement).checked).toBe(true);
      expect(element.querySelector('[aria-invalid]')).toBeNull();
      expect(element.querySelector('#composer-post-submit-heading')).toBeNull();
    });

    it('ignores an unknown OVERLAY_INPUT.serviceId and keeps ContactDraft untouched', () => {
      TestBed.overrideProvider(OVERLAY_INPUT, { useValue: { serviceId: 'desconocido' } });
      const services = TestBed.inject(ContentFacade).services;
      const draft = TestBed.inject(ContactDraft);
      draft.setEmail('ana@empresa.com');
      draft.setServiceId(services[1].id);
      draft.setConsent(true);

      const { element } = render();

      expect(draft.serviceId()).toBe(services[1].id);
      expect((element.querySelector('#composer-service') as HTMLSelectElement).value).toBe(
        services[1].id,
      );
    });

    it('ignores an empty OVERLAY_INPUT object and keeps ContactDraft untouched', () => {
      TestBed.overrideProvider(OVERLAY_INPUT, { useValue: {} });
      const services = TestBed.inject(ContentFacade).services;
      const draft = TestBed.inject(ContactDraft);
      draft.setServiceId(services[1].id);

      const { element } = render();

      expect(draft.serviceId()).toBe(services[1].id);
      expect((element.querySelector('#composer-service') as HTMLSelectElement).value).toBe(
        services[1].id,
      );
    });

    it('allows changing the pre-filled Service and keeps the new choice in ContactDraft', () => {
      TestBed.overrideProvider(OVERLAY_INPUT, {
        useValue: { serviceId: 'desarrollo-e-ingenieria-de-proyecto' },
      });
      const services = TestBed.inject(ContentFacade).services;
      const { element } = render();
      const select = element.querySelector('#composer-service') as HTMLSelectElement;

      expect(select.value).toBe(services[0].id);

      select.value = services[3].id;
      select.dispatchEvent(new Event('change'));
      expect(TestBed.inject(ContactDraft).serviceId()).toBe(services[3].id);
    });
  });
});
