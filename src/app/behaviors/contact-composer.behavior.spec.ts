import { mkdirSync, writeFileSync } from 'node:fs';
import type { BehaviorModel } from './behavior-model';
import {
  COMPOSER_FIELD_IDS,
  COMPOSER_POST_SUBMIT_HEADING_ID,
  contactComposer,
  createInitialComposerState,
  invalidComposerFields,
  isValidComposerEmail,
  validateComposerDraft,
  type ComposerDraftValues,
  type ContactComposerEvent,
  type ContactComposerState,
} from './contact-composer.behavior';

const knownServices = ['instalaciones', 'mantenimiento', 'ingenieria'] as const;
const sampleMailto =
  'mailto:proyectos1@kvainstalaciones.mx?subject=%5Bkvainstalaciones.mx%5D%20Instalaciones&body=Hola%2C%20kVA%3A%0D%0AMe%20interesa%3A%20Instalaciones%0D%0AMi%20correo%3A%20ana%40empresa.com';

const emptyDraft: ComposerDraftValues = { email: '', serviceId: '', consent: false };
const validDraft: ComposerDraftValues = {
  email: '  ana@empresa.com  ',
  serviceId: 'instalaciones',
  consent: true,
};

const pristine = createInitialComposerState(emptyDraft);
const editingValid: ContactComposerState = {
  kind: 'editing',
  draft: validDraft,
  dirty: { email: true, service: true, consent: true },
  errors: { email: null, service: null, consent: null },
};
const fieldErrorAll: ContactComposerState = {
  kind: 'field-error',
  draft: emptyDraft,
  dirty: { email: false, service: false, consent: false },
  errors: { email: 'required', service: 'required', consent: 'required' },
};
const submitted: ContactComposerState = {
  kind: 'submitted',
  draft: validDraft,
  dirty: { email: true, service: true, consent: true },
  errors: { email: null, service: null, consent: null },
};

