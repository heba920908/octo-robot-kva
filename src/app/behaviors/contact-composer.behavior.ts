import type { BehaviorModel } from './behavior-model';

export type ContactComposerField = 'email' | 'service' | 'consent';
export type ComposerEmailError = 'required' | 'invalid';
export type ComposerRequiredError = 'required';

export interface ComposerDraftValues {
  readonly email: string;
  readonly serviceId: string;
  readonly consent: boolean;
}

export interface ComposerDirtyFields {
  readonly email: boolean;
  readonly service: boolean;
  readonly consent: boolean;
}

export interface ComposerFieldErrors {
  readonly email: ComposerEmailError | null;
  readonly service: ComposerRequiredError | null;
  readonly consent: ComposerRequiredError | null;
}

interface ComposerStateBase {
  readonly draft: ComposerDraftValues;
  readonly dirty: ComposerDirtyFields;
  readonly errors: ComposerFieldErrors;
}

export type ContactComposerState =
  | ({ readonly kind: 'pristine' } & ComposerStateBase)
  | ({ readonly kind: 'editing' } & ComposerStateBase)
  | ({ readonly kind: 'field-error' } & ComposerStateBase)
  | ({ readonly kind: 'submitted' } & ComposerStateBase);

export type ContactComposerEvent =
  | { readonly type: 'edit'; readonly field: 'email'; readonly value: string }
  | {
      readonly type: 'edit';
      readonly field: 'service';
      readonly value: string;
      readonly knownServiceIds: readonly string[];
    }
  | { readonly type: 'edit'; readonly field: 'consent'; readonly value: boolean }
  | { readonly type: 'blur'; readonly field: 'email' }
  | {
      readonly type: 'blur';
      readonly field: 'service';
      readonly knownServiceIds: readonly string[];
    }
  | { readonly type: 'blur'; readonly field: 'consent' }
  | {
      readonly type: 'submit';
      readonly knownServiceIds: readonly string[];
      readonly mailtoHref?: string;
      readonly errorSummary?: string;
    }
  | { readonly type: 'edit-again' }
  | { readonly type: 'reopen'; readonly draft?: ComposerDraftValues };

export const COMPOSER_FIELD_ORDER: readonly ContactComposerField[] = Object.freeze([
  'email',
  'service',
  'consent',
]);

export const COMPOSER_FIELD_IDS: Readonly<Record<ContactComposerField, string>> = Object.freeze({
  email: 'composer-email',
  service: 'composer-service',
  consent: 'composer-consent',
});

export const COMPOSER_POST_SUBMIT_HEADING_ID = 'composer-post-submit-heading';

const LEAD_EMAIL_PATTERN = /^[^\s@]+@(?:[^\s@.]+\.)+[^\s@.]{2,}$/;

const NO_DIRTY: ComposerDirtyFields = Object.freeze({
  email: false,
  service: false,
  consent: false,
});

const NO_ERRORS: ComposerFieldErrors = Object.freeze({
  email: null,
  service: null,
  consent: null,
});

const EMPTY_DRAFT: ComposerDraftValues = Object.freeze({
  email: '',
  serviceId: '',
  consent: false,
});

/** Mirrors `isValidLeadEmail` in `core/contact/contact-links.ts` without importing core. */
export function isValidComposerEmail(email: string): boolean {
  return typeof email === 'string' && LEAD_EMAIL_PATTERN.test(email.trim());
}

export function createInitialComposerState(
  draft: ComposerDraftValues = EMPTY_DRAFT,
): ContactComposerState {
  return {
    kind: 'pristine',
    draft: {
      email: draft.email,
      serviceId: draft.serviceId,
      consent: draft.consent,
    },
    dirty: NO_DIRTY,
    errors: NO_ERRORS,
  };
}

function validateEmail(email: string): ComposerEmailError | null {
  const trimmed = email.trim();
  if (trimmed.length === 0) return 'required';
  return LEAD_EMAIL_PATTERN.test(trimmed) ? null : 'invalid';
}

function validateService(
  serviceId: string,
  knownServiceIds: readonly string[],
): ComposerRequiredError | null {
  return serviceId.length > 0 && knownServiceIds.includes(serviceId) ? null : 'required';
}

