import { TestBed } from '@angular/core/testing';
import { EffectRunner } from '../../core/effects/effects';
import { LayerController } from '../../core/layers/layers';
import { ProjectDetailController } from './project-detail-controller';

describe('ProjectDetailController (4.3-AC-01, AC-02, AC-04)', () => {
  let adapter: ProjectDetailController;
  let layers: LayerController;
  let host: HTMLElement;
  let stop: () => void;
  let layerResult: boolean;
  const calls: string[] = [];
  const click = (init: MouseEventInit = {}) =>
    new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });

  beforeEach(() => {
    adapter = TestBed.inject(ProjectDetailController);
    layers = TestBed.inject(LayerController);
    layerResult = true;
    calls.length = 0;
    const runner = TestBed.inject(EffectRunner);
    vi.spyOn(runner, 'layer').mockImplementation((effect) => {
      calls.push(`${effect.kind}:${effect.action}:${effect.overlay}`);
      if (effect.action === 'open') {
        expect(effect.input).toEqual({ projectId: 'red-ambiental' });
      }
      return layerResult;
    });
    vi.spyOn(runner, 'focus').mockImplementation((effect) => {
      calls.push(`${effect.kind}:${effect.target}`);
      return true;
    });
    host = document.createElement('div');
    host.innerHTML = `
      <button id="project-card-red-ambiental" data-project-id="red-ambiental"><span>x</span></button>
      <button id="wrong" data-project-id="red-ambiental"></button>
      <button id="project-card-missing" data-project-id=""></button>
      <button id="disabled" data-project-id="red-ambiental" disabled></button>
      <a data-project-id="red-ambiental">not a button</a>`;
    document.body.appendChild(host);
    stop = adapter.listen(host);
  });

  afterEach(() => {
    stop();
    host.remove();
    vi.restoreAllMocks();
  });

  it('delegates a plain click from a child and prevents native defaults', () => {
    const event = click();
    host.querySelector('span')?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(calls).toEqual(['layer:open:project-detail']);
    expect(adapter.current()).toEqual({
      kind: 'open',
      projectId: 'red-ambiental',
      invokerId: 'project-card-red-ambiental',
    });
  });

  it('ignores modified clicks, disabled/untagged controls and mismatched invokers', () => {
    const button = host.querySelector('button')!;
    for (const init of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
      { button: 1 },
    ]) {
      const event = click(init);
      button.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    for (const selector of ['#wrong', '#project-card-missing', '#disabled', 'a']) {
      host.querySelector(selector)?.dispatchEvent(click());
    }
    expect(calls).toEqual([]);
  });

  it('applies close and focus once, with no effect for subsequent closes', () => {
    adapter.open('red-ambiental');
    calls.length = 0;
    expect(adapter.close()).toBe(true);
    expect(adapter.close()).toBe(false);
    expect(calls).toEqual(['layer:close:project-detail', 'focus:project-card-red-ambiental']);
  });

  it('routes only project detail Back, Esc and scrim; Back has no layer effect', () => {
    const back = (overlay: string) => {
      (layers as unknown as { backHandlers: Set<(id: string) => void> }).backHandlers.forEach(
        (handler) => handler(overlay),
      );
    };
    const dismiss = (overlay: string, reason: string) => {
      (
        layers as unknown as { dismissHandlers: Set<(id: string, reason: string) => void> }
      ).dismissHandlers.forEach((handler) => handler(overlay, reason));
    };
    adapter.open('red-ambiental');
    calls.length = 0;
    back('contact-composer');
    dismiss('privacy-notice', 'scrim');
    expect(calls).toEqual([]);
    back('project-detail');
    expect(calls).toEqual(['focus:project-card-red-ambiental']);
    for (const reason of ['escape', 'scrim']) {
      adapter.open('red-ambiental');
      calls.length = 0;
      dismiss('project-detail', reason);
      expect(calls).toEqual(['layer:close:project-detail', 'focus:project-card-red-ambiental']);
    }
  });

  it('rolls back on a refused open or close and skips subsequent effects', () => {
    layerResult = false;
    expect(adapter.open('red-ambiental')).toBe(false);
    expect(adapter.current()).toEqual({ kind: 'closed' });
    layerResult = true;
    adapter.open('red-ambiental');
    calls.length = 0;
    layerResult = false;
    expect(adapter.close()).toBe(false);
    expect(calls).toEqual(['layer:close:project-detail']);
    expect(adapter.current().kind).toBe('open');
  });

  it('exposes a typed quote seam, unregisters it, and never opens an unconfigured quote', () => {
    expect(adapter.quote('instalaciones')).toBe(false);
    adapter.open('red-ambiental');
    expect(adapter.quote('instalaciones')).toBe(false);
    const callback = vi.fn().mockReturnValue(true);
    const stopQuote = adapter.setQuoteCallback(callback);
    expect(adapter.quote('instalaciones')).toBe(true);
    expect(callback).toHaveBeenCalledExactlyOnceWith({
      projectId: 'red-ambiental',
      serviceId: 'instalaciones',
    });
    expect(adapter.openQuote({ projectId: 'wrong', serviceId: 'instalaciones' })).toBe(false);
    expect(adapter.quote('')).toBe(false);
    stopQuote();
    expect(adapter.quote('instalaciones')).toBe(false);
  });
});
