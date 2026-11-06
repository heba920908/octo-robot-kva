import { InjectionToken, type Type } from '@angular/core';

/** Overlays that open as Material dialogs; the Mobile menu is not a dialog. */
export type ModalLayerId = 'contact-composer' | 'project-detail' | 'privacy-notice';

/** Id of the composer's email field; the dialog focuses it on open. */
export const COMPOSER_EMAIL_ID = 'composer-email';
/** Ids of the composer heading and intro that label and describe the dialog. */
export const COMPOSER_TITLE_ID = 'composer-title';
export const COMPOSER_INTRO_ID = 'composer-intro';

/** Static dialog presentation per modal; `core/layers` alone turns this into dialog config. */
export interface ModalLayerDefinition {
  readonly panelClass: string;
  readonly backdropClass: string;
  readonly autoFocus: string;
  readonly labelledBy: string;
  readonly describedBy: string | null;
}

export const MODAL_LAYERS: Readonly<Partial<Record<ModalLayerId, ModalLayerDefinition>>> =
  Object.freeze({
    'contact-composer': {
      panelClass: 'kva-composer-panel',
      backdropClass: 'kva-scrim',
      autoFocus: `#${COMPOSER_EMAIL_ID}`,
      labelledBy: COMPOSER_TITLE_ID,
      describedBy: COMPOSER_INTRO_ID,
    },
  });

/**
 * Maps modal overlay ids to their feature components. Only the app shell provides it, so core
 * never imports features (AD-1).
 */
export const OVERLAY_COMPONENTS = new InjectionToken<
  Readonly<Partial<Record<ModalLayerId, Type<unknown>>>>
>('OVERLAY_COMPONENTS');

const MODAL_LAYER_IDS: readonly string[] = ['contact-composer', 'project-detail', 'privacy-notice'];

export function isModalLayer(overlay: string): overlay is ModalLayerId {
  return MODAL_LAYER_IDS.includes(overlay);
}