function validateConsent(consent: boolean): ComposerRequiredError | null {
  return consent === true ? null : 'required';
}

export function validateComposerDraft(
  draft: ComposerDraftValues,
  knownServiceIds: readonly string[],
): ComposerFieldErrors {
  return {
    email: validateEmail(draft.email),
    service: validateService(draft.serviceId, knownServiceIds),
    consent: validateConsent(draft.consent),
  };
}

export function invalidComposerFields(
  errors: ComposerFieldErrors,
): readonly ContactComposerField[] {
  return COMPOSER_FIELD_ORDER.filter((field) => errors[field] !== null);
}

function hasErrors(errors: ComposerFieldErrors): boolean {
  return errors.email !== null || errors.service !== null || errors.consent !== null;
}

function nonBlank(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isMailtoHref(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    !/[\s\x00-\x1f\x7f]/.test(value) &&
    /^mailto:[^/?#\s@]+@[^/?#\s@]+/.test(value)
  );
}

function isKnownServiceIds(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.length > 0 && value.every((item) => nonBlank(item));
}

function isDraftValues(value: unknown): value is ComposerDraftValues {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['email'] === 'string' &&
    typeof candidate['serviceId'] === 'string' &&
    typeof candidate['consent'] === 'boolean'
  );
}

function isDirtyFields(value: unknown): value is ComposerDirtyFields {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['email'] === 'boolean' &&
    typeof candidate['service'] === 'boolean' &&
    typeof candidate['consent'] === 'boolean'
  );
}

function isFieldErrors(value: unknown): value is ComposerFieldErrors {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  const email = candidate['email'];
  const service = candidate['service'];
  const consent = candidate['consent'];
  return (
    (email === null || email === 'required' || email === 'invalid') &&
    (service === null || service === 'required') &&
    (consent === null || consent === 'required')
  );
}

function isValidState(state: unknown): state is ContactComposerState {
  if (!state || typeof state !== 'object') return false;
  const candidate = state as Record<string, unknown>;
  const kind = candidate['kind'];
  if (kind !== 'pristine' && kind !== 'editing' && kind !== 'field-error' && kind !== 'submitted') {
    return false;
  }
  if (
    !isDraftValues(candidate['draft']) ||
    !isDirtyFields(candidate['dirty']) ||
    !isFieldErrors(candidate['errors'])
  ) {
    return false;
  }
  const errorsPresent = hasErrors(candidate['errors']);
  if (kind === 'field-error' && !errorsPresent) return false;
  if (kind !== 'field-error' && errorsPresent) return false;
  if (
    kind === 'pristine' &&
    (candidate['dirty'].email || candidate['dirty'].service || candidate['dirty'].consent)
  ) {
    return false;
  }
  if (
    kind === 'submitted' &&
    (!isValidComposerEmail(candidate['draft'].email) ||
      !nonBlank(candidate['draft'].serviceId) ||
      candidate['draft'].consent !== true)
  ) {
    return false;
  }
  return true;
}

