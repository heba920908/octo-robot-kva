import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BACK_FALLBACK_MS, LayerController } from './layers';
import { MODAL_LAYERS, OVERLAY_COMPONENTS, OVERLAY_INPUT } from './overlay-components';

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|html)$/.test(name) && !name.endsWith('.spec.ts') ? [path] : [];
  });
}

describe('LayerController (1.8-AC-04, AD-5)', () => {
  let controller: LayerController;
  let win: Window;

  beforeEach(() => {
    win = TestBed.inject(DOCUMENT).defaultView as Window;
    win.history.replaceState(null, '', '/');
    controller = TestBed.inject(LayerController);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    win.history.replaceState(null, '', '/');
  });

  it('replaces the fragment without adding a history entry', () => {
    const length = win.history.length;
    const push = vi.spyOn(win.history, 'pushState');

    expect(controller.replaceFragment('#contacto')).toBe(true);

    expect(win.location.hash).toBe('#contacto');
    expect(win.history.length).toBe(length);
    expect(push).not.toHaveBeenCalled();
    expect(controller.fragment()).toBe('#contacto');
  });

  it('keeps the path and query, and preserves the history state', () => {
    win.history.replaceState({ keep: 1 }, '', '/octo?x=1');

    controller.replaceFragment('#inicio');

    expect(win.location.pathname + win.location.search + win.location.hash).toBe(
      '/octo?x=1#inicio',
    );
    expect(win.history.state).toEqual({ keep: 1 });
  });

  it.each(['', '#', 'contacto', '#1abc', '#a b', '#a"b', 'javascript:alert(1)', '#a#b'])(
    'rejects the invalid fragment %j',
    (fragment) => {
      const replace = vi.spyOn(win.history, 'replaceState');

      expect(controller.replaceFragment(fragment)).toBe(false);
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it('serializes operations in request order, including re-entrant requests', () => {
    const calls: string[] = [];
    const original = win.history.replaceState.bind(win.history);
    vi.spyOn(win.history, 'replaceState').mockImplementation((state, unused, url) => {
      calls.push(String(url));
      if (String(url).endsWith('#a')) controller.replaceFragment('#c');
      calls.push(`done:${String(url)}`);
      original(state, unused, url);
    });

    controller.replaceFragment('#a');
    controller.replaceFragment('#b');

    // `#c` was requested while `#a` ran, so it completes before the later `#b`.
    expect(calls).toEqual(['/#a', 'done:/#a', '/#c', 'done:/#c', '/#b', 'done:/#b']);
    expect(controller.fragment()).toBe('#b');
  });

  it('updates the fragment signal from a single popstate listener and removes it on destroy', () => {
    const add = vi.spyOn(win, 'addEventListener');
    TestBed.resetTestingModule();
    const fresh = TestBed.inject(LayerController);
    expect(add.mock.calls.filter(([type]) => type === 'popstate')).toHaveLength(1);

    win.history.replaceState(null, '', '/#aviso');
    win.dispatchEvent(new PopStateEvent('popstate'));
    expect(fresh.fragment()).toBe('#aviso');

    fresh.ngOnDestroy();
    win.history.replaceState(null, '', '/#otro');
    win.dispatchEvent(new PopStateEvent('popstate'));
    expect(fresh.fragment()).toBe('#aviso');
  });

  it('is the only application source that mentions history mutation or popstate', () => {
    const offenders = sourceFiles('src/app').filter(
      (path) =>
        !path.endsWith('core/layers/layers.ts') &&
        /replaceState|pushState|popstate|history\s*\.\s*back/i.test(readFileSync(path, 'utf8')),
    );

    expect(offenders).toEqual([]);
  });
});

describe('LayerController overlays (1.9-AC-03, AC-04, AC-05, AD-5)', () => {
  let controller: LayerController;
  let win: Window;
  let doc: Document;
  let main: HTMLElement;
  let footer: HTMLElement;

  beforeEach(() => {
    doc = TestBed.inject(DOCUMENT);
    win = doc.defaultView as Window;
    win.history.replaceState(null, '', '/');
    main = doc.createElement('main');
    footer = doc.createElement('footer');
    doc.body.append(main, footer);
    controller = TestBed.inject(LayerController);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    controller.ngOnDestroy();
    main.remove();
    footer.remove();
    win.history.replaceState(null, '', '/');
  });

  function popstate() {
    win.dispatchEvent(new PopStateEvent('popstate'));
  }

  it('opens: pushes one entry, makes main and footer inert, locks scroll and marks it active', () => {
    const push = vi.spyOn(win.history, 'pushState');
    const length = win.history.length;

    expect(controller.open('mobile-menu')).toBe(true);

    expect(push).toHaveBeenCalledTimes(1);
    expect(win.history.length).toBeGreaterThanOrEqual(length);
    expect(win.history.length).toBeLessThanOrEqual(length + 1);
    expect(win.history.state).toEqual({ kvaLayer: 'mobile-menu' });
    expect(main.hasAttribute('inert')).toBe(true);
    expect(footer.hasAttribute('inert')).toBe(true);
    expect(doc.documentElement.getAttribute('data-kva-layer')).toBe('mobile-menu');
    expect(controller.active()).toBe('mobile-menu');
  });

  it('allows only one overlay at a time', () => {
    const push = vi.spyOn(win.history, 'pushState');
    controller.open('mobile-menu');

    expect(controller.open('privacy-notice')).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
    expect(controller.active()).toBe('mobile-menu');
  });

  it('does not touch elements that were already inert', () => {
    main.setAttribute('inert', '');
    controller.open('mobile-menu');
    controller.close('mobile-menu');

    expect(main.hasAttribute('inert')).toBe(true);
    expect(footer.hasAttribute('inert')).toBe(false);
  });

  it('closes: releases inert and scroll lock synchronously, then consumes the entry with back()', () => {
    controller.open('mobile-menu');
    const length = win.history.length;
    const back = vi.spyOn(win.history, 'back');

    expect(controller.close('mobile-menu')).toBe(true);

    expect(main.hasAttribute('inert')).toBe(false);
    expect(footer.hasAttribute('inert')).toBe(false);
    expect(doc.documentElement.hasAttribute('data-kva-layer')).toBe(false);
    expect(controller.active()).toBeNull();
    expect(back).toHaveBeenCalledTimes(1);
    expect(win.history.length).toBe(length);
  });

  it('does nothing when closing an overlay that is not open', () => {
    const back = vi.spyOn(win.history, 'back');

    expect(controller.close('mobile-menu')).toBe(false);
    expect(back).not.toHaveBeenCalled();
  });

  it('guards back(): it is skipped when the layer entry is no longer current', () => {
    controller.open('mobile-menu');
    win.history.replaceState(null, '', '/');
    const back = vi.spyOn(win.history, 'back');

    controller.close('mobile-menu');

    expect(back).not.toHaveBeenCalled();
    expect(controller.active()).toBeNull();
  });

  it('holds a later fragment replacement behind the traversal until popstate', () => {
    controller.open('mobile-menu');
    const order: string[] = [];
    const back = vi.spyOn(win.history, 'back').mockImplementation(() => {
      order.push('back');
    });
    const replace = vi.spyOn(win.history, 'replaceState').mockImplementation(() => {
      order.push('replace');
    });

    controller.close('mobile-menu');
    controller.replaceFragment('#contacto');
    expect(order).toEqual(['back']);
    expect(back).toHaveBeenCalledTimes(1);

    popstate();
    expect(order).toEqual(['back', 'replace']);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(controller.fragment()).toBe('#contacto');
  });

  it('proceeds after the fallback timeout when popstate never arrives', () => {
    vi.useFakeTimers();
    controller.open('mobile-menu');
    vi.spyOn(win.history, 'back').mockImplementation(() => undefined);
    const replace = vi.spyOn(win.history, 'replaceState').mockImplementation(() => undefined);

    controller.close('mobile-menu');
    controller.replaceFragment('#contacto');
    vi.advanceTimersByTime(BACK_FALLBACK_MS - 1);
    expect(replace).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('treats a real traversal as the end of the close (the entry is consumed once)', async () => {
    controller.open('mobile-menu');
    const back = vi.spyOn(win.history, 'back');
    const replace = vi.spyOn(win.history, 'replaceState');

    controller.close('mobile-menu');
    controller.replaceFragment('#contacto');
    await new Promise((resolve) => win.addEventListener('popstate', resolve, { once: true }));
    await Promise.resolve();

    expect(back).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(win.location.hash).toBe('#contacto');
  });

  it('browser Back releases the page and notifies handlers once with the overlay', () => {
    const handler = vi.fn();
    controller.onBack(handler);
    controller.open('mobile-menu');
    const back = vi.spyOn(win.history, 'back');

    popstate();

    expect(handler).toHaveBeenCalledExactlyOnceWith('mobile-menu');
    expect(controller.active()).toBeNull();
    expect(main.hasAttribute('inert')).toBe(false);
    expect(doc.documentElement.hasAttribute('data-kva-layer')).toBe(false);
    expect(back).not.toHaveBeenCalled();
  });

  it('does not notify Back handlers while no overlay is open or after unsubscribing', () => {
    const handler = vi.fn();
    const off = controller.onBack(handler);

    popstate();
    expect(handler).not.toHaveBeenCalled();

    off();
    controller.open('mobile-menu');
    popstate();
    expect(handler).not.toHaveBeenCalled();
  });

  it('ignores the popstate caused by its own close() for Back handlers', () => {
    const handler = vi.fn();
    controller.onBack(handler);
    controller.open('mobile-menu');
    vi.spyOn(win.history, 'back').mockImplementation(() => undefined);

    controller.close('mobile-menu');
    popstate();

    expect(handler).not.toHaveBeenCalled();
  });

  it('keeps serving later history operations after one throws', () => {
    const replace = vi.spyOn(win.history, 'replaceState').mockImplementationOnce(() => {
      throw new Error('SecurityError');
    });

    expect(() => controller.replaceFragment('#a')).toThrow('SecurityError');
    replace.mockRestore();

    expect(controller.replaceFragment('#b')).toBe(true);
    expect(win.location.hash).toBe('#b');
  });

  it('releases the page when destroyed while open', () => {
    controller.open('mobile-menu');

    controller.ngOnDestroy();

    expect(main.hasAttribute('inert')).toBe(false);
    expect(doc.documentElement.hasAttribute('data-kva-layer')).toBe(false);
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 id="composer-title">Título</h2>
    <p id="composer-intro">Intro</p>
    <p id="composer-input">{{ input?.serviceId ?? 'none' }}</p>
    <input id="composer-email" />
    <select id="sel">
      <option value="a">a</option>
    </select>
    <button id="last">x</button>
  `,
})
class FakeComposer {
  protected readonly input = inject(OVERLAY_INPUT, { optional: true });
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 id="privacy-title">Aviso</h2>
    <p id="privacy-input">{{ input?.serviceId ?? 'none' }}</p>
    <div id="privacy-body" tabindex="0">Texto</div>
    <button id="privacy-close">x</button>
  `,
})
class FakePrivacy {
  protected readonly input = inject(OVERLAY_INPUT, { optional: true });
}

describe('LayerController modals (3.1-AC-01, AD-5)', () => {
  let controller: LayerController;
  let win: Window;
  let doc: Document;
  let app: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: OVERLAY_COMPONENTS, useValue: { 'contact-composer': FakeComposer } }],
    });
    doc = TestBed.inject(DOCUMENT);
    win = doc.defaultView as Window;
    win.history.replaceState(null, '', '/');
    app = doc.createElement('div');
    app.innerHTML = '<main></main><footer></footer>';
    doc.body.append(app);
    controller = TestBed.inject(LayerController);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    controller.ngOnDestroy();
    app.remove();
    win.history.replaceState(null, '', '/');
  });

  const panel = () => doc.querySelector('.cdk-overlay-container .mat-mdc-dialog-container');
  const key = (target: Element, name: string, init: KeyboardEventInit = {}) =>
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }),
    );

  it('opens the registered component in a labelled, described modal dialog', () => {
    expect(controller.open('contact-composer')).toBe(true);
    TestBed.tick();
    const dialog = doc.querySelector('.cdk-overlay-container [role="dialog"]') as HTMLElement;

    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('composer-title');
    expect(dialog.getAttribute('aria-describedby')).toBe('composer-intro');
    expect(dialog.querySelector('#composer-email')).not.toBeNull();
    const pane = doc.querySelector('.cdk-overlay-pane.kva-composer-panel') as HTMLElement;
    const wrapper = pane.parentElement as HTMLElement;
    expect(pane).not.toBeNull();
    expect(pane.style.height).toBe('100%');
    expect(wrapper.style.justifyContent).toBe('flex-end');
    expect(wrapper.style.alignItems).toBe('flex-start');
    expect(doc.querySelector('.cdk-overlay-backdrop.kva-scrim')).not.toBeNull();
  });

  it('pushes one history entry, locks scroll and marks every body child but the overlay inert', () => {
    const push = vi.spyOn(win.history, 'pushState');

    controller.open('contact-composer');

    expect(push).toHaveBeenCalledTimes(1);
    expect(win.history.state).toEqual({ kvaLayer: 'contact-composer' });
    expect(doc.documentElement.getAttribute('data-kva-layer')).toBe('contact-composer');
    expect(app.hasAttribute('inert')).toBe(true);
    expect(doc.querySelector('.cdk-overlay-container')?.hasAttribute('inert')).toBe(false);
    expect(controller.active()).toBe('contact-composer');
  });

  it('moves focus to the email field and traps focus inside the dialog', async () => {
    controller.open('contact-composer');
    await vi.waitFor(() => expect(doc.activeElement?.id).toBe('composer-email'));

    expect(panel()?.contains(doc.activeElement)).toBe(true);
    expect(doc.querySelector('.cdk-focus-trap-anchor')).not.toBeNull();
  });

  it('refuses a modal without a registered component and a second overlay', () => {
    const push = vi.spyOn(win.history, 'pushState');

    expect(controller.open('privacy-notice')).toBe(false);
    expect(controller.active()).toBeNull();
    expect(push).not.toHaveBeenCalled();

    controller.open('contact-composer');
    expect(controller.open('mobile-menu')).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('close removes the dialog, releases inert and scroll lock and consumes the entry once', async () => {
    controller.open('contact-composer');
    const back = vi.spyOn(win.history, 'back');

    expect(controller.close('contact-composer')).toBe(true);

    expect(back).toHaveBeenCalledTimes(1);
    expect(app.hasAttribute('inert')).toBe(false);
    expect(doc.documentElement.hasAttribute('data-kva-layer')).toBe(false);
    expect(controller.active()).toBeNull();
    expect(controller.close('contact-composer')).toBe(false);
    await vi.waitFor(() => expect(panel()).toBeNull());
  });

  it('refuses an unregistered Project detail without locking the page', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: OVERLAY_COMPONENTS, useValue: { 'contact-composer': FakeComposer } }],
    });
    const other = TestBed.inject(LayerController);

    expect(other.open('project-detail')).toBe(false);
    expect(other.active()).toBeNull();
    expect(app.hasAttribute('inert')).toBe(false);
    expect(doc.documentElement.hasAttribute('data-kva-layer')).toBe(false);
  });

  it('opens a registered Project detail when its 4.3 definition is present', () => {
    if (!MODAL_LAYERS['project-detail']) return;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: OVERLAY_COMPONENTS, useValue: { 'project-detail': FakeComposer } }],
    });
    const other = TestBed.inject(LayerController);
    const dialog = vi.spyOn(TestBed.inject(MatDialog), 'open');
    expect(other.open('project-detail')).toBe(true);
    expect(dialog).toHaveBeenCalledWith(
      FakeComposer,
      expect.objectContaining({ width: '1080px', maxHeight: '90vh' }),
    );
    other.ngOnDestroy();
  });

  it('closes the layer and notifies back handlers when the dialog is closed from outside', async () => {
    const handler = vi.fn();
    controller.onBack(handler);
    controller.open('contact-composer');
    TestBed.tick();

    TestBed.inject(MatDialog).closeAll();

    await vi.waitFor(() => expect(controller.active()).toBeNull());
    expect(handler).toHaveBeenCalledExactlyOnceWith('contact-composer');
    expect(app.hasAttribute('inert')).toBe(false);
    expect(doc.documentElement.hasAttribute('data-kva-layer')).toBe(false);
    await vi.waitFor(() => expect(panel()).toBeNull());
  });

  it('browser Back closes the dialog, notifies handlers once and calls no back()', async () => {
    const handler = vi.fn();
    controller.onBack(handler);
    controller.open('contact-composer');
    const back = vi.spyOn(win.history, 'back');

    win.dispatchEvent(new PopStateEvent('popstate'));

    expect(handler).toHaveBeenCalledExactlyOnceWith('contact-composer');
    expect(back).not.toHaveBeenCalled();
    expect(app.hasAttribute('inert')).toBe(false);
    expect(controller.active()).toBeNull();
    await vi.waitFor(() => expect(panel()).toBeNull());
  });

  it('reports Esc and scrim dismissals without closing by itself', () => {
    const handler = vi.fn();
    controller.onDismiss(handler);
    controller.open('contact-composer');

    key(doc.body, 'Escape');
    (doc.querySelector('.cdk-overlay-backdrop') as HTMLElement).click();

    expect(handler.mock.calls).toEqual([
      ['contact-composer', 'escape', false],
      ['contact-composer', 'scrim', false],
    ]);
    expect(controller.active()).toBe('contact-composer');
    expect(panel()).not.toBeNull();
  });

  it('stops reporting dismissals after unsubscribing and ignores keys other than Esc', () => {
    const handler = vi.fn();
    const off = controller.onDismiss(handler);
    controller.open('contact-composer');

    key(doc.body, 'Enter');
    off();
    key(doc.body, 'Escape');

    expect(handler).not.toHaveBeenCalled();
  });

  describe('native select guard', () => {
    let select: HTMLSelectElement;
    const handler = vi.fn();

    beforeEach(() => {
      handler.mockReset();
      controller.onDismiss(handler);
      controller.open('contact-composer');
      select = doc.querySelector('#sel') as HTMLSelectElement;
    });

    it('reports selectOpen after a mousedown on the select, then clears on Esc', () => {
      select.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
      key(select, 'Escape');
      key(select, 'Escape');

      expect(handler.mock.calls.map((call) => call[2])).toEqual([true, false]);
    });

    it.each([[' '], ['Enter'], ['F4']])('treats %j on the select as opening it', (name) => {
      key(select, name);
      key(select, 'Escape');

      expect(handler.mock.calls[0][2]).toBe(true);
    });

    it('treats Alt+ArrowDown as opening it', () => {
      key(select, 'ArrowDown', { altKey: true });
      key(select, 'Escape');

      expect(handler.mock.calls[0][2]).toBe(true);
    });

    it.each(['change', 'focusout'])('clears the open state on %s', (type) => {
      select.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
      select.dispatchEvent(new Event(type, { bubbles: true }));
      key(select, 'Escape');

      expect(handler.mock.calls[0][2]).toBe(false);
    });

    it('clears the open state on an Esc keyup, when the popup swallowed the keydown', () => {
      select.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
      select.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true }));
      key(select, 'Escape');

      expect(handler.mock.calls[0][2]).toBe(false);
    });

    it('clears the open state on a mousedown elsewhere', () => {
      select.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
      doc.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
      key(select, 'Escape');

      expect(handler.mock.calls[0][2]).toBe(false);
    });

    it.each([['ArrowDown'], ['ArrowUp'], ['Home'], ['End'], ['PageDown'], ['a']])(
      'keeps selectOpen across %j option navigation so the next Esc still ignores dismissal',
      (name) => {
        key(select, ' ');
        key(select, name);
        key(select, 'Escape');
        key(select, 'Escape');

        expect(handler.mock.calls.map((call) => call[2])).toEqual([true, false]);
      },
    );

    it('clears selectOpen on Tab away from the select', () => {
      key(select, ' ');
      key(select, 'Tab');
      key(select, 'Escape');

      expect(handler.mock.calls[0][2]).toBe(false);
    });

    it('ignores Esc during IME composition, key auto-repeat, defaultPrevented, or with modifiers', () => {
      key(select, 'Escape', { isComposing: true });
      key(select, 'Escape', { repeat: true });
      key(select, 'Escape', { ctrlKey: true });
      key(select, 'Escape', { altKey: true });
      key(select, 'Escape', { metaKey: true });
      key(select, 'Escape', { shiftKey: true });
      const prevented = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      prevented.preventDefault();
      select.dispatchEvent(prevented);

      expect(handler).not.toHaveBeenCalled();
    });
  });

  it('default-prevents a primary press on the scrim, not a non-primary one', () => {
    controller.open('contact-composer');
    TestBed.tick();
    const backdrop = doc.querySelector('.cdk-overlay-backdrop') as HTMLElement;
    const press = (button: number) => {
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button });
      backdrop.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(press(0)).toBe(true);
    expect(press(1)).toBe(false);
    expect(press(2)).toBe(false);
  });

  it('closes the dialog, cancels pending back fallback and drains queued history work on destroy', async () => {
    vi.useFakeTimers();
    try {
      const replace = vi.spyOn(win.history, 'replaceState');
      vi.spyOn(win.history, 'back').mockImplementation(() => {
        // Simulate a browser traversal that has not delivered popstate yet.
      });
      controller.open('contact-composer');
      controller.close('contact-composer');
      controller.replaceFragment('#contacto');

      controller.ngOnDestroy();
      TestBed.tick();
      vi.advanceTimersByTime(BACK_FALLBACK_MS * 2);

      expect(replace).not.toHaveBeenCalled();
      expect(app.hasAttribute('inert')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
    await vi.waitFor(() => expect(panel()).toBeNull());
  });

  it('is the only application source that uses MatDialog (AD-5)', () => {
    const offenders = sourceFiles('src/app').filter(
      (path) =>
        !path.endsWith('core/layers/layers.ts') &&
        /\bMatDialog\b|@angular\/material\/dialog/.test(readFileSync(path, 'utf8')),
    );

    expect(offenders).toEqual([]);
  });

  it('configures every Material dialog without closing on navigation', () => {
    const source = readFileSync('src/app/core/layers/layers.ts', 'utf8');

    expect(source).toMatch(/closeOnNavigation:\s*false/);
    expect(source).toMatch(/disableClose:\s*true/);
  });

  it('core layers never import a feature', () => {
    const offenders = sourceFiles('src/app/core').filter((path) =>
      /from\s+'(?:\.\.\/)+features\//.test(readFileSync(path, 'utf8')),
    );

    expect(offenders).toEqual([]);
  });
});

