import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { PrivacyNoticeCta } from '../../core/contact/privacy-notice-cta';
import { privacyNotice } from '../../core/content/privacy-notice.content';
import { provideKvaIcons } from '../../core/icons/icons';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { PrivacyDialog } from './privacy-dialog';

describe('PrivacyDialog (3.2-AC-02)', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PrivacyDialog],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideKvaIcons()],
    }).compileComponents();
    const fixture = TestBed.createComponent(PrivacyDialog);
    fixture.detectChanges();
    element = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => vi.restoreAllMocks());

  it('renders the Content doc title as an h2 and every section with its paragraphs', () => {
    const title = element.querySelector('h2') as HTMLElement;

    expect(element.querySelectorAll('h2')).toHaveLength(1);
    expect(element.querySelector('h1')).toBeNull();
    expect(title.id).toBe('privacy-title');
    expect(title.textContent?.trim()).toBe(privacyNotice.title);
    expect(Array.from(element.querySelectorAll('h3')).map((h) => h.textContent?.trim())).toEqual(
      privacyNotice.sections.map((section) => section.heading),
    );
    expect(element.querySelectorAll('p')).toHaveLength(
      privacyNotice.sections.reduce((count, section) => count + section.paragraphs.length, 0),
    );
  });

  it('has a focusable scrolling body labelled by the title', () => {
    const body = element.querySelector('#privacy-body') as HTMLElement;

    expect(body.getAttribute('tabindex')).toBe('0');
    expect(body.getAttribute('aria-labelledby')).toBe('privacy-title');
    expect(body.contains(element.querySelector('h3'))).toBe(true);
  });

  it('has a sticky Cerrar bar after the body that asks the adapter to close', () => {
    const close = vi.spyOn(TestBed.inject(PrivacyNoticeCta), 'close').mockReturnValue(true);
    const button = element.querySelector('.dialog-bar button.dialog-close') as HTMLButtonElement;

    button.click();

    expect(button.textContent).toContain('Cerrar');
    expect(button.type).toBe('button');
    expect(element.querySelector('#privacy-body')?.nextElementSibling).toBe(
      element.querySelector('.dialog-bar'),
    );
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('uses only tokens and sticks the bar', () => {
    const styles = readFileSync('src/app/features/privacy/privacy-dialog.scss', 'utf8');

    expect(styles).toMatch(/position:\s*sticky/);
    expect(styles).toContain('--kva-component-privacy-notice-background-color');
    expect(styles).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
