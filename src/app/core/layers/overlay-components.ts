import { InjectionToken, type Type } from '@angular/core';

/** Overlays that open as Material dialogs; the Mobile menu is not a dialog. */
export type ModalLayerId = 'contact-composer' | 'project-detail' | 'privacy-notice';

/** Typed input passed to the Contact composer overlay when opened with pre-fill data. */
export interface ContactComposerInput {
  readonly serviceId?: string;
}

/** Typed input passed to the Project detail overlay. */
export interface ProjectDetailInput {
  readonly projectId: string;
  readonly serviceId?: never;
}

/** Map of modal overlay ids to their typed open inputs (AD-1). */
export interface OverlayInputs {
  readonly 'contact-composer': ContactComposerInput;
  readonly 'project-detail': ProjectDetailInput;
}

/** Union of all typed overlay inputs accepted by `LayerController.open`. */
export type OverlayInput = OverlayInputs[keyof OverlayInputs];

/**
 * Provides typed input to an overlay component opened through `LayerController.open(overlay, input)`.
 * Always inject with `{ optional: true }`; absent when opened without input.
 */
export const OVERLAY_INPUT = new InjectionToken<OverlayInput>('OVERLAY_INPUT');

/** Id of the composer's email field; the dialog focuses it on open. */
export const COMPOSER_EMAIL_ID = 'composer-email';
/** Ids of the composer heading and intro that label and describe the dialog. */
export const COMPOSER_TITLE_ID = 'composer-title';
export const COMPOSER_INTRO_ID = 'composer-intro';

/** Ids of the privacy notice heading and scrolling body; the dialog is labelled by the title and focuses the body. */
export const PRIVACY_TITLE_ID = 'privacy-title';
export const PRIVACY_BODY_ID = 'privacy-body';

/** Id of the Project heading that labels and receives initial focus for its dialog. */
export const PROJECT_DETAIL_TITLE_ID = 'project-detail-title';

/** Static dialog presentation per modal; `core/layers` alone turns this into dialog config. */
export interface ModalLayerDefinition {
  readonly panelClass: string;
  readonly backdropClass: string;
  readonly autoFocus: string;
  readonly labelledBy: string;
  readonly describedBy: string | null;
  /** Corner anchors for the dialog; omitted means centered. */
  readonly position?: { readonly top?: string; readonly right?: string };
  /** Fixed dialog height; omitted lets the panel size itself. */
  readonly height?: string;
  readonly width?: string;
  readonly maxHeight?: string;
}

export const MODAL_LAYERS: Readonly<Partial<Record<ModalLayerId, ModalLayerDefinition>>> =
  Object.freeze({
    'contact-composer': {
      panelClass: 'kva-composer-panel',
      backdropClass: 'kva-scrim',
      autoFocus: `#${COMPOSER_EMAIL_ID}`,
      labelledBy: COMPOSER_TITLE_ID,
      describedBy: COMPOSER_INTRO_ID,
      position: { top: '0', right: '0' },
      height: '100%',
    },
    'privacy-notice': {
      panelClass: 'kva-privacy-panel',
      backdropClass: 'kva-scrim',
      autoFocus: `#${PRIVACY_BODY_ID}`,
      labelledBy: PRIVACY_TITLE_ID,
      describedBy: null,
    },
    'project-detail': {
      panelClass: 'kva-project-detail-panel',
      backdropClass: 'kva-scrim',
      autoFocus: `#${PROJECT_DETAIL_TITLE_ID}`,
      labelledBy: PROJECT_DETAIL_TITLE_ID,
      describedBy: null,
      width: '1080px',
      maxHeight: '90vh',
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
