import { TestBed } from '@angular/core/testing';
import { ContentFacade } from '../content/content-facade';
import { EffectRunner } from '../effects/effects';
import { LayerController } from '../layers/layers';
import { MobileMenu } from '../navigation/mobile-menu';
import { ContactCta } from './contact-cta';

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
      calls.push(`layer:${effect.action}:${effect.overlay}`);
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
      <a href="#contacto"></a>`;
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
});
