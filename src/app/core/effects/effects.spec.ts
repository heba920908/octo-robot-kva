import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { isMailtoHref as isBehaviorMailtoHref } from '../../behaviors/contact-composer.behavior';
import designTokens from '../schemas/design-tokens.json';
import { LayerController } from '../layers/layers';
import {
  ANNOUNCEMENT_DELAY_MS,
  COPY_STATUS_HOLD_MS,
  EffectRunner,
  isMailtoHref,
  MAILTO_NAVIGATOR,
  type AnnounceEffect,
  type CopyEffect,
} from './effects';

describe('EffectRunner focus, scroll and navigate (1.8-AC-03, AC-04)', () => {
  let runner: EffectRunner;
  let doc: Document;
  let target: HTMLElement;

  beforeEach(() => {
    runner = TestBed.inject(EffectRunner);
    doc = TestBed.inject(DOCUMENT);
    target = doc.createElement('h2');
    target.id = 'contacto-title';
    target.tabIndex = -1;
    target.scrollIntoView = vi.fn();
    doc.body.appendChild(target);
  });

  afterEach(() => {
    target.remove();
    vi.restoreAllMocks();
  });

  it('focuses the target, scrolling only unless preventScroll is requested', () => {
    const focus = vi.spyOn(target, 'focus');

    expect(runner.focus({ kind: 'focus', target: 'contacto-title', preventScroll: true })).toBe(
      true,
    );
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    expect(doc.activeElement).toBe(target);

    runner.focus({ kind: 'focus', target: 'contacto-title' });
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: false });
  });

  it('does nothing for a missing focus or scroll target', () => {
    expect(runner.focus({ kind: 'focus', target: 'ausente' })).toBe(false);
    expect(runner.scroll({ kind: 'scroll', target: 'ausente', instant: false })).toBe(false);
  });

  it.each([
    [false, 'smooth'],
    [true, 'auto'],
  ])('scrolls to the target (instant=%s -> %s)', (instant, behavior) => {
    expect(runner.scroll({ kind: 'scroll', target: 'contacto-title', instant })).toBe(true);

    expect(target.scrollIntoView).toHaveBeenCalledWith({ behavior, block: 'start' });
  });

  it('delegates fragment replacement to the layer controller and never pushes history', () => {
    const replace = vi.spyOn(TestBed.inject(LayerController), 'replaceFragment');

    expect(runner.navigate({ kind: 'navigate', fragment: '#contacto', replace: true })).toBe(true);
    expect(replace).toHaveBeenCalledExactlyOnceWith('#contacto');

    replace.mockClear();
    expect(runner.navigate({ kind: 'navigate', fragment: '#contacto', replace: false })).toBe(
      false,
    );
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('EffectRunner mailto navigate (3.3-AC-04)', () => {
  afterEach(() => vi.restoreAllMocks());

  it('hands off valid mailto: URIs through MAILTO_NAVIGATOR without pushing history', () => {
    const mailtoSpy = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: MAILTO_NAVIGATOR, useValue: mailtoSpy }],
    });
    const runner = TestBed.inject(EffectRunner);
    const replace = vi.spyOn(TestBed.inject(LayerController), 'replaceFragment');
    const pushState = vi.spyOn(window.history, 'pushState');
    const href =
      'mailto:proyectos1@kvainstalaciones.mx?subject=%5Bkvainstalaciones.mx%5D%20Instalaciones&body=Hola%2C%20kVA%3A%0D%0AMe%20interesa%3A%20Instalaciones%0D%0AMi%20correo%3A%20ana%40empresa.com';

    expect(runner.navigate({ kind: 'navigate', href })).toBe(true);
    expect(mailtoSpy).toHaveBeenCalledExactlyOnceWith(href);
    expect(replace).not.toHaveBeenCalled();
    expect(pushState).not.toHaveBeenCalled();
  });

  it.each([
    'https://example.com',
    'http://example.com',
    'javascript:alert(1)',
    'tel:+525640003344',
    '',
    'mailto:',
    'mailto:not-an-email',
    'mailto:/path@b.mx',
    'mailto:?subject=test',
    'mailto:proyectos1@kvainstalaciones.mx with space',
    'mailto:proyectos1@kvainstalaciones.mx\x00',
    'mailto:proyectos1@kvainstalaciones.mx\x1f?subject=x',
    'mailto:proyectos1@kvainstalaciones.mx\x7f',
  ])('rejects non-mailto or malformed navigate href %j and matches behavior guard', (href) => {
    const mailtoSpy = vi.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: MAILTO_NAVIGATOR, useValue: mailtoSpy }],
    });
    const runner = TestBed.inject(EffectRunner);

    expect(isMailtoHref(href)).toBe(false);
    expect(isMailtoHref(href)).toBe(isBehaviorMailtoHref(href));
    expect(runner.navigate({ kind: 'navigate', href })).toBe(false);
    expect(mailtoSpy).not.toHaveBeenCalled();
  });

  it('agrees with contact-composer isMailtoHref on valid mailto URIs', () => {
    const href =
      'mailto:proyectos1@kvainstalaciones.mx?subject=%5Bkvainstalaciones.mx%5D%20Instalaciones';
    expect(isMailtoHref(href)).toBe(true);
    expect(isBehaviorMailtoHref(href)).toBe(true);
  });

  it('default MAILTO_NAVIGATOR factory assigns location.href on browser and no-ops on server', () => {
    const href = 'mailto:proyectos1@kvainstalaciones.mx?subject=Test';
    const browserLocation = { href: '' };
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: DOCUMENT, useValue: { defaultView: { location: browserLocation } } },
      ],
    });
    TestBed.inject(MAILTO_NAVIGATOR)(href);
    expect(browserLocation.href).toBe(href);

    TestBed.resetTestingModule();
    const serverLocation = { href: '' };
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'server' },
        { provide: DOCUMENT, useValue: { defaultView: { location: serverLocation } } },
      ],
    });
    TestBed.inject(MAILTO_NAVIGATOR)(href);
    expect(serverLocation.href).toBe('');
  });
});