export const contactComposer: BehaviorModel<ContactComposerState, ContactComposerEvent> = {
  id: 'contact-composer',
  actor: 'Visitor',
  trigger:
    'Edits, blurs or submits the Contact composer form, returns to edit from post-submit, or reopens the composer',
  preconditions: [
    'JavaScript is enabled and the Contact composer overlay is open',
    'Known Service IDs come from the validated content facade in content order',
  ],
  acceptance: ['3.3-AC-01'],
  transition(state, event) {
    if (!isValidState(state) || !event || typeof event !== 'object') return null;

    switch (event.type) {
      case 'edit': {
        if (state.kind === 'submitted') return null;
        if (event.field === 'email') {
          if (typeof event.value !== 'string') return null;
          const draft: ComposerDraftValues = { ...state.draft, email: event.value };
          const dirty: ComposerDirtyFields = { ...state.dirty, email: true };
          const errors: ComposerFieldErrors =
            state.errors.email !== null
              ? { ...state.errors, email: validateEmail(event.value) }
              : state.errors;
          return {
            state: { kind: hasErrors(errors) ? 'field-error' : 'editing', draft, dirty, errors },
            effects: [],
          };
        }
        if (event.field === 'service') {
          if (typeof event.value !== 'string' || !isKnownServiceIds(event.knownServiceIds)) {
            return null;
          }
          const draft: ComposerDraftValues = { ...state.draft, serviceId: event.value };
          const dirty: ComposerDirtyFields = { ...state.dirty, service: true };
          const errors: ComposerFieldErrors =
            state.errors.service !== null
              ? { ...state.errors, service: validateService(event.value, event.knownServiceIds) }
              : state.errors;
          return {
            state: { kind: hasErrors(errors) ? 'field-error' : 'editing', draft, dirty, errors },
            effects: [],
          };
        }
        if (event.field === 'consent') {
          if (typeof event.value !== 'boolean') return null;
          const draft: ComposerDraftValues = { ...state.draft, consent: event.value };
          const dirty: ComposerDirtyFields = { ...state.dirty, consent: true };
          const errors: ComposerFieldErrors =
            state.errors.consent !== null
              ? { ...state.errors, consent: validateConsent(event.value) }
              : state.errors;
          return {
            state: { kind: hasErrors(errors) ? 'field-error' : 'editing', draft, dirty, errors },
            effects: [],
          };
        }
        return null;
      }

      case 'blur': {
        if (state.kind === 'submitted') return null;
        if (event.field === 'email') {
          if (!state.dirty.email) return null;
          const errors: ComposerFieldErrors = {
            ...state.errors,
            email: validateEmail(state.draft.email),
          };
          return {
            state: {
              kind: hasErrors(errors) ? 'field-error' : 'editing',
              draft: state.draft,
              dirty: state.dirty,
              errors,
            },
            effects: [],
          };
        }
        if (event.field === 'service') {
          if (!isKnownServiceIds(event.knownServiceIds)) return null;
          if (!state.dirty.service) return null;
          const errors: ComposerFieldErrors = {
            ...state.errors,
            service: validateService(state.draft.serviceId, event.knownServiceIds),
          };
          return {
            state: {
              kind: hasErrors(errors) ? 'field-error' : 'editing',
              draft: state.draft,
              dirty: state.dirty,
              errors,
            },
            effects: [],
          };
        }
        if (event.field === 'consent') {
          if (!state.dirty.consent) return null;
          const errors: ComposerFieldErrors = {
            ...state.errors,
            consent: validateConsent(state.draft.consent),
          };
          return {
            state: {
              kind: hasErrors(errors) ? 'field-error' : 'editing',
              draft: state.draft,
              dirty: state.dirty,
              errors,
            },
            effects: [],
          };
        }
        return null;
      }

      case 'submit': {
        if (state.kind === 'submitted' || !isKnownServiceIds(event.knownServiceIds)) return null;
        const errors = validateComposerDraft(state.draft, event.knownServiceIds);
        const invalid = invalidComposerFields(errors);
        if (invalid.length > 0) {
          if (!nonBlank(event.errorSummary)) return null;
          return {
            state: {
              kind: 'field-error',
              draft: state.draft,
              dirty: state.dirty,
              errors,
            },
            effects: [
              { kind: 'focus', target: COMPOSER_FIELD_IDS[invalid[0]] },
              { kind: 'announce', message: event.errorSummary },
            ],
          };
        }
        if (!isMailtoHref(event.mailtoHref)) return null;
        return {
          state: {
            kind: 'submitted',
            draft: state.draft,
            dirty: state.dirty,
            errors: NO_ERRORS,
          },
          effects: [
            { kind: 'navigate', href: event.mailtoHref },
            { kind: 'focus', target: COMPOSER_POST_SUBMIT_HEADING_ID },
          ],
        };
      }

      case 'edit-again':
        if (state.kind !== 'submitted') return null;
        return {
          state: {
            kind: 'editing',
            draft: state.draft,
            dirty: state.dirty,
            errors: NO_ERRORS,
          },
          effects: [{ kind: 'focus', target: COMPOSER_FIELD_IDS.email }],
        };

      case 'reopen': {
        if ('draft' in event && event.draft !== undefined && !isDraftValues(event.draft)) {
          return null;
        }
        const draft = event.draft ?? state.draft;
        return {
          state: createInitialComposerState(draft),
          effects: [],
        };
      }

      default:
        return null;
    }
  },
};