describe('LayerController Project-to-composer replacement (4.5-AC-01)', () => {
  let controller: LayerController;
  let win: Window;
  let doc: Document;
  let app: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: OVERLAY_COMPONENTS,
          useValue: { 'contact-composer': FakeComposer, 'privacy-notice': FakePrivacy },
        },
      ],
    });
    doc = TestBed.inject(DOCUMENT);
    win = doc.defaultView as Window;
    win.history.replaceState(null, '', '/');
    app = doc.createElement('div');
    app.innerHTML = '<main></main><footer></footer>';
    doc.body.append(app);
    controller = TestBed.inject(LayerController);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    controller.ngOnDestroy();
    app.remove();
    win.history.replaceState(null, '', '/');
  });

  function currentDetail(): void {
    // 4.3 owns the dialog definition; use a real existing dialog as its isolated stand-in.
    expect(controller.open('contact-composer')).toBe(true);
    const frame = (controller as unknown as { frames: Array<{ overlay: string }> }).frames[0];
    frame.overlay = 'project-detail';
    (controller as unknown as { activeState: { set(value: string): void } }).activeState.set(
      'project-detail',
    );
    win.history.replaceState({ kvaLayer: 'project-detail', retained: true }, '');
  }

  it('replaces the detail entry once, releases and closes its dialog, opens composer and focuses email', async () => {
    currentDetail();
    TestBed.tick();
    const oldDialog = doc.querySelector('[role="dialog"]') as HTMLElement;
    const replace = vi.spyOn(win.history, 'replaceState');
    const push = vi.spyOn(win.history, 'pushState');
    const back = vi.spyOn(win.history, 'back');
    const length = win.history.length;
    const onBack = vi.fn();
    controller.onBack(onBack);

    expect(controller.replace('contact-composer', { serviceId: 'instalaciones' })).toBe(true);
    TestBed.tick();

    expect(replace).toHaveBeenCalledExactlyOnceWith(
      { kvaLayer: 'contact-composer', retained: true },
      '',
    );
    expect(push).not.toHaveBeenCalled();
    expect(back).not.toHaveBeenCalled();
    expect(win.history.length).toBe(length);
    expect(controller.active()).toBe('contact-composer');
    expect(app.hasAttribute('inert')).toBe(true);
    expect(onBack).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(doc.activeElement?.id).toBe('composer-email'));
    await vi.waitFor(() => expect(oldDialog.isConnected).toBe(false));
    expect(doc.querySelector('#composer-input')?.textContent).toBe('instalaciones');
    expect(doc.querySelectorAll('[role="dialog"]')).toHaveLength(1);

    expect(controller.close('contact-composer')).toBe(true);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('refuses replacement without detail, without its owned entry, or when a second layer is stacked', () => {
    const replace = vi.spyOn(win.history, 'replaceState');
    expect(controller.replace('contact-composer')).toBe(false);
    expect(controller.replace('privacy-notice')).toBe(false);
    controller.open('mobile-menu');
    expect(controller.replace('contact-composer')).toBe(false);
    vi.spyOn(win.history, 'back').mockImplementation(() => undefined);
    controller.close('mobile-menu');
    win.dispatchEvent(new PopStateEvent('popstate'));

    currentDetail();
    win.history.replaceState(null, '', '/');
    replace.mockClear();
    expect(controller.replace('contact-composer')).toBe(false);
    expect(controller.active()).toBe('project-detail');
    expect(replace).not.toHaveBeenCalled();

    win.history.replaceState({ kvaLayer: 'project-detail' }, '');
    expect(controller.replace('contact-composer')).toBe(true);
    expect(controller.open('privacy-notice')).toBe(true);
    expect(controller.close('contact-composer')).toBe(false);
    expect(controller.replace('contact-composer')).toBe(false);
    expect(controller.active()).toBe('privacy-notice');
  });

  it('browser Back releases the replacement and notifies composer handlers only', async () => {
    currentDetail();
    const handler = vi.fn();
    controller.onBack(handler);
    const back = vi.spyOn(win.history, 'back');
    controller.replace('contact-composer');
    win.dispatchEvent(new PopStateEvent('popstate'));

    expect(handler).toHaveBeenCalledExactlyOnceWith('contact-composer');
    expect(back).not.toHaveBeenCalled();
    expect(app.hasAttribute('inert')).toBe(false);
    expect(controller.active()).toBeNull();
    await vi.waitFor(() => expect(doc.querySelector('[role="dialog"]')).toBeNull());
  });
});