describe('EffectRunner layer executor (1.9-AC-03, AC-04, 3.4-AC-01)', () => {
  it('delegates open and close to the layer controller and forwards typed overlay input', () => {
    const runner = TestBed.inject(EffectRunner);
    const layers = TestBed.inject(LayerController);
    const open = vi.spyOn(layers, 'open').mockReturnValue(true);
    const close = vi.spyOn(layers, 'close').mockReturnValue(false);

    expect(runner.layer({ kind: 'layer', action: 'open', overlay: 'mobile-menu' })).toBe(true);
    expect(open).toHaveBeenCalledExactlyOnceWith('mobile-menu');
    expect(close).not.toHaveBeenCalled();

    open.mockClear();
    expect(
      runner.layer({
        kind: 'layer',
        action: 'open',
        overlay: 'contact-composer',
        input: { serviceId: 'instalaciones' },
      }),
    ).toBe(true);
    expect(open).toHaveBeenCalledExactlyOnceWith('contact-composer', {
      serviceId: 'instalaciones',
    });

    expect(runner.layer({ kind: 'layer', action: 'close', overlay: 'mobile-menu' })).toBe(false);
    expect(close).toHaveBeenCalledExactlyOnceWith('mobile-menu');
    vi.restoreAllMocks();
  });

  it('forwards replacement and its input to the controller and preserves refusal (4.5-AC-01)', () => {
    const runner = TestBed.inject(EffectRunner);
    const layers = TestBed.inject(LayerController);
    const replace = vi.spyOn(layers, 'replace').mockReturnValue(true);
    expect(runner.layer({ kind: 'layer', action: 'replace', overlay: 'contact-composer' })).toBe(
      true,
    );
    expect(replace).toHaveBeenCalledExactlyOnceWith('contact-composer');

    replace.mockClear().mockReturnValue(false);
    expect(
      runner.layer({
        kind: 'layer',
        action: 'replace',
        overlay: 'contact-composer',
        input: { serviceId: 'instalaciones' },
      }),
    ).toBe(false);
    expect(replace).toHaveBeenCalledExactlyOnceWith('contact-composer', {
      serviceId: 'instalaciones',
    });
    vi.restoreAllMocks();
  });
});

