import { DOCUMENT } from '@angular/common';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationInitStatus, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { appConfig } from '../../app.config';
import { ContactCta } from '../../core/contact/contact-cta';
import { ContactDraft } from '../../core/contact/contact-draft';
import { ContentFacade, resolveServices } from '../../core/content/content-facade';
import { services as launchServices } from '../../core/content/services.content';
import {
  ANNOUNCEMENT_DELAY_MS,
  COPY_STATUS_HOLD_MS,
  MAILTO_NAVIGATOR,
} from '../../core/effects/effects';
import { LayerController } from '../../core/layers/layers';
import { Hero } from '../hero/hero';
import { Services } from '../services/services';
import { Contact } from './contact';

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
      imports: [Contact, Hero, Services],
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

  async function renderFeature<T>(component: Type<T>): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(component);
    const element = fixture.nativeElement as HTMLElement;
    // Keep later TestBed roots from removing previously rendered feature hosts.
    element.removeAttribute('id');
    host.appendChild(element);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    flushIcons(http);
    return element;
  }

  function click(element: HTMLElement): MouseEvent {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    element.dispatchEvent(event);
    return event;
  }

  function composer(): HTMLElement {
    return doc.querySelector('app-contact-composer') as HTMLElement;
  }

  function serviceSelect(): HTMLSelectElement {
    return composer().querySelector('#composer-service') as HTMLSelectElement;
  }

  function closeComposer(): void {
    (composer().querySelector('button.composer-close') as HTMLButtonElement).click();
  }

  async function expectClosed(): Promise<void> {
    await vi.waitFor(() => expect(doc.querySelector('app-contact-composer')).toBeNull());
  }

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

  it('pre-fills from Service CTAs, preserves edits across Header reopen, stacks Privacy notice, hands off tagged mailto and keeps zero storage/network (3.4-AC-02, 3.4-AC-03)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const storageSetSpy = vi.spyOn(Storage.prototype, 'setItem');
    const services = TestBed.inject(ContentFacade).services;
    const [svc1, svc2, svc3, svc4] = services;

    host.innerHTML += services
      .map(
        (service) =>
          `<a id="service-cta-${service.id}" href="#contacto" data-contact-cta="service" data-service-id="${service.id}">Cotiza este servicio</a>`,
      )
      .join('');
    const stopListen = contactCta.listen(host);
    try {
      const clickPlain = (selector: string) => {
        const el = host.querySelector(selector) as HTMLElement;
        const ev = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
        el.dispatchEvent(ev);
        return ev;
      };
      const dialog = () => doc.querySelector('app-contact-composer') as HTMLElement;
      const email = () => dialog().querySelector('#composer-email') as HTMLInputElement;
      const service = () => dialog().querySelector('#composer-service') as HTMLSelectElement;
      const consent = () => dialog().querySelector('#composer-consent') as HTMLInputElement;
      const form = () => dialog().querySelector('form') as HTMLFormElement;

      // 1. Click Service 1 CTA -> opens with Service 1 selected, focus on #composer-email
      const ev1 = clickPlain(`#service-cta-${svc1.id}`);
      expect(ev1.defaultPrevented).toBe(true);
      TestBed.tick();
      flushIcons(http);
      expect(service().value).toBe(svc1.id);
      await vi.waitFor(() => expect(doc.activeElement).toBe(email()));

      // 2. Fill email & consent, change Service to Service 2, close -> focus returns to Service 1 CTA
      email().value = 'ana@empresa.com';
      email().dispatchEvent(new Event('input'));
      service().value = svc2.id;
      service().dispatchEvent(new Event('change'));
      consent().checked = true;
      consent().dispatchEvent(new Event('change'));

      (dialog().querySelector('button.composer-close') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(doc.querySelector('app-contact-composer')).toBeNull());
      expect(doc.activeElement).toBe(host.querySelector(`#service-cta-${svc1.id}`));

      // 3. Reopen from Header CTA -> Service 2 kept, close focuses #header-cta
      clickPlain('#header-cta');
      TestBed.tick();
      flushIcons(http);
      expect(service().value).toBe(svc2.id);
      expect(email().value).toBe('ana@empresa.com');
      expect(consent().checked).toBe(true);

      (dialog().querySelector('button.composer-close') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(doc.querySelector('app-contact-composer')).toBeNull());
      expect(doc.activeElement).toBe(host.querySelector('#header-cta'));

      // 4. Open from Service 3 CTA -> replaces Service with Service 3 keeping email & consent
      clickPlain(`#service-cta-${svc3.id}`);
      TestBed.tick();
      flushIcons(http);
      expect(service().value).toBe(svc3.id);
      expect(email().value).toBe('ana@empresa.com');
      expect(consent().checked).toBe(true);
      await vi.waitFor(() => expect(doc.activeElement).toBe(email()));

      // 5. Stack Privacy notice over pre-filled composer -> close keeps draft & Service 3 intact
      const privacyLink = dialog().querySelector('#composer-privacy-link') as HTMLAnchorElement;
      privacyLink.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }),
      );
      TestBed.tick();
      flushIcons(http);
      expect(layers.active()).toBe('privacy-notice');
      await vi.waitFor(() => expect(doc.activeElement).toBe(doc.querySelector('#privacy-body')));

      (doc.querySelector('app-privacy-dialog button.dialog-close') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(doc.querySelector('app-privacy-dialog')).toBeNull());
      expect(layers.active()).toBe('contact-composer');
      expect(doc.activeElement).toBe(privacyLink);
      expect(service().value).toBe(svc3.id);
      expect(email().value).toBe('ana@empresa.com');
      expect(consent().checked).toBe(true);

      // 6. Submit -> tagged mailto for Service 3 -> Listo closes & focuses Service 3 CTA
      form().dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      TestBed.tick();
      flushIcons(http);
      expect(mailtoSpy).toHaveBeenCalledTimes(1);
      expect(mailtoSpy.mock.calls[0][0]).toBe(
        `mailto:proyectos1@kvainstalaciones.mx?subject=${encodeURIComponent(
          `[kvainstalaciones.mx] ${svc3.name}`,
        )}&body=${encodeURIComponent(
          `Hola, kVA:\r\nMe interesa: ${svc3.name}\r\nMi correo: ana@empresa.com`,
        )}`,
      );

      (dialog().querySelector('button.composer-action-primary') as HTMLButtonElement).click();
      await vi.waitFor(() => expect(doc.querySelector('app-contact-composer')).toBeNull());
      expect(doc.activeElement).toBe(host.querySelector(`#service-cta-${svc3.id}`));

      // 7. Reopen after post-submit from Service 4 CTA -> pristine filled form (never post-submit)
      clickPlain(`#service-cta-${svc4.id}`);
      TestBed.tick();
      flushIcons(http);
      expect(dialog().querySelector('#composer-post-submit-heading')).toBeNull();
      expect(service().value).toBe(svc4.id);
      expect(email().value).toBe('ana@empresa.com');
      expect(consent().checked).toBe(true);

      // Close via browser Back -> focuses Service 4 CTA
      doc.defaultView?.dispatchEvent(new PopStateEvent('popstate'));
      await vi.waitFor(() => expect(doc.querySelector('app-contact-composer')).toBeNull());
      expect(doc.activeElement).toBe(host.querySelector(`#service-cta-${svc4.id}`));

      // 8. Refused open while another overlay is active never mutates ContactDraft
      expect(layers.open('privacy-notice')).toBe(true);
      TestBed.tick();
      flushIcons(http);
      expect(contactCta.requestServicePrefill(svc1.id)).toBe(false);
      expect(TestBed.inject(ContactDraft).serviceId()).toBe(svc4.id);
      layers.close('privacy-notice');
      await vi.waitFor(() => expect(doc.querySelector('app-privacy-dialog')).toBeNull());

      // 9. NFR4: zero network, storage, or cookies
      http.verify();
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(storageSetSpy).not.toHaveBeenCalled();
      expect(localStorage.length).toBe(0);
      expect(sessionStorage.length).toBe(0);
      expect(doc.cookie).toBe('');
    } finally {
      stopListen();
    }
  });

  it('opens the composer from the actual Services CTA for a content-only fifth Service (3.4-AC-02, NFR5)', async () => {
    const fifth = {
      id: 'mantenimiento-industrial',
      name: 'Mantenimiento industrial',
      description: 'Servicio adicional',
      order: 5,
      subServices: [],
    };
    const content = TestBed.inject(ContentFacade);
    const original = content.services;
    Object.defineProperty(content, 'services', {
      value: resolveServices([...launchServices, fifth]),
    });
    try {
      const services = await renderFeature(Services);
      const card = services.querySelector('article[data-service-id="mantenimiento-industrial"]');
      const cta = card?.querySelector<HTMLAnchorElement>('a.service-cta') as HTMLAnchorElement;

      expect(services.querySelectorAll('article.service-card')).toHaveLength(5);
      expect(cta.id).toBe('service-cta-mantenimiento-industrial');
      expect(cta.dataset['serviceId']).toBe(fifth.id);
      expect(click(cta).defaultPrevented).toBe(true);
      TestBed.tick();
      flushIcons(http);

      expect(serviceSelect().value).toBe(fifth.id);
      expect(serviceSelect().selectedOptions[0].textContent?.trim()).toBe(fifth.name);
      await vi.waitFor(() => expect(doc.activeElement?.id).toBe('composer-email'));
      closeComposer();
      await expectClosed();
      expect(doc.activeElement).toBe(cta);
    } finally {
      Object.defineProperty(content, 'services', { value: original });
    }
  });

  it('preserves an edited Service when reopening from the actual Hero and Contact CTAs (3.4-AC-03)', async () => {
    host.replaceChildren();
    const services = await renderFeature(Services);
    const hero = await renderFeature(Hero);
    const contact = await renderFeature(Contact);
    const [origin, edited] = TestBed.inject(ContentFacade).services;
    const serviceCta = services.querySelector<HTMLAnchorElement>(`#service-cta-${origin.id}`)!;
    const heroCta = hero.querySelector<HTMLAnchorElement>('#hero-cta')!;
    const contactCta = contact.querySelector<HTMLAnchorElement>('#contact-cta')!;

    expect(doc.getElementById(serviceCta.id)).toBe(serviceCta);
    serviceCta.focus();
    expect(doc.activeElement).toBe(serviceCta);
    expect(click(serviceCta).defaultPrevented).toBe(true);
    TestBed.tick();
    flushIcons(http);
    expect(serviceSelect().value).toBe(origin.id);
    await vi.waitFor(() => expect(doc.activeElement?.id).toBe('composer-email'));
    serviceSelect().value = edited.id;
    serviceSelect().dispatchEvent(new Event('change'));
    closeComposer();
    await expectClosed();
    await vi.waitFor(() => expect(doc.activeElement?.id).toBe(serviceCta.id));

    for (const cta of [heroCta, contactCta]) {
      expect(click(cta).defaultPrevented).toBe(true);
      TestBed.tick();
      flushIcons(http);
      expect(serviceSelect().value).toBe(edited.id);
      await vi.waitFor(() => expect(doc.activeElement?.id).toBe('composer-email'));
      closeComposer();
      await expectClosed();
      await vi.waitFor(() => expect(doc.activeElement?.id).toBe(cta.id));
    }
  });

  it('restores the actual Service invoker focus on Esc and scrim after a Service edit (3.4-AC-02)', async () => {
    const services = await renderFeature(Services);
    const [origin, edited] = TestBed.inject(ContentFacade).services;
    const cta = services.querySelector<HTMLAnchorElement>(`#service-cta-${origin.id}`)!;

    for (const dismiss of ['escape', 'scrim']) {
      expect(click(cta).defaultPrevented).toBe(true);
      TestBed.tick();
      flushIcons(http);
      expect(serviceSelect().value).toBe(origin.id);
      await vi.waitFor(() => expect(doc.activeElement?.id).toBe('composer-email'));
      serviceSelect().value = edited.id;
      serviceSelect().dispatchEvent(new Event('change'));

      if (dismiss === 'escape') {
        doc.activeElement?.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
        );
      } else {
        (doc.querySelector('.cdk-overlay-backdrop') as HTMLElement).click();
      }

      await expectClosed();
      expect(doc.activeElement).toBe(cta);
      expect(TestBed.inject(ContactDraft).serviceId()).toBe(edited.id);
    }
  });
});