describe('contact-composer behavior model (3.3-AC-01)', () => {
  it('declares the shared model contract and stable acceptance IDs', () => {
    const model: BehaviorModel<ContactComposerState, ContactComposerEvent> = contactComposer;
    expect(model.id).toBe('contact-composer');
    expect(model.actor.length).toBeGreaterThan(0);
    expect(model.trigger.length).toBeGreaterThan(0);
    expect(model.preconditions.length).toBeGreaterThan(0);
    expect(model.acceptance).toEqual(['3.3-AC-01']);
  });

  it('maps fields and post-submit heading to stable DOM IDs', () => {
    expect(COMPOSER_FIELD_IDS).toEqual({
      email: 'composer-email',
      service: 'composer-service',
      consent: 'composer-consent',
    });
    expect(COMPOSER_POST_SUBMIT_HEADING_ID).toBe('composer-post-submit-heading');
  });

  it.each([
    ['ana@empresa.com', true],
    ['  ana.perez+cotiza@sub.empresa.com.mx  ', true],
    ['a@b.mx', true],
    ['', false],
    ['   ', false],
    ['ana@', false],
    ['ana@empresa', false],
    ['ana@empresa.c', false],
    ['ana@empresa..com', false],
    ['ana@.empresa.com', false],
    ['ana @empresa.com', false],
    ['@empresa.com', false],
  ])('validates email format for %j -> %s', (email, expected) => {
    expect(isValidComposerEmail(email)).toBe(expected);
  });

  it('transitions pristine -> editing on edit without showing errors yet', () => {
    const afterEmail = contactComposer.transition(pristine, {
      type: 'edit',
      field: 'email',
      value: 'ana@',
    });
    expect(afterEmail).toEqual({
      state: {
        kind: 'editing',
        draft: { email: 'ana@', serviceId: '', consent: false },
        dirty: { email: true, service: false, consent: false },
        errors: { email: null, service: null, consent: null },
      },
      effects: [],
    });

    const afterService = contactComposer.transition(afterEmail!.state, {
      type: 'edit',
      field: 'service',
      value: 'instalaciones',
      knownServiceIds: knownServices,
    });
    expect(afterService?.state.kind).toBe('editing');
    expect(afterService?.state.draft.serviceId).toBe('instalaciones');
    expect(afterService?.state.dirty.service).toBe(true);
    expect(afterService?.effects).toEqual([]);

    const afterConsent = contactComposer.transition(afterService!.state, {
      type: 'edit',
      field: 'consent',
      value: true,
    });
    expect(afterConsent?.state.kind).toBe('editing');
    expect(afterConsent?.state.draft.consent).toBe(true);
    expect(afterConsent?.state.dirty.consent).toBe(true);
    expect(afterConsent?.effects).toEqual([]);
  });

  it('returns null when blurring untouched (non-dirty) fields', () => {
    expect(contactComposer.transition(pristine, { type: 'blur', field: 'email' })).toBeNull();
    expect(
      contactComposer.transition(pristine, {
        type: 'blur',
        field: 'service',
        knownServiceIds: knownServices,
      }),
    ).toBeNull();
    expect(contactComposer.transition(pristine, { type: 'blur', field: 'consent' })).toBeNull();
    expect(contactComposer.transition(fieldErrorAll, { type: 'blur', field: 'email' })).toBeNull();
  });

  it('validates edited (dirty) fields on blur without moving focus, and clears errors on valid edit', () => {
    const editedEmail = contactComposer.transition(pristine, {
      type: 'edit',
      field: 'email',
      value: 'ana@',
    })!.state;

    const blurredEmail = contactComposer.transition(editedEmail, { type: 'blur', field: 'email' });
    expect(blurredEmail).toEqual({
      state: {
        kind: 'field-error',
        draft: { email: 'ana@', serviceId: '', consent: false },
        dirty: { email: true, service: false, consent: false },
        errors: { email: 'invalid', service: null, consent: null },
      },
      effects: [],
    });

    const clearedEmail = contactComposer.transition(blurredEmail!.state, {
      type: 'edit',
      field: 'email',
      value: 'ana@empresa.com',
    });
    expect(clearedEmail).toEqual({
      state: {
        kind: 'editing',
        draft: { email: 'ana@empresa.com', serviceId: '', consent: false },
        dirty: { email: true, service: false, consent: false },
        errors: { email: null, service: null, consent: null },
      },
      effects: [],
    });

    const editedEmptyService = contactComposer.transition(clearedEmail!.state, {
      type: 'edit',
      field: 'service',
      value: 'desconocido',
      knownServiceIds: knownServices,
    })!.state;
    const blurredService = contactComposer.transition(editedEmptyService, {
      type: 'blur',
      field: 'service',
      knownServiceIds: knownServices,
    });
    expect(blurredService?.state.kind).toBe('field-error');
    expect(blurredService?.state.errors.service).toBe('required');
    expect(blurredService?.effects).toEqual([]);

    const fixedService = contactComposer.transition(blurredService!.state, {
      type: 'edit',
      field: 'service',
      value: 'instalaciones',
      knownServiceIds: knownServices,
    });
    expect(fixedService?.state.kind).toBe('editing');
    expect(fixedService?.state.errors.service).toBeNull();

    const uncheckedConsent = contactComposer.transition(fixedService!.state, {
      type: 'edit',
      field: 'consent',
      value: false,
    })!.state;
    const blurredConsent = contactComposer.transition(uncheckedConsent, {
      type: 'blur',
      field: 'consent',
    });
    expect(blurredConsent?.state.kind).toBe('field-error');
    expect(blurredConsent?.state.errors.consent).toBe('required');
    expect(blurredConsent?.effects).toEqual([]);

    const fixedConsent = contactComposer.transition(blurredConsent!.state, {
      type: 'edit',
      field: 'consent',
      value: true,
    });
    expect(fixedConsent?.state.kind).toBe('editing');
    expect(fixedConsent?.state.errors.consent).toBeNull();
  });

  it.each<[string, ComposerDraftValues, string, string]>([
    [
      'all three missing',
      { email: '', serviceId: '', consent: false },
      'composer-email',
      'Revisa 3 campos: Tu correo electrónico, Servicio de interés, Aviso de privacidad.',
    ],
    [
      'invalid email only',
      { email: 'ana@', serviceId: 'instalaciones', consent: true },
      'composer-email',
      'Revisa 1 campo: Tu correo electrónico.',
    ],
    [
      'service and consent missing',
      { email: 'ana@empresa.com', serviceId: 'invalido', consent: false },
      'composer-service',
      'Revisa 2 campos: Servicio de interés, Aviso de privacidad.',
    ],
    [
      'consent missing only',
      { email: 'ana@empresa.com', serviceId: 'mantenimiento', consent: false },
      'composer-consent',
      'Revisa 1 campo: Aviso de privacidad.',
    ],
  ])(
    'invalid submit (%s) enters field-error, focuses first invalid field and announces summary',
    (_name, draft, expectedFocus, summary) => {
      const start = createInitialComposerState(draft);
      const expectedErrors = validateComposerDraft(draft, knownServices);
      expect(invalidComposerFields(expectedErrors).length).toBeGreaterThan(0);

      const outcome = contactComposer.transition(start, {
        type: 'submit',
        knownServiceIds: knownServices,
        errorSummary: summary,
      });

      expect(outcome).toEqual({
        state: {
          kind: 'field-error',
          draft,
          dirty: start.dirty,
          errors: expectedErrors,
        },
        effects: [
          { kind: 'focus', target: expectedFocus },
          { kind: 'announce', message: summary },
        ],
      });
    },
  );

  it('valid submit enters submitted and emits navigate mailto then focus post-submit heading', () => {
    const outcome = contactComposer.transition(editingValid, {
      type: 'submit',
      knownServiceIds: knownServices,
      mailtoHref: sampleMailto,
    });

    expect(outcome).toEqual({
      state: submitted,
      effects: [
        { kind: 'navigate', href: sampleMailto },
        { kind: 'focus', target: COMPOSER_POST_SUBMIT_HEADING_ID },
      ],
    });
  });

  it('edit-again returns from submitted to editing with focus on composer-email', () => {
    expect(contactComposer.transition(submitted, { type: 'edit-again' })).toEqual({
      state: {
        kind: 'editing',
        draft: submitted.draft,
        dirty: submitted.dirty,
        errors: { email: null, service: null, consent: null },
      },
      effects: [{ kind: 'focus', target: 'composer-email' }],
    });
  });

  it.each<[string, ContactComposerState]>([
    ['pristine', pristine],
    ['editing', editingValid],
    ['field-error', fieldErrorAll],
    ['submitted', submitted],
  ])('reopen resets %s to pristine keeping draft values and clearing errors/dirty', (_name, s) => {
    expect(contactComposer.transition(s, { type: 'reopen' })).toEqual({
      state: createInitialComposerState(s.draft),
      effects: [],
    });
  });

  it('reopen accepts an updated draft snapshot', () => {
    expect(contactComposer.transition(submitted, { type: 'reopen', draft: validDraft })).toEqual({
      state: createInitialComposerState(validDraft),
      effects: [],
    });
  });

  it.each<[string, unknown, unknown]>([
    ['edit while submitted', submitted, { type: 'edit', field: 'email', value: 'b@c.mx' }],
    ['blur while submitted', submitted, { type: 'blur', field: 'email' }],
    [
      'submit while submitted',
      submitted,
      { type: 'submit', knownServiceIds: knownServices, mailtoHref: sampleMailto },
    ],
    ['edit-again while pristine', pristine, { type: 'edit-again' }],
    ['edit-again while editing', editingValid, { type: 'edit-again' }],
    ['edit-again while field-error', fieldErrorAll, { type: 'edit-again' }],
    ['edit unknown field', pristine, { type: 'edit', field: 'phone', value: '123' }],
    ['edit email non-string', pristine, { type: 'edit', field: 'email', value: 42 }],
    [
      'edit service without knownServiceIds',
      pristine,
      { type: 'edit', field: 'service', value: '' },
    ],
    ['edit consent non-boolean', pristine, { type: 'edit', field: 'consent', value: 'yes' }],
    ['blur unknown field', editingValid, { type: 'blur', field: 'phone' }],
    ['blur service without knownServiceIds', editingValid, { type: 'blur', field: 'service' }],
    ['submit without knownServiceIds', editingValid, { type: 'submit', mailtoHref: sampleMailto }],
    [
      'valid submit without mailtoHref',
      editingValid,
      { type: 'submit', knownServiceIds: knownServices },
    ],
    [
      'valid submit with non-mailto href',
      editingValid,
      { type: 'submit', knownServiceIds: knownServices, mailtoHref: 'https://example.com' },
    ],
    [
      'valid submit with bare mailto:',
      editingValid,
      { type: 'submit', knownServiceIds: knownServices, mailtoHref: 'mailto:' },
    ],
    [
      'invalid submit without errorSummary',
      pristine,
      { type: 'submit', knownServiceIds: knownServices },
    ],
    [
      'invalid submit with blank errorSummary',
      pristine,
      { type: 'submit', knownServiceIds: knownServices, errorSummary: '   ' },
    ],
    ['reopen with malformed draft', submitted, { type: 'reopen', draft: { email: 1 } }],
    ['unknown event type', pristine, { type: 'reset' }],
    ['null event', pristine, null],
    ['null state', null, { type: 'reopen' }],
    ['unknown state kind', { ...pristine, kind: 'closed' }, { type: 'reopen' }],
    [
      'field-error state with no errors',
      { ...pristine, kind: 'field-error' },
      { type: 'edit', field: 'email', value: 'a@b.mx' },
    ],
    [
      'editing state carrying errors',
      { ...fieldErrorAll, kind: 'editing' },
      { type: 'edit', field: 'email', value: 'a@b.mx' },
    ],
    [
      'edit service with empty knownServiceIds',
      pristine,
      { type: 'edit', field: 'service', value: 'instalaciones', knownServiceIds: [] },
    ],
    [
      'blur service with empty knownServiceIds',
      editingValid,
      { type: 'blur', field: 'service', knownServiceIds: [] },
    ],
    [
      'submit with empty knownServiceIds',
      editingValid,
      { type: 'submit', knownServiceIds: [], mailtoHref: sampleMailto },
    ],
    [
      'valid submit with non-email mailto href',
      editingValid,
      { type: 'submit', knownServiceIds: knownServices, mailtoHref: 'mailto:not-an-email' },
    ],
    [
      'valid submit with control character in mailto href',
      editingValid,
      {
        type: 'submit',
        knownServiceIds: knownServices,
        mailtoHref: 'mailto:proyectos1@kvainstalaciones.mx\x00?subject=x',
      },
    ],
    [
      'submitted state with invalid email in draft',
      { ...submitted, draft: { ...validDraft, email: 'ana@' } },
      { type: 'edit-again' },
    ],
    [
      'submitted state with blank serviceId in draft',
      { ...submitted, draft: { ...validDraft, serviceId: '' } },
      { type: 'edit-again' },
    ],
    [
      'submitted state with consent false in draft',
      { ...submitted, draft: { ...validDraft, consent: false } },
      { type: 'edit-again' },
    ],
    [
      'pristine state with dirty fields',
      { ...pristine, dirty: { email: true, service: false, consent: false } },
      { type: 'blur', field: 'email' },
    ],
  ])('returns null for unsupported or malformed pair: %s', (_name, state, event) => {
    expect(
      contactComposer.transition(
        state as unknown as ContactComposerState,
        event as unknown as ContactComposerEvent,
      ),
    ).toBeNull();
  });

  it('is pure and deterministic and does not mutate its inputs', () => {
    const frozenState = Object.freeze({
      ...editingValid,
      draft: Object.freeze({ ...editingValid.draft }),
      dirty: Object.freeze({ ...editingValid.dirty }),
      errors: Object.freeze({ ...editingValid.errors }),
    });
    const frozenEvent = Object.freeze({
      type: 'submit' as const,
      knownServiceIds: Object.freeze([...knownServices]),
      mailtoHref: sampleMailto,
    });
    const first = contactComposer.transition(frozenState, frozenEvent);
    expect(contactComposer.transition(frozenState, frozenEvent)).toEqual(first);
    expect(frozenState).toEqual(editingValid);
  });

  it('records the table cases as a behavior-flow JSONL log', () => {
    const directory = '.agents/workspace/bmad/2026-12-22/3-3';
    mkdirSync(directory, { recursive: true });
    const editedBadEmail = contactComposer.transition(pristine, {
      type: 'edit',
      field: 'email',
      value: 'ana@',
    })!.state;
    const cases: Array<{ from: ContactComposerState; event: ContactComposerEvent; notes: string }> =
      [
        { from: pristine, event: { type: 'blur', field: 'email' }, notes: 'blur untouched email' },
        {
          from: pristine,
          event: { type: 'edit', field: 'email', value: 'ana@' },
          notes: 'edit email to invalid',
        },
        {
          from: editedBadEmail,
          event: { type: 'blur', field: 'email' },
          notes: 'blur dirty invalid email',
        },
        {
          from: pristine,
          event: {
            type: 'submit',
            knownServiceIds: knownServices,
            errorSummary:
              'Revisa 3 campos: Tu correo electrónico, Servicio de interés, Aviso de privacidad.',
          },
          notes: 'invalid submit with 3 fields',
        },
        {
          from: editingValid,
          event: {
            type: 'submit',
            knownServiceIds: knownServices,
            mailtoHref: sampleMailto,
          },
          notes: 'valid submit hands off mailto',
        },
        { from: submitted, event: { type: 'edit-again' }, notes: 'return from post-submit' },
        {
          from: submitted,
          event: { type: 'reopen' },
          notes: 'reopen resets submitted to pristine',
        },
        {
          from: submitted,
          event: { type: 'edit', field: 'email', value: 'otra@empresa.com' },
          notes: 'edit while submitted rejected',
        },
      ];
    const lines = cases.map(({ from, event, notes }) => {
      const outcome = contactComposer.transition(from, event);
      return JSON.stringify({
        ts: new Date().toISOString(),
        behaviorId: contactComposer.id,
        from: from.kind,
        event,
        to: outcome ? outcome.state.kind : null,
        effects: outcome ? outcome.effects : [],
        result: outcome ? 'supported' : 'unsupported',
        notes,
      });
    });
    writeFileSync(`${directory}/contact-composer.jsonl`, `${lines.join('\n')}\n`);
  });
});
