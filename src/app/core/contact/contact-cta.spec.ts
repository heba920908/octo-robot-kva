import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { serviceCtaPrefill } from '../../behaviors/service-cta-prefill.behavior';
import { ContactComposer } from '../../features/contact/contact-composer';
import { PrivacyDialog } from '../../features/privacy/privacy-dialog';
import { ContentFacade } from '../content/content-facade';
import { EffectRunner } from '../effects/effects';
import { LayerController } from '../layers/layers';
import { OVERLAY_COMPONENTS } from '../layers/overlay-components';
import { MobileMenu } from '../navigation/mobile-menu';
import { ContactCta } from './contact-cta';
import { ContactDraft } from './contact-draft';

function click(init: MouseEventInit = {}): MouseEvent {
  return new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
}

describe('ContactCta adapter (3.1-AC-02, AC-03)', () => {
  let adapter: ContactCta;
  let layers: LayerController;
  let menu: MobileMenu;
  let host: HTMLElement;
  let stop: () => void;
  let layerResult: boolean;
  const calls: string[] = [];
  const cta = (source: string) => host.querySelector(`[data-contact-cta="${source}"]`) as Element;

  beforeEach(() => {
    calls.length = 0;
    layerResult = true;
    TestBed.overrideProvider(ContentFacade, {
      useFactory: () =>
        Object.assign(new ContentFacade(), { visibleSections: ['hero', 'contacto'] }),
    });

    adapter = TestBed.inject(ContactCta);
    layers = TestBed.inject(LayerController);
    menu = TestBed.inject(MobileMenu);
    const runner = TestBed.inject(EffectRunner);
    vi.spyOn(runner, 'layer').mockImplementation((effect) => {
      const input =
        effect.action !== 'close' && effect.input?.serviceId ? `:${effect.input.serviceId}` : '';
      calls.push(`layer:${effect.action}:${effect.overlay}${input}`);
      return layerResult;
    });
    vi.spyOn(runner, 'focus').mockImplementation((effect) => {
      calls.push(`focus:${effect.target}`);
      return true;
    });
    host = document.createElement('div');
    host.innerHTML = `
      <a href="#contacto" data-contact-cta="header"><span id="inner">x</span></a>
      <a href="#contacto" data-contact-cta="header-sheet"></a>
      <a href="#contacto" data-contact-cta="hero"></a>
      <a href="mailto:a@b.mx" data-contact-cta="contact-section"></a>
      <a href="#contacto" data-contact-cta="bogus"></a>
      <a href="#contacto"></a>
      <a id="service-cta-instalaciones" href="#contacto" data-contact-cta="service" data-service-id="instalaciones"><span id="service-inner">y</span></a>
      <a id="service-cta-datos" href="#contacto" data-contact-cta="service" data-service-id="servicios-de-datos"></a>
      <a href="#contacto" data-contact-cta="service" data-service-id="desconocido"></a>
      <a href="#contacto" data-contact-cta="service"></a>`;
    document.body.appendChild(host);
    stop = adapter.listen(host);
  });

  afterEach(() => {
    stop();
    host.remove();
    vi.restoreAllMocks();
  });

  it.each(['header', 'header-sheet', 'hero', 'contact-section'])(
    'opens the composer once from a plain click on the %s CTA and prevents the anchor',
    (source) => {
      const event = click();

      cta(source).dispatchEvent(event);

      expect(calls).toEqual(['layer:open:contact-composer']);
      expect(event.defaultPrevented).toBe(true);
    },
  );

  it('opens from a click on a child of the CTA', () => {
    host.querySelector('#inner')?.dispatchEvent(click());

    expect(calls).toEqual(['layer:open:contact-composer']);
  });

  it.each([
    ['ctrl', { ctrlKey: true }],
    ['meta', { metaKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
    ['middle button', { button: 1 }],
  ])('leaves a %s click to the native anchor', (_name, init) => {
    const event = click(init);

    cta('hero').dispatchEvent(event);

    expect(calls).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  it('ignores clicks on unknown sources, untagged links and an already prevented click', () => {
    cta('bogus').dispatchEvent(click());
    host.querySelectorAll('a')[5].dispatchEvent(click());
    const prevented = click();
    prevented.preventDefault();
    cta('hero').dispatchEvent(prevented);

    expect(calls).toEqual([]);
  });

  it('applies nothing for open while open and keeps the native click for that second click', () => {
    cta('header').dispatchEvent(click());
    calls.length = 0;
    const second = click();

    cta('hero').dispatchEvent(second);

    expect(calls).toEqual([]);
    expect(second.defaultPrevented).toBe(false);
  });

  it('closes with Cerrar: layer close then focus on the invoker, once', () => {
    cta('hero').dispatchEvent(click());
    calls.length = 0;

    expect(adapter.close()).toBe(true);
    expect(adapter.close()).toBe(false);

    expect(calls).toEqual(['layer:close:contact-composer', 'focus:hero-cta']);
  });

  it('closes on Esc and scrim dismissals, with focus on the invoker', () => {
    const dismiss = (reason: 'escape' | 'scrim', selectOpen = false) => {
      (
        layers as unknown as { dismissHandlers: Set<(...args: unknown[]) => void> }
      ).dismissHandlers.forEach((handler) => handler('contact-composer', reason, selectOpen));
    };
    cta('header').dispatchEvent(click());
    calls.length = 0;

    dismiss('escape', true);
    expect(calls).toEqual([]);

    dismiss('escape');
    expect(calls).toEqual(['layer:close:contact-composer', 'focus:header-cta']);

    calls.length = 0;
    cta('contact-section').dispatchEvent(click());
    calls.length = 0;
    dismiss('scrim');
    expect(calls).toEqual(['layer:close:contact-composer', 'focus:contact-cta']);
  });

  it('browser Back only restores focus (the entry is already consumed)', () => {
    cta('header-sheet').dispatchEvent(click());
    calls.length = 0;

    (layers as unknown as { backHandlers: Set<(overlay: string) => void> }).backHandlers.forEach(
      (handler) => handler('contact-composer'),
    );
    expect(calls).toEqual(['focus:menu-toggle']);

    (layers as unknown as { backHandlers: Set<(overlay: string) => void> }).backHandlers.forEach(
      (handler) => handler('mobile-menu'),
    );
    expect(calls).toEqual(['focus:menu-toggle']);
  });

  it('closes the Mobile menu first, then opens the composer', () => {
    menu.dispatch({ type: 'open' });
    calls.length = 0;
    vi.spyOn(layers, 'active').mockReturnValue(null);

    cta('header-sheet').dispatchEvent(click());

    expect(calls).toEqual(['layer:close:mobile-menu', 'layer:open:contact-composer']);
    expect(menu.open()).toBe(false);
  });

  it('opens nothing when the menu failed to close', () => {
    menu.dispatch({ type: 'open' });
    calls.length = 0;
    vi.spyOn(layers, 'active').mockReturnValue('mobile-menu');
    const event = click();

    cta('header').dispatchEvent(event);

    expect(calls).toEqual(['layer:close:mobile-menu']);
    expect(event.defaultPrevented).toBe(false);
  });

  it('forgets an open request the layer refused', () => {
    layerResult = false;
    const refused = click();
    cta('hero').dispatchEvent(refused);
    expect(refused.defaultPrevented).toBe(false);
    expect(adapter.request('hero')).toBe(false);
    layerResult = true;
    calls.length = 0;

    expect(adapter.dispatch({ type: 'open', source: 'hero' })).toBe(true);
    expect(calls).toEqual(['layer:open:contact-composer']);
  });

  it('reopens after the layer was closed from outside (back handlers notified)', () => {
    expect(adapter.request('hero')).toBe(true);
    (layers as unknown as { backHandlers: Set<(overlay: string) => void> }).backHandlers.forEach(
      (handler) => handler('contact-composer'),
    );
    calls.length = 0;

    expect(adapter.request('hero')).toBe(true);
    expect(calls).toEqual(['layer:open:contact-composer']);
  });

  it('keeps open state and skips focus when the layer refuses a close (e.g. stacked notice)', () => {
    expect(adapter.request('hero')).toBe(true);
    calls.length = 0;
    layerResult = false;

    expect(adapter.close()).toBe(false);
    expect(calls).toEqual(['layer:close:contact-composer']);

    layerResult = true;
    calls.length = 0;
    expect(adapter.close()).toBe(true);
    expect(calls).toEqual(['layer:close:contact-composer', 'focus:hero-cta']);
  });

  it('stops listening after the returned function runs', () => {
    stop();

    cta('hero').dispatchEvent(click());

    expect(calls).toEqual([]);
  });

  describe('service-cta-prefill coordination (3.4-AC-01, 3.4-AC-02)', () => {
    const serviceCta = (id: string) =>
      host.querySelector(`[data-contact-cta="service"][data-service-id="${id}"]`) as Element;
    const dismiss = (reason: 'escape' | 'scrim', selectOpen = false) => {
      (
        layers as unknown as { dismissHandlers: Set<(...args: unknown[]) => void> }
      ).dismissHandlers.forEach((handler) => handler('contact-composer', reason, selectOpen));
    };
    const triggerBack = (overlay = 'contact-composer') => {
      (layers as unknown as { backHandlers: Set<(overlay: string) => void> }).backHandlers.forEach(
        (handler) => handler(overlay),
      );
    };

    it('opens the composer with typed serviceId input once from a plain click and prevents the anchor', () => {
      const transition = vi.spyOn(serviceCtaPrefill, 'transition');
      const event = click();

      serviceCta('instalaciones').dispatchEvent(event);

      expect(transition).toHaveBeenCalledTimes(1);
      expect(calls).toEqual(['layer:open:contact-composer:instalaciones']);
      expect(event.defaultPrevented).toBe(true);
    });

    it('opens from a click on a child element inside a Service CTA', () => {
      host.querySelector('#service-inner')?.dispatchEvent(click());

      expect(calls).toEqual(['layer:open:contact-composer:instalaciones']);
    });

    it.each([
      ['ctrl', { ctrlKey: true }],
      ['meta', { metaKey: true }],
      ['shift', { shiftKey: true }],
      ['alt', { altKey: true }],
      ['middle button', { button: 1 }],
    ])('leaves a %s click on a Service CTA to the native #contacto anchor', (_name, init) => {
      const event = click(init);

      serviceCta('instalaciones').dispatchEvent(event);

      expect(calls).toEqual([]);
      expect(event.defaultPrevented).toBe(false);
    });

    it('applies nothing and leaves native #contacto for unknown or missing data-service-id', () => {
      const unknownEvent = click();
      serviceCta('desconocido').dispatchEvent(unknownEvent);

      const missingIdCta = host.querySelector(
        '[data-contact-cta="service"]:not([data-service-id])',
      ) as Element;
      const missingEvent = click();
      missingIdCta.dispatchEvent(missingEvent);

      expect(calls).toEqual([]);
      expect(unknownEvent.defaultPrevented).toBe(false);
      expect(missingEvent.defaultPrevented).toBe(false);
    });

    it('routes close(), Esc, scrim and Back to service-cta-prefill and restores focus to #service-cta-<id>', () => {
      serviceCta('instalaciones').dispatchEvent(click());
      calls.length = 0;

      expect(adapter.close()).toBe(true);
      expect(adapter.close()).toBe(false);
      expect(calls).toEqual(['layer:close:contact-composer', 'focus:service-cta-instalaciones']);

      calls.length = 0;
      serviceCta('instalaciones').dispatchEvent(click());
      calls.length = 0;
      dismiss('escape', true);
      expect(calls).toEqual([]);
      dismiss('escape', false);
      expect(calls).toEqual(['layer:close:contact-composer', 'focus:service-cta-instalaciones']);

      calls.length = 0;
      serviceCta('servicios-de-datos').dispatchEvent(click());
      calls.length = 0;
      dismiss('scrim');
      expect(calls).toEqual([
        'layer:close:contact-composer',
        'focus:service-cta-servicios-de-datos',
      ]);

      calls.length = 0;
      serviceCta('servicios-de-datos').dispatchEvent(click());
      calls.length = 0;
      triggerBack('contact-composer');
      expect(calls).toEqual(['focus:service-cta-servicios-de-datos']);
    });

    it('blocks cross-model open while open and restores standard Header focus after Service close', () => {
      serviceCta('instalaciones').dispatchEvent(click());
      calls.length = 0;

      const headerWhileOpen = click();
      cta('header').dispatchEvent(headerWhileOpen);
      expect(calls).toEqual([]);
      expect(headerWhileOpen.defaultPrevented).toBe(false);

      adapter.close();
      calls.length = 0;

      cta('header').dispatchEvent(click());
      const serviceWhileOpen = click();
      serviceCta('instalaciones').dispatchEvent(serviceWhileOpen);
      expect(serviceWhileOpen.defaultPrevented).toBe(false);
      expect(calls).toEqual(['layer:open:contact-composer']);

      calls.length = 0;
      adapter.close();
      expect(calls).toEqual(['layer:close:contact-composer', 'focus:header-cta']);
    });

    it('closes the Mobile menu first when opening from a Service CTA, and aborts if menu refuses close', () => {
      menu.dispatch({ type: 'open' });
      calls.length = 0;
      vi.spyOn(layers, 'active').mockReturnValue(null);

      serviceCta('instalaciones').dispatchEvent(click());

      expect(calls).toEqual([
        'layer:close:mobile-menu',
        'layer:open:contact-composer:instalaciones',
      ]);
      expect(menu.open()).toBe(false);

      adapter.close();
      menu.dispatch({ type: 'open' });
      calls.length = 0;
      vi.spyOn(layers, 'active').mockReturnValue('mobile-menu');
      const blocked = click();

      serviceCta('instalaciones').dispatchEvent(blocked);

      expect(calls).toEqual(['layer:close:mobile-menu']);
      expect(blocked.defaultPrevented).toBe(false);
    });

    it('rolls back service-cta-prefill state on refused open or refused close', () => {
      layerResult = false;
      const refused = click();
      serviceCta('instalaciones').dispatchEvent(refused);
      expect(refused.defaultPrevented).toBe(false);
      expect(adapter.requestServicePrefill('instalaciones')).toBe(false);

      layerResult = true;
      calls.length = 0;
      expect(adapter.requestServicePrefill('instalaciones')).toBe(true);
      expect(calls).toEqual(['layer:open:contact-composer:instalaciones']);

      // Refused close (e.g. stacked Privacy notice above) keeps open state and skips focus.
      layerResult = false;
      calls.length = 0;
      expect(adapter.close()).toBe(false);
      expect(calls).toEqual(['layer:close:contact-composer']);

      layerResult = true;
      calls.length = 0;
      expect(adapter.close()).toBe(true);
      expect(calls).toEqual(['layer:close:contact-composer', 'focus:service-cta-instalaciones']);
    });

    describe('Project quote coordination (4.5-AC-01)', () => {
      const dismiss = (reason: 'escape' | 'scrim', selectOpen = false) => {
        (
          layers as unknown as { dismissHandlers: Set<(...args: unknown[]) => void> }
        ).dismissHandlers.forEach((handler) => handler('contact-composer', reason, selectOpen));
      };
      const back = () => {
        (
          layers as unknown as { backHandlers: Set<(overlay: string) => void> }
        ).backHandlers.forEach((handler) => handler('contact-composer'));
      };

      it('replaces detail once, supplies the typed Service and focuses the originating Project on every close path', () => {
        const transition = vi.spyOn(serviceCtaPrefill, 'transition');
        const active = vi.spyOn(layers, 'active').mockReturnValue('project-detail');
        expect(adapter.requestProjectPrefill('red-ambiental', 'instalaciones')).toBe(true);
        expect(transition).toHaveBeenCalledTimes(1);
        expect(calls).toEqual(['layer:replace:contact-composer:instalaciones']);

        active.mockReturnValue('contact-composer');
        calls.length = 0;
        expect(adapter.close()).toBe(true);
        expect(adapter.close()).toBe(false);
        expect(calls).toEqual(['layer:close:contact-composer', 'focus:project-card-red-ambiental']);

        for (const reason of ['escape', 'scrim'] as const) {
          active.mockReturnValue('project-detail');
          expect(adapter.requestProjectPrefill('larousse', 'servicios-de-datos')).toBe(true);
          active.mockReturnValue('contact-composer');
          calls.length = 0;
          if (reason === 'escape') {
            dismiss(reason, true);
            expect(calls).toEqual([]);
          }
          dismiss(reason);
          expect(calls).toEqual(['layer:close:contact-composer', 'focus:project-card-larousse']);
        }

        active.mockReturnValue('project-detail');
        expect(adapter.requestProjectPrefill('red-ambiental', 'instalaciones')).toBe(true);
        calls.length = 0;
        back();
        expect(calls).toEqual(['focus:project-card-red-ambiental']);
      });

      it('refuses when detail is absent, IDs are invalid or another model owns the composer', () => {
        const transition = vi.spyOn(serviceCtaPrefill, 'transition');
        expect(adapter.requestProjectPrefill('red-ambiental', 'instalaciones')).toBe(false);
        expect(transition).not.toHaveBeenCalled();

        vi.spyOn(layers, 'active').mockReturnValue('project-detail');
        expect(adapter.requestProjectPrefill('', 'instalaciones')).toBe(false);
        expect(adapter.requestProjectPrefill('red-ambiental', 'unknown')).toBe(false);
        expect(calls).toEqual([]);

        expect(adapter.request('hero')).toBe(true);
        calls.length = 0;
        expect(adapter.requestProjectPrefill('red-ambiental', 'instalaciones')).toBe(false);
        expect(calls).toEqual([]);
      });

      it('rolls back a refused replacement or close without stale focus or model state', () => {
        vi.spyOn(layers, 'active').mockReturnValue('project-detail');
        layerResult = false;
        expect(adapter.requestProjectPrefill('red-ambiental', 'instalaciones')).toBe(false);
        expect(calls).toEqual(['layer:replace:contact-composer:instalaciones']);

        layerResult = true;
        calls.length = 0;
        expect(adapter.requestProjectPrefill('red-ambiental', 'instalaciones')).toBe(true);
        expect(calls).toEqual(['layer:replace:contact-composer:instalaciones']);

        layerResult = false;
        calls.length = 0;
        expect(adapter.close()).toBe(false);
        expect(calls).toEqual(['layer:close:contact-composer']);
        layerResult = true;
        calls.length = 0;
        expect(adapter.close()).toBe(true);
        expect(calls).toEqual(['layer:close:contact-composer', 'focus:project-card-red-ambiental']);
      });

      it('keeps ordinary Service focus after closing a Project composer and reopening from a Service', () => {
        vi.spyOn(layers, 'active').mockReturnValue('project-detail');
        expect(adapter.requestProjectPrefill('red-ambiental', 'instalaciones')).toBe(true);
        adapter.close();
        calls.length = 0;
        expect(adapter.requestServicePrefill('servicios-de-datos')).toBe(true);
        expect(adapter.close()).toBe(true);
        expect(calls).toEqual([
          'layer:open:contact-composer:servicios-de-datos',
          'layer:close:contact-composer',
          'focus:service-cta-servicios-de-datos',
        ]);
      });
    });
  });
});

describe('Project quote real composer and draft (4.5-AC-01)', () => {
  it('pre-fills the real composer, preserves the draft through Privacy, focuses email and returns to the Project', async () => {
    await TestBed.configureTestingModule({
      imports: [MatIconTestingModule, ContactComposer, PrivacyDialog],
      providers: [
        {
          provide: OVERLAY_COMPONENTS,
          useValue: { 'contact-composer': ContactComposer, 'privacy-notice': PrivacyDialog },
        },
      ],
    }).compileComponents();
    const layers = TestBed.inject(LayerController);
    const adapter = TestBed.inject(ContactCta);
    const draft = TestBed.inject(ContactDraft);
    const win = window;
    const invoker = document.createElement('button');
    invoker.id = 'project-card-red-ambiental';
    document.body.append(invoker);
    invoker.focus();
    draft.setEmail('ana@empresa.mx');
    draft.setConsent(true);
    draft.setServiceId('servicios-de-datos');
    win.history.replaceState(null, '', '/');
    const back = vi.spyOn(win.history, 'back').mockImplementation(() => undefined);
    try {
      // The 4.3 dialog is independently owned; the layers suite tests its real dialog stand-in.
      expect(layers.open('mobile-menu')).toBe(true);
      const frame = (layers as unknown as { frames: Array<{ overlay: string }> }).frames[0];
      frame.overlay = 'project-detail';
      (layers as unknown as { activeState: { set(value: string): void } }).activeState.set(
        'project-detail',
      );
      win.history.replaceState({ kvaLayer: 'project-detail' }, '');

      expect(adapter.requestProjectPrefill('red-ambiental', 'instalaciones')).toBe(true);
      TestBed.tick();
      expect(layers.active()).toBe('contact-composer');
      expect(document.querySelector('app-contact-composer')).not.toBeNull();
      expect(document.querySelector('#composer-email')).not.toBeNull();
      expect(document.activeElement?.id).toBe('composer-email');
      expect(draft.serviceId()).toBe('instalaciones');
      expect(draft.email()).toBe('ana@empresa.mx');
      expect(draft.consent()).toBe(true);
      expect((document.querySelector('#composer-service') as HTMLSelectElement).value).toBe(
        'instalaciones',
      );

      expect(layers.open('privacy-notice')).toBe(true);
      TestBed.tick();
      expect(adapter.close()).toBe(false);
      expect(draft.serviceId()).toBe('instalaciones');
      expect(layers.close('privacy-notice')).toBe(true);
      win.history.replaceState({ kvaLayer: 'contact-composer' }, '');
      win.dispatchEvent(new PopStateEvent('popstate'));
      expect(adapter.close()).toBe(true);
      expect(document.activeElement).toBe(invoker);
      expect(draft.email()).toBe('ana@empresa.mx');
      expect(draft.consent()).toBe(true);
      expect(back).toHaveBeenCalledTimes(2);
    } finally {
      back.mockRestore();
      layers.ngOnDestroy();
      invoker.remove();
      win.history.replaceState(null, '', '/');
    }
  });
});
