import { DOCUMENT } from '@angular/common';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationInitStatus } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { appConfig } from '../../app.config';
import { ContactCta } from '../../core/contact/contact-cta';
import { ContactDraft } from '../../core/contact/contact-draft';
import { ContentFacade } from '../../core/content/content-facade';
import {
  ANNOUNCEMENT_DELAY_MS,
  COPY_STATUS_HOLD_MS,
  MAILTO_NAVIGATOR,
} from '../../core/effects/effects';
import { LayerController } from '../../core/layers/layers';

function flushIcons(http: HttpTestingController): void {
  for (const request of http.match((req) => req.url.startsWith('media/icons/'))) {
    if (request.cancelled) continue;
    const file = request.request.url.replace(/^.*media\/icons\//, 'public/media/icons/');
    request.flush(readFileSync(file, 'utf8'));
  }
}

describe('ContactComposer real-provider flow and NFR4 privacy (3.3-AC-02..06)', () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  let mailtoSpy: ReturnType<typeof vi.fn>;
  let host: HTMLElement;
  let http: HttpTestingController;
  let contactCta: ContactCta;
  let layers: LayerController;
  let doc: Document;

  beforeEach(async () => {
    mailtoSpy = vi.fn();
    localStorage.clear();
    sessionStorage.clear();

    await TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: MAILTO_NAVIGATOR, useValue: mailtoSpy },
      ],
    }).compileComponents();

    await TestBed.inject(ApplicationInitStatus).donePromise;
    http = TestBed.inject(HttpTestingController);
    contactCta = TestBed.inject(ContactCta);
    layers = TestBed.inject(LayerController);
    doc = TestBed.inject(DOCUMENT);

    host = doc.createElement('div');
    host.innerHTML = `
      <a id="hero-cta" href="#contacto" data-contact-cta="hero">Cotiza tu proyecto</a>
      <a id="header-cta" href="#contacto" data-contact-cta="header">Cotiza tu proyecto</a>
    `;
    doc.body.appendChild(host);
  });

  afterEach(() => {
    layers.ngOnDestroy();
    contactCta.ngOnDestroy();
    TestBed.tick();
    doc.querySelector('.cdk-overlay-container')?.replaceChildren();
    host.remove();
    doc.defaultView?.history.replaceState(null, '', '/');
    doc.getSelection()?.removeAllRanges();
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard);
    } else {
      delete (navigator as { clipboard?: unknown }).clipboard;
    }
    localStorage.clear();
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('runs pristine -> blur -> invalid submit -> valid mailto -> post-submit actions -> privacy stack -> Listo -> reopen with zero storage or network transmission', async () => {
    vi.useFakeTimers();
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const storageSetSpy = vi.spyOn(Storage.prototype, 'setItem');
    const pushStateSpy = vi.spyOn(window.history, 'pushState');
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const services = TestBed.inject(ContentFacade).services;
    const chosen = services[1];

    // 1. Open composer from Hero CTA
    expect(contactCta.request('hero')).toBe(true);
    TestBed.tick();
    flushIcons(http);

    const dialog = () => doc.querySelector('app-contact-composer') as HTMLElement;
    const email = () => dialog().querySelector('#composer-email') as HTMLInputElement;
    const service = () => dialog().querySelector('#composer-service') as HTMLSelectElement;
    const consent = () => dialog().querySelector('#composer-consent') as HTMLInputElement;
    const form = () => dialog().querySelector('form') as HTMLFormElement;
    const summary = () => dialog().querySelector('p[role="status"]') as HTMLElement;

    expect(dialog()).not.toBeNull();
    expect(dialog().querySelector('[aria-invalid]')).toBeNull();

    // 2. Blur untouched fields -> no errors
    email().dispatchEvent(new Event('blur'));
    service().dispatchEvent(new Event('blur'));
    consent().dispatchEvent(new Event('blur'));
    expect(dialog().querySelector('[aria-invalid]')).toBeNull();

    // 3. Edit invalid email & blur -> inline error without moving focus
    email().value = 'ana@';
    email().dispatchEvent(new Event('input'));
    service().focus();
    email().dispatchEvent(new Event('blur'));
    TestBed.tick();
    expect(email().getAttribute('aria-invalid')).toBe('true');
    expect(email().getAttribute('aria-describedby')).toBe(
      'composer-email-hint composer-email-error',
    );
    expect(doc.activeElement).toBe(service());

    // 4. Invalid submit -> all 3 flagged, focus first invalid, announce plural summary
    form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    TestBed.tick();
    expect(doc.activeElement).toBe(email());
    expect(service().getAttribute('aria-invalid')).toBe('true');
    expect(consent().getAttribute('aria-invalid')).toBe('true');
    vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
    TestBed.tick();
    expect(summary().textContent?.trim()).toBe(
      'Revisa 3 campos: Tu correo electrónico, Servicio de interés, Aviso de privacidad.',
    );

    // 5. Partial edit clears stale summary, then valid submit -> encoded %0D%0A mailto:, no extra history push, swaps to post-submit
    pushStateSpy.mockClear();
    email().value = '  ana@empresa.com  ';
    email().dispatchEvent(new Event('input'));
    TestBed.tick();
    expect(summary().textContent?.trim()).toBe('');
    service().value = chosen.id;
    service().dispatchEvent(new Event('change'));
    consent().checked = true;
    consent().dispatchEvent(new Event('change'));
    form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    TestBed.tick();
    flushIcons(http);

    expect(pushStateSpy).not.toHaveBeenCalled();
    expect(mailtoSpy).toHaveBeenCalledTimes(1);
    const href = mailtoSpy.mock.calls[0][0] as string;
    expect(href).toBe(
      `mailto:proyectos1@kvainstalaciones.mx?subject=${encodeURIComponent(
        `[kvainstalaciones.mx] ${chosen.name}`,
      )}&body=${encodeURIComponent(
        `Hola, kVA:\r\nMe interesa: ${chosen.name}\r\nMi correo: ana@empresa.com`,
      )}`,
    );
    const heading = dialog().querySelector('#composer-post-submit-heading') as HTMLElement;
    expect(heading).not.toBeNull();
    expect(doc.activeElement).toBe(heading);

    // 6. Post-submit Copiar correo (success + failure fallback)
    const copyButton = dialog().querySelector('button.composer-action-text') as HTMLButtonElement;
    const copyStatus = dialog().querySelector('.composer-copy-status') as HTMLElement;
    copyButton.click();
    await Promise.resolve();
    await Promise.resolve();
    vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
    TestBed.tick();
    flushIcons(http);
    expect(copyStatus.textContent?.trim()).toBe('Copiado');
    vi.advanceTimersByTime(COPY_STATUS_HOLD_MS);
    TestBed.tick();
    expect(copyStatus.textContent?.trim()).toBe('');

    writeText.mockRejectedValueOnce(new Error('denied'));
    copyButton.click();
    await Promise.resolve();
    await Promise.resolve();
    vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
    TestBed.tick();
    expect(doc.getSelection()?.toString()).toBe('proyectos1@kvainstalaciones.mx');
    expect(copyStatus.textContent?.trim()).toBe(
      'No se pudo copiar. Selecciona el correo y cópialo.',
    );

    // 7. Post-submit Editar datos restores form, focuses #composer-email, and Privacy notice still stacks
    (dialog().querySelector('button.composer-action-secondary') as HTMLButtonElement).click();
    TestBed.tick();
    expect(doc.activeElement).toBe(email());
    expect(email().value).toBe('ana@empresa.com');
    expect(service().value).toBe(chosen.id);
    expect(consent().checked).toBe(true);

    const privacyLink = dialog().querySelector('#composer-privacy-link') as HTMLAnchorElement;
    const privacyClick = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    privacyLink.dispatchEvent(privacyClick);
    TestBed.tick();
    flushIcons(http);
    expect(privacyClick.defaultPrevented).toBe(true);
    expect(layers.active()).toBe('privacy-notice');
    expect(doc.querySelector('app-privacy-dialog')).not.toBeNull();

    // Close stacked Privacy notice -> returns focus to privacy link, draft intact
    (doc.querySelector('app-privacy-dialog button.dialog-close') as HTMLButtonElement).click();
    vi.advanceTimersByTime(0);
    TestBed.tick();
    expect(layers.active()).toBe('contact-composer');
    expect(doc.querySelector('app-privacy-dialog')).toBeNull();
    expect(doc.activeElement).toBe(privacyLink);

    // 8. Submit again then click Listo -> closes and restores focus to #hero-cta
    form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    TestBed.tick();
    expect(mailtoSpy).toHaveBeenCalledTimes(2);
    (dialog().querySelector('button.composer-action-primary') as HTMLButtonElement).click();
    vi.advanceTimersByTime(0);
    TestBed.tick();
    expect(layers.active()).toBeNull();
    expect(doc.querySelector('app-contact-composer')).toBeNull();
    expect(doc.activeElement).toBe(host.querySelector('#hero-cta'));

    // 9. Reopen composer -> shows filled form (never post-submit) with in-memory draft intact
    expect(contactCta.request('header')).toBe(true);
    TestBed.tick();
    flushIcons(http);
    expect(doc.querySelectorAll('app-contact-composer')).toHaveLength(1);
    expect(dialog().querySelector('#composer-post-submit-heading')).toBeNull();
    expect(email().value).toBe('ana@empresa.com');
    expect(service().value).toBe(chosen.id);
    expect(consent().checked).toBe(true);
    expect(TestBed.inject(ContactDraft).email()).toBe('ana@empresa.com');

    // 10. NFR4: zero network transmission, cookies, localStorage, or sessionStorage
    http.verify();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(storageSetSpy).not.toHaveBeenCalled();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    expect(doc.cookie).toBe('');
  });
});
