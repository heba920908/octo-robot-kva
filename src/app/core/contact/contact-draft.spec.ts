import { TestBed } from '@angular/core/testing';
import { readFileSync } from 'node:fs';
import { ContactDraft } from './contact-draft';

describe('ContactDraft (3.1-AC-04, AD-6)', () => {
  it('starts empty with nothing chosen', () => {
    const draft = TestBed.inject(ContactDraft);

    expect(draft.email()).toBe('');
    expect(draft.serviceId()).toBe('');
    expect(draft.consent()).toBe(false);
  });

  it('keeps the values it was given, across injections of the root service', () => {
    const draft = TestBed.inject(ContactDraft);
    draft.setEmail('ana@empresa.com');
    draft.setServiceId('desarrollo-e-ingenieria-de-proyecto');
    draft.setConsent(true);

    const again = TestBed.inject(ContactDraft);
    expect(again.email()).toBe('ana@empresa.com');
    expect(again.serviceId()).toBe('desarrollo-e-ingenieria-de-proyecto');
    expect(again.consent()).toBe(true);
  });

  it('never touches storage, cookies or the network', () => {
    const source = readFileSync('src/app/core/contact/contact-draft.ts', 'utf8');
    const local = vi.spyOn(Storage.prototype, 'setItem');
    const draft = TestBed.inject(ContactDraft);

    draft.setEmail('ana@empresa.com');

    expect(local).not.toHaveBeenCalled();
    expect(source).not.toMatch(/localStorage|sessionStorage|document\.cookie|HttpClient|fetch\(/);
    vi.restoreAllMocks();
  });
});