describe('EffectRunner (1.6-AC-03, AC-04, AC-05)', () => {
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  let runner: EffectRunner;
  let doc: Document;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    runner = TestBed.inject(EffectRunner);
    doc = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    runner.ngOnDestroy();
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard);
    } else {
      delete (navigator as { clipboard?: unknown }).clipboard;
    }
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('copy effect', () => {
    const effect: CopyEffect = {
      kind: 'copy',
      text: 'proyectos1@kvainstalaciones.mx',
    };

    it('writes text via Async Clipboard API and resolves true on success', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        configurable: true,
      });

      const ok = await runner.copy(effect);

      expect(ok).toBe(true);
      expect(writeText).toHaveBeenCalledTimes(1);
      expect(writeText).toHaveBeenCalledWith('proyectos1@kvainstalaciones.mx');
    });

    it('resolves false when navigator.clipboard.writeText rejects', async () => {
      const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        configurable: true,
      });

      const ok = await runner.copy(effect);

      expect(ok).toBe(false);
    });

    it('resolves false when navigator.clipboard is unavailable', async () => {
      Object.defineProperty(navigator, 'clipboard', {
        value: undefined,
        configurable: true,
      });

      const ok = await runner.copy(effect);

      expect(ok).toBe(false);
    });

    it('selects element text via the Selection API for copy-failure fallback', () => {
      const anchor = doc.createElement('a');
      anchor.textContent = 'proyectos1@kvainstalaciones.mx';
      doc.body.appendChild(anchor);
      try {
        const selected = runner.selectElementText(anchor);

        expect(selected).toBe(true);
        expect(doc.getSelection()?.toString()).toBe('proyectos1@kvainstalaciones.mx');
      } finally {
        anchor.remove();
        doc.getSelection()?.removeAllRanges();
      }
    });

    it('returns false gracefully when target element is null or selection fails', () => {
      expect(runner.selectElementText(null)).toBe(false);
      const anchor = doc.createElement('a');
      vi.spyOn(doc, 'getSelection').mockReturnValue(null);
      expect(runner.selectElementText(anchor)).toBe(false);
    });
  });

  describe('announce effect', () => {
    const effect: AnnounceEffect = {
      kind: 'announce',
      message: 'Copiado',
    };

    it('clears the live region immediately, sets message ~100 ms later, and calls onHoldComplete after 2500 ms', () => {
      const values: string[] = ['Previo'];
      const expired = vi.fn();

      runner.announce(effect, (text) => values.push(text), {
        holdMs: COPY_STATUS_HOLD_MS,
        onHoldComplete: expired,
      });

      expect(values).toEqual(['Previo', '']);

      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS - 1);
      expect(values).toEqual(['Previo', '']);

      vi.advanceTimersByTime(1);
      expect(values).toEqual(['Previo', '', 'Copiado']);
      expect(expired).not.toHaveBeenCalled();

      vi.advanceTimersByTime(COPY_STATUS_HOLD_MS - 1);
      expect(expired).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(expired).toHaveBeenCalledTimes(1);
    });

    it('cancels prior timers via the returned cancel handle so no stale callback fires', () => {
      const values: string[] = [];
      const firstHold = vi.fn();
      const secondHold = vi.fn();

      const cancelFirst = runner.announce(effect, (text) => values.push(text), {
        holdMs: COPY_STATUS_HOLD_MS,
        onHoldComplete: firstHold,
      });
      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
      expect(values).toEqual(['', 'Copiado']);

      cancelFirst();
      cancelFirst();
      runner.announce({ kind: 'announce', message: 'Copiado' }, (text) => values.push(text), {
        holdMs: COPY_STATUS_HOLD_MS,
        onHoldComplete: secondHold,
      });
      expect(values).toEqual(['', 'Copiado', '']);

      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
      expect(values).toEqual(['', 'Copiado', '', 'Copiado']);

      vi.advanceTimersByTime(COPY_STATUS_HOLD_MS);
      expect(firstHold).not.toHaveBeenCalled();
      expect(secondHold).toHaveBeenCalledTimes(1);
    });

    it('cancels a pending delay timer at 50 ms via the returned cancel handle and matches design-tokens.json hold duration', () => {
      expect(`${COPY_STATUS_HOLD_MS}ms`).toBe(designTokens.motion['copy-status-hold']);

      const values: string[] = [];
      const firstHold = vi.fn();
      const secondHold = vi.fn();

      const cancelFirst = runner.announce(
        { kind: 'announce', message: 'Primero' },
        (text) => values.push(text),
        {
          holdMs: COPY_STATUS_HOLD_MS,
          onHoldComplete: firstHold,
        },
      );

      vi.advanceTimersByTime(50);
      expect(values).toEqual(['']);

      cancelFirst();
      runner.announce({ kind: 'announce', message: 'Segundo' }, (text) => values.push(text), {
        holdMs: COPY_STATUS_HOLD_MS,
        onHoldComplete: secondHold,
      });
      expect(values).toEqual(['', '']);

      vi.advanceTimersByTime(50);
      expect(values).toEqual(['', '']);

      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS - 50);
      expect(values).toEqual(['', '', 'Segundo']);

      vi.advanceTimersByTime(COPY_STATUS_HOLD_MS);
      expect(firstHold).not.toHaveBeenCalled();
      expect(secondHold).toHaveBeenCalledTimes(1);
    });

    it('keeps concurrent live announcements independent so cancelling composer timers does not disturb Contact (3.3-AC-05)', () => {
      const contactValues: string[] = [];
      const composerValues: string[] = [];
      const contactHold = vi.fn();
      const composerHold = vi.fn();

      runner.announce(
        { kind: 'announce', message: 'Copiado' },
        (text) => contactValues.push(text),
        {
          holdMs: COPY_STATUS_HOLD_MS,
          onHoldComplete: contactHold,
        },
      );

      const cancelComposer = runner.announce(
        { kind: 'announce', message: 'Revisa 1 campo: Tu correo electrónico.' },
        (text) => composerValues.push(text),
        {
          holdMs: COPY_STATUS_HOLD_MS,
          onHoldComplete: composerHold,
        },
      );

      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
      expect(contactValues).toEqual(['', 'Copiado']);
      expect(composerValues).toEqual(['', 'Revisa 1 campo: Tu correo electrónico.']);

      cancelComposer();
      vi.advanceTimersByTime(COPY_STATUS_HOLD_MS);

      expect(contactHold).toHaveBeenCalledTimes(1);
      expect(composerHold).not.toHaveBeenCalled();
    });

    it('announces without hold timeout when holdMs is omitted (failure announcement)', () => {
      const values: string[] = [];
      runner.announce(
        {
          kind: 'announce',
          message: 'No se pudo copiar. Selecciona el correo y cópialo.',
        },
        (text) => values.push(text),
      );

      expect(values).toEqual(['']);
      vi.advanceTimersByTime(ANNOUNCEMENT_DELAY_MS);
      expect(values).toEqual(['', 'No se pudo copiar. Selecciona el correo y cópialo.']);
      vi.advanceTimersByTime(COPY_STATUS_HOLD_MS * 2);
      expect(values).toEqual(['', 'No se pudo copiar. Selecciona el correo y cópialo.']);
    });
  });
});