describe('LayerController stack (3.2-AC-03, AD-5)', () => {
  let controller: LayerController;
  let win: Window;
  let doc: Document;
  let app: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: OVERLAY_COMPONENTS,
          useValue: { 'contact-composer': FakeComposer, 'privacy-notice': FakePrivacy },
        },
      ],
    });
    doc = TestBed.inject(DOCUMENT);
    win = doc.defaultView as Window;
    win.history.replaceState(null, '', '/');
    app = doc.createElement('div');
    app.innerHTML = '<main></main><footer></footer>';
    doc.body.append(app);
    controller = TestBed.inject(LayerController);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    controller.ngOnDestroy();
    app.remove();
    win.history.replaceState(null, '', '/');
  });

  const key = (name: string) =>
    doc.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
    );
  const panels = () => doc.querySelectorAll('.cdk-overlay-container .mat-mdc-dialog-container');
  const backdrops = () => Array.from(doc.querySelectorAll<HTMLElement>('.cdk-overlay-backdrop'));
  const container = () => doc.querySelector('.cdk-overlay-container') as HTMLElement;

  it('opens the notice alone like any modal: labelled by its title, focus on the body', async () => {
    const push = vi.spyOn(win.history, 'pushState');

    expect(controller.open('privacy-notice')).toBe(true);
    TestBed.tick();
    const dialog = doc.querySelector('.cdk-overlay-container [role="dialog"]') as HTMLElement;

    expect(push).toHaveBeenCalledTimes(1);
    expect(win.history.state).toEqual({ kvaLayer: 'privacy-notice' });
    expect(dialog.getAttribute('aria-labelledby')).toBe('privacy-title');
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    const pane = doc.querySelector('.cdk-overlay-pane.kva-privacy-panel') as HTMLElement;
    const wrapper = pane.parentElement as HTMLElement;
    expect(pane).not.toBeNull();
    expect(wrapper.style.justifyContent).toBe('center');
    expect(wrapper.style.alignItems).toBe('center');
    expect(app.hasAttribute('inert')).toBe(true);
    await vi.waitFor(() => expect(doc.activeElement?.id).toBe('privacy-body'));
  });

  it('stacks the notice over the composer: second entry, own scrim, composer overlay inert', () => {
    const push = vi.spyOn(win.history, 'pushState');
    controller.open('contact-composer');
    TestBed.tick();
    const composerNodes = Array.from(container().children);

    expect(controller.open('privacy-notice')).toBe(true);
    TestBed.tick();

    expect(push).toHaveBeenCalledTimes(2);
    expect(win.history.state).toEqual({ kvaLayer: 'privacy-notice' });
    expect(controller.active()).toBe('privacy-notice');
    expect(doc.documentElement.getAttribute('data-kva-layer')).toBe('privacy-notice');
    expect(panels()).toHaveLength(2);
    expect(backdrops()).toHaveLength(2);
    for (const node of composerNodes) expect(node.hasAttribute('inert')).toBe(true);
    const added = Array.from(container().children).filter((node) => !composerNodes.includes(node));
    expect(added.length).toBeGreaterThan(0);
    for (const node of added) expect(node.hasAttribute('inert')).toBe(false);
    expect(app.hasAttribute('inert')).toBe(true);
  });

  it('refuses a third overlay and any other stack', () => {
    const push = vi.spyOn(win.history, 'pushState');
    controller.open('contact-composer');
    controller.open('privacy-notice');

    expect(controller.open('contact-composer')).toBe(false);
    expect(controller.open('privacy-notice')).toBe(false);
    expect(controller.open('mobile-menu')).toBe(false);
    expect(push).toHaveBeenCalledTimes(2);

    controller.ngOnDestroy();
    push.mockClear();
    controller.open('privacy-notice');
    expect(controller.open('contact-composer')).toBe(false);
    expect(controller.open('privacy-notice')).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
    expect(controller.active()).toBe('privacy-notice');

    controller.ngOnDestroy();
    push.mockClear();
    controller.open('mobile-menu');
    expect(controller.open('privacy-notice')).toBe(false);
    expect(push).toHaveBeenCalledTimes(1);
    expect(controller.active()).toBe('mobile-menu');
  });

  it('closes only the topmost: composer stays open, its inert is released, one entry consumed', async () => {
    controller.open('contact-composer');
    TestBed.tick();
    const composerNodes = Array.from(container().children);
    controller.open('privacy-notice');
    TestBed.tick();
    const back = vi.spyOn(win.history, 'back');

    expect(controller.close('contact-composer')).toBe(false);
    expect(controller.close('privacy-notice')).toBe(true);

    expect(back).toHaveBeenCalledTimes(1);
    expect(controller.active()).toBe('contact-composer');
    expect(doc.documentElement.getAttribute('data-kva-layer')).toBe('contact-composer');
    for (const node of composerNodes) expect(node.hasAttribute('inert')).toBe(false);
    expect(app.hasAttribute('inert')).toBe(true);
    await vi.waitFor(() => expect(panels()).toHaveLength(1));
    expect(doc.querySelector('#composer-email')).not.toBeNull();
    expect(doc.querySelector('#privacy-body')).toBeNull();
  });

  it('browser Back closes only the notice, notifies once and calls no back()', async () => {
    const handler = vi.fn();
    controller.onBack(handler);
    controller.open('contact-composer');
    controller.open('privacy-notice');
    TestBed.tick();
    const back = vi.spyOn(win.history, 'back');

    win.dispatchEvent(new PopStateEvent('popstate'));

    expect(handler).toHaveBeenCalledExactlyOnceWith('privacy-notice');
    expect(back).not.toHaveBeenCalled();
    expect(controller.active()).toBe('contact-composer');
    expect(app.hasAttribute('inert')).toBe(true);
    await vi.waitFor(() => expect(panels()).toHaveLength(1));

    win.dispatchEvent(new PopStateEvent('popstate'));
    expect(handler).toHaveBeenLastCalledWith('contact-composer');
    expect(controller.active()).toBeNull();
    expect(app.hasAttribute('inert')).toBe(false);
  });

  it('reports Esc and scrim dismissals for the topmost only', () => {
    const handler = vi.fn();
    controller.onDismiss(handler);
    controller.open('contact-composer');
    controller.open('privacy-notice');
    TestBed.tick();

    key('Escape');
    backdrops()[0].click();
    backdrops()[1].click();

    expect(handler.mock.calls).toEqual([
      ['privacy-notice', 'escape', false],
      ['privacy-notice', 'scrim', false],
    ]);
  });

  it('keeps focus in the dialog on a scrim press and ignores other presses', () => {
    controller.open('contact-composer');
    controller.open('privacy-notice');
    TestBed.tick();
    const press = (backdrop: HTMLElement) => {
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });
      backdrop.dispatchEvent(event);
      return event.defaultPrevented;
    };

    expect(press(backdrops()[1])).toBe(true);
    expect(press(doc.body)).toBe(false);
  });

  it('gives Esc back to the composer once the notice is closed', () => {
    const handler = vi.fn();
    controller.onDismiss(handler);
    controller.open('contact-composer');
    controller.open('privacy-notice');
    TestBed.tick();
    controller.close('privacy-notice');

    key('Escape');

    expect(handler.mock.calls).toEqual([['contact-composer', 'escape', false]]);
  });

  it('keeps the select guard of the composer out of the notice and restores it afterwards', () => {
    const handler = vi.fn();
    controller.onDismiss(handler);
    controller.open('contact-composer');
    TestBed.tick();
    const select = doc.querySelector('#sel') as HTMLSelectElement;
    select.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
    controller.open('privacy-notice');
    TestBed.tick();

    key('Escape');
    expect(handler.mock.calls[0]).toEqual(['privacy-notice', 'escape', false]);

    controller.close('privacy-notice');
    key('Escape');
    expect(handler.mock.calls[1]).toEqual(['contact-composer', 'escape', false]);
  });

  it('closing the composer dialog from outside while the notice is up leaves the notice open', async () => {
    controller.open('contact-composer');
    controller.open('privacy-notice');
    TestBed.tick();
    const composer = TestBed.inject(MatDialog).openDialogs[0];

    composer.close();

    await vi.waitFor(() => expect(panels()).toHaveLength(1));
    expect(controller.active()).toBe('privacy-notice');
    expect(doc.querySelector('#privacy-body')).not.toBeNull();
    expect(app.hasAttribute('inert')).toBe(true);

    controller.close('privacy-notice');
    expect(app.hasAttribute('inert')).toBe(false);
  });

  it('releases every frame when destroyed with a stack open', async () => {
    controller.open('contact-composer');
    controller.open('privacy-notice');
    TestBed.tick();

    controller.ngOnDestroy();
    TestBed.tick();

    expect(controller.active()).toBeNull();
    expect(app.hasAttribute('inert')).toBe(false);
    expect(doc.documentElement.hasAttribute('data-kva-layer')).toBe(false);
    await vi.waitFor(() => expect(panels()).toHaveLength(0));
  });

  it('provides OVERLAY_INPUT via a child injector when passed, omits it when absent, and isolates stacked dialogs (3.4-AC-01)', async () => {
    expect(controller.open('contact-composer', { serviceId: 'instalaciones' })).toBe(true);
    TestBed.tick();
    expect(doc.querySelector('#composer-input')?.textContent?.trim()).toBe('instalaciones');

    // A stacked Privacy notice without input does not inherit the composer's OVERLAY_INPUT.
    expect(controller.open('privacy-notice')).toBe(true);
    TestBed.tick();
    expect(doc.querySelector('#privacy-input')?.textContent?.trim()).toBe('none');

    controller.close('privacy-notice');
    controller.close('contact-composer');
    await vi.waitFor(() => expect(panels()).toHaveLength(0));

    // Reopening without input receives no OVERLAY_INPUT.
    expect(controller.open('contact-composer')).toBe(true);
    TestBed.tick();
    expect(doc.querySelector('#composer-input')?.textContent?.trim()).toBe('none');
  });
});
