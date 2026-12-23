import { DOCUMENT } from '@angular/common';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { appConfig } from '../../app.config';
import { ContactCta } from '../../core/contact/contact-cta';
import { ContactDraft } from '../../core/contact/contact-draft';
import { ContentFacade } from '../../core/content/content-facade';
import { LayerController } from '../../core/layers/layers';
import { Footer } from '../footer/footer';

describe('Privacy notice flow on the real providers (3.2-AC-02, AC-03)', () => {
  let doc: Document;
  let win: Window;
  let layers: LayerController;
  let footerHost: HTMLElement;

  const active = () => doc.activeElement?.id;
  const dialogs = () => doc.querySelectorAll('.cdk-overlay-container [role="dialog"]');
  const click = (element: Element) =>
    element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  const overlayNodes = () =>
    Array.from(doc.querySelector('.cdk-overlay-container')?.children ?? []);
  const cerrar = () =>
    Array.from(
      doc.querySelectorAll<HTMLButtonElement>('.cdk-overlay-container button.dialog-close'),
    )[0];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Footer],
      providers: [...appConfig.providers, provideHttpClientTesting()],
    }).compileComponents();
    doc = TestBed.inject(DOCUMENT);
    win = doc.defaultView as Window;
    win.history.replaceState(null, '', '/');
    layers = TestBed.inject(LayerController);
    const fixture = TestBed.createComponent(Footer);
    footerHost = fixture.nativeElement as HTMLElement;
    doc.body.appendChild(footerHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    layers.ngOnDestroy();
    TestBed.tick();
    doc.querySelector('.cdk-overlay-container')?.replaceChildren();
    footerHost.remove();
    win.history.replaceState(null, '', '/');
  });

  const footerLink = () => footerHost.querySelector('#footer-privacy-link') as HTMLElement;
  const openFromFooter = async () => {
    footerLink().focus();
    click(footerLink());
    TestBed.tick();
    await vi.waitFor(() => expect(active()).toBe('privacy-body'));
    expect(dialogs()).toHaveLength(1);
  };

  it('opens from the enhanced footer link and returns focus to it on Cerrar', async () => {
    await openFromFooter();

    cerrar().click();

    await vi.waitFor(() => expect(dialogs()).toHaveLength(0));
    expect(active()).toBe('footer-privacy-link');
  });

  it('returns focus to the footer link on Esc', async () => {
    await openFromFooter();

    doc.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );

    await vi.waitFor(() => expect(dialogs()).toHaveLength(0));
    expect(active()).toBe('footer-privacy-link');
  });

  it('returns focus to the footer link on a scrim click', async () => {
    await openFromFooter();

    (doc.querySelector('.cdk-overlay-backdrop') as HTMLElement).click();

    await vi.waitFor(() => expect(dialogs()).toHaveLength(0));
    expect(active()).toBe('footer-privacy-link');
  });

  describe('over the composer', () => {
    const draftValues = () => {
      const draft = TestBed.inject(ContactDraft);
      return [draft.email(), draft.serviceId(), draft.consent()];
    };
    let expected: unknown[];
    let composerNodes: Element[];

    beforeEach(async () => {
      const draft = TestBed.inject(ContactDraft);
      draft.setEmail('ana@empresa.com');
      draft.setServiceId(TestBed.inject(ContentFacade).services[1].id);
      draft.setConsent(true);
      expected = draftValues();
      expect(TestBed.inject(ContactCta).request('hero')).toBe(true);
      TestBed.tick();
      await vi.waitFor(() => expect(active()).toBe('composer-email'));
      composerNodes = overlayNodes();
      const link = doc.querySelector('#composer-privacy-link') as HTMLElement;
      link.focus();
      click(link);
      TestBed.tick();
      await vi.waitFor(() => expect(active()).toBe('privacy-body'));
      expect(dialogs()).toHaveLength(2);
      expect(composerNodes.length).toBeGreaterThan(0);
      for (const node of composerNodes) expect(node.hasAttribute('inert')).toBe(true);
      for (const node of overlayNodes().filter((n) => !composerNodes.includes(n))) {
        expect(node.hasAttribute('inert')).toBe(false);
      }
    });

    const expectComposerOnly = async () => {
      await vi.waitFor(() => expect(dialogs()).toHaveLength(1));
      expect(active()).toBe('composer-privacy-link');
      expect(doc.querySelector('#composer-email')).not.toBeNull();
      expect(doc.querySelector('#privacy-body')).toBeNull();
      expect(overlayNodes().some((node) => node.hasAttribute('inert'))).toBe(false);
      expect(doc.querySelector('[inert] #composer-email')).toBeNull();
      expect(draftValues()).toEqual(expected);
    };

    it('returns focus to the composer link on Cerrar and keeps the composer and draft', async () => {
      cerrar().click();

      await expectComposerOnly();
    });

    it('returns focus to the composer link on Back and keeps the composer and draft', async () => {
      win.history.back();

      await expectComposerOnly();
    });

    it('returns focus to the composer link on Esc and still lets the composer close afterward', async () => {
      doc.body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );

      await expectComposerOnly();

      expect(TestBed.inject(ContactCta).close()).toBe(true);
      await vi.waitFor(() => expect(dialogs()).toHaveLength(0));
    });

    it('returns focus to the composer link on a top scrim click and keeps the composer and draft', async () => {
      const backdrops = Array.from(doc.querySelectorAll<HTMLElement>('.cdk-overlay-backdrop'));
      backdrops.at(-1)?.click();

      await expectComposerOnly();
    });
  });
});
