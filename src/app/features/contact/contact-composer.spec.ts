import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { appConfig } from '../../app.config';
import { ContactCta } from '../../core/contact/contact-cta';
import { ContactDraft } from '../../core/contact/contact-draft';
import { PrivacyNoticeCta } from '../../core/contact/privacy-notice-cta';
import { ContentFacade } from '../../core/content/content-facade';
import { ContactComposer } from './contact-composer';

function render() {
  const fixture = TestBed.createComponent(ContactComposer);
  fixture.detectChanges();
  return { fixture, element: fixture.nativeElement as HTMLElement };
}

describe('ContactComposer shell (3.1-AC-03, AC-04)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContactComposer],
      providers: [...appConfig.providers, provideHttpClientTesting()],
    }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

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

  it('renders a labelled email field with the hint and the right input hints', () => {
    const { element } = render();
    const input = element.querySelector('input#composer-email') as HTMLInputElement;
    const label = element.querySelector('label[for="composer-email"]') as HTMLElement;

    expect(label.textContent?.trim()).toBe('Tu correo electrónico');
    expect(input.type).toBe('email');
    expect(input.getAttribute('autocomplete')).toBe('email');
    expect(input.getAttribute('inputmode')).toBe('email');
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

  it('renders the consent checkbox with its label and no submit yet', () => {
    const { element } = render();
    const checkbox = element.querySelector('input#composer-consent') as HTMLInputElement;

    expect(checkbox.type).toBe('checkbox');
    expect(element.querySelector('label[for="composer-consent"]')?.textContent?.trim()).toBe(
      'He leído y acepto el Aviso de privacidad.',
    );
    expect(element.querySelector('[type="submit"]')).toBeNull();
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

  it('reopens showing the earlier choice and nothing pre-selected when none', () => {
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
  });

  it('shows the empty option for an unknown stored id', () => {
    TestBed.inject(ContactDraft).setServiceId('ya-no-existe');

    const { element } = render();

    expect((element.querySelector('#composer-service') as HTMLSelectElement).value).toBe('');
  });

  it('keeps the select value in sync with live draft serviceId updates after user selection', () => {
    const draft = TestBed.inject(ContactDraft);
    const [first, second] = TestBed.inject(ContentFacade).services.map((service) => service.id);
    const { fixture, element } = render();
    const select = element.querySelector('#composer-service') as HTMLSelectElement;

    select.value = first;
    select.dispatchEvent(new Event('change'));
    expect(draft.serviceId()).toBe(first);

    draft.setServiceId(second);
    fixture.detectChanges();
    expect(select.value).toBe(second);

    draft.setServiceId('');
    fixture.detectChanges();
    expect(select.value).toBe('');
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
});
