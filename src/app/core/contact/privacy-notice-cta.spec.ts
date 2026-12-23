import { TestBed } from '@angular/core/testing';
import { EffectRunner } from '../effects/effects';
import { LayerController } from '../layers/layers';
import { PrivacyNoticeCta } from './privacy-notice-cta';

function click(init: MouseEventInit = {}): MouseEvent {
  return new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
}

describe('PrivacyNoticeCta adapter (3.2-AC-01..03)', () => {
  let adapter: PrivacyNoticeCta;
  let layers: LayerController;
  let host: HTMLElement;
  let stop: () => void;
  let layerResult: boolean;
  const calls: string[] = [];
  const cta = (source: string) => host.querySelector(`[data-privacy-cta="${source}"]`) as Element;
  const backHandlers = () =>
    (layers as unknown as { backHandlers: Set<(overlay: string) => void> }).backHandlers;
  const dismiss = (overlay: string, reason: 'escape' | 'scrim') =>
    (
      layers as unknown as { dismissHandlers: Set<(...args: unknown[]) => void> }
    ).dismissHandlers.forEach((handler) => handler(overlay, reason, false));

  beforeEach(() => {
    calls.length = 0;
    layerResult = true;
    adapter = TestBed.inject(PrivacyNoticeCta);
    layers = TestBed.inject(LayerController);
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
      <a href="#aviso" data-privacy-cta="footer"><span id="inner">x</span></a>
      <a href="#aviso" data-privacy-cta="composer"></a>
      <a href="#aviso" data-privacy-cta="bogus"></a>
      <a href="#aviso"></a>`;
    document.body.appendChild(host);
    stop = adapter.listen(host);
  });

  afterEach(() => {
    stop();
    host.remove();
    vi.restoreAllMocks();
  });

  it.each(['footer', 'composer'])(
    'opens the notice once from a plain click on the %s link and prevents the anchor',
    (source) => {
      const event = click();

      cta(source).dispatchEvent(event);

      expect(calls).toEqual(['layer:open:privacy-notice']);
      expect(event.defaultPrevented).toBe(true);
    },
  );

  it('opens from a click on a child of the link', () => {
    host.querySelector('#inner')?.dispatchEvent(click());

    expect(calls).toEqual(['layer:open:privacy-notice']);
  });

  it.each([
    ['ctrl', { ctrlKey: true }],
    ['meta', { metaKey: true }],
    ['shift', { shiftKey: true }],
    ['alt', { altKey: true }],
    ['middle button', { button: 1 }],
  ])('leaves a %s click to the native anchor', (_name, init) => {
    const event = click(init);

    cta('footer').dispatchEvent(event);

    expect(calls).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });

  it('ignores unknown sources, untagged links and an already prevented click', () => {
    cta('bogus').dispatchEvent(click());
    host.querySelectorAll('a')[3].dispatchEvent(click());
    const prevented = click();
    prevented.preventDefault();
    cta('footer').dispatchEvent(prevented);

    expect(calls).toEqual([]);
  });

  it('applies nothing for open while open and keeps the native click for that second click', () => {
    cta('footer').dispatchEvent(click());
    calls.length = 0;
    const second = click();

    cta('composer').dispatchEvent(second);

    expect(calls).toEqual([]);
    expect(second.defaultPrevented).toBe(false);
  });

  it('closes with Cerrar: layer close then focus on the invoker, once', () => {
    cta('composer').dispatchEvent(click());
    calls.length = 0;

    expect(adapter.close()).toBe(true);
    expect(adapter.close()).toBe(false);

    expect(calls).toEqual(['layer:close:privacy-notice', 'focus:composer-privacy-link']);
  });

  it('closes on Esc and scrim dismissals of the notice, with focus on the invoker', () => {
    cta('footer').dispatchEvent(click());
    calls.length = 0;

    dismiss('contact-composer', 'escape');
    expect(calls).toEqual([]);

    dismiss('privacy-notice', 'escape');
    expect(calls).toEqual(['layer:close:privacy-notice', 'focus:footer-privacy-link']);

    calls.length = 0;
    cta('composer').dispatchEvent(click());
    calls.length = 0;
    dismiss('privacy-notice', 'scrim');
    expect(calls).toEqual(['layer:close:privacy-notice', 'focus:composer-privacy-link']);
  });

  it('browser Back only restores focus (the entry is already consumed)', () => {
    cta('footer').dispatchEvent(click());
    calls.length = 0;

    backHandlers().forEach((handler) => handler('contact-composer'));
    expect(calls).toEqual([]);

    backHandlers().forEach((handler) => handler('privacy-notice'));
    expect(calls).toEqual(['focus:footer-privacy-link']);
  });

  it('forgets an open request the layer refused and keeps the native click', () => {
    layerResult = false;
    const refused = click();
    cta('footer').dispatchEvent(refused);
    expect(refused.defaultPrevented).toBe(false);
    layerResult = true;
    calls.length = 0;

    expect(adapter.dispatch({ type: 'open', source: 'footer' })).toBe(true);
    expect(calls).toEqual(['layer:open:privacy-notice']);
  });

  it('applies nothing for events the model rejects', () => {
    expect(adapter.dispatch({ type: 'back' })).toBe(false);
    expect(adapter.dispatch({ type: 'scrim' })).toBe(false);
    expect(adapter.dispatch({ type: 'open', source: 'nope' } as never)).toBe(false);
    expect(calls).toEqual([]);
  });

  it('keeps open state and skips focus when the layer refuses a close', () => {
    expect(adapter.dispatch({ type: 'open', source: 'footer' })).toBe(true);
    calls.length = 0;
    layerResult = false;

    expect(adapter.close()).toBe(false);
    expect(calls).toEqual(['layer:close:privacy-notice']);

    layerResult = true;
    calls.length = 0;
    expect(adapter.close()).toBe(true);
    expect(calls).toEqual(['layer:close:privacy-notice', 'focus:footer-privacy-link']);
  });

  it('stops listening after the returned function runs', () => {
    stop();

    cta('footer').dispatchEvent(click());

    expect(calls).toEqual([]);
  });
});
