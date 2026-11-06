import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { appConfig } from './app.config';
import { LayerController } from './core/layers/layers';
import { ContactComposer } from './features/contact/contact-composer';
import { OVERLAY_COMPONENTS } from './core/layers/overlay-components';
import { PrivacyDialog } from './features/privacy/privacy-dialog';

describe('appConfig overlay registry (3.1-AC-03)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
  });

  afterEach(() => {
    TestBed.inject(LayerController).ngOnDestroy();
    TestBed.inject(DOCUMENT).defaultView?.history.replaceState(null, '', '/');
  });

  it('maps contact-composer to ContactComposer', () => {
    expect(TestBed.inject(OVERLAY_COMPONENTS)['contact-composer']).toBe(ContactComposer);
  });

  it('maps privacy-notice to PrivacyDialog', () => {
    expect(TestBed.inject(OVERLAY_COMPONENTS)['privacy-notice']).toBe(PrivacyDialog);
  });

  it('opens the notice over the composer through the layer controller (3.2-AC-03)', () => {
    const doc = TestBed.inject(DOCUMENT);
    const layers = TestBed.inject(LayerController);

    layers.open('contact-composer');
    expect(layers.open('privacy-notice')).toBe(true);
    TestBed.tick();

    const dialogs = doc.querySelectorAll('.cdk-overlay-container [role="dialog"]');
    expect(dialogs).toHaveLength(2);
    expect(doc.querySelector('.cdk-overlay-container #privacy-body')).not.toBeNull();
    expect(layers.open('privacy-notice')).toBe(false);
  });

  it('opens the composer dialog through the layer controller', () => {
    const doc = TestBed.inject(DOCUMENT);

    expect(TestBed.inject(LayerController).open('contact-composer')).toBe(true);
    TestBed.tick();

    const dialog = doc.querySelector('.cdk-overlay-container [role="dialog"]');
    expect(dialog?.querySelector('#composer-email')).not.toBeNull();
  });
});
