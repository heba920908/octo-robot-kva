import { isValidComposerEmail } from '../../behaviors/contact-composer.behavior';
import { formatUiString } from '../content/content-facade';
import { uiStrings } from '../content/ui-strings.content';
import {
  buildComposerMailtoLink,
  buildDirectMailtoLink,
  buildMailtoLink,
  buildTelLink,
  DIRECT_CONTACT_TOPIC,
  isValidLeadEmail,
  LEAD_SUBJECT_TAG,
} from './contact-links';

describe('contact link builder (1.5-AC-02)', () => {
  it('builds the tagged direct mailto link', () => {
    expect(buildMailtoLink({ email: 'proyectos1@kvainstalaciones.mx', topic: 'Contacto' })).toBe(
      'mailto:proyectos1@kvainstalaciones.mx?subject=%5Bkvainstalaciones.mx%5D%20Contacto',
    );
  });

  it('builds the tel link from E.164', () => {
    expect(buildTelLink('+525640003344')).toBe('tel:+525640003344');
  });

  it('owns the Lead tag and agrees with the editorial direct subject string', () => {
    expect(LEAD_SUBJECT_TAG).toBe('[kvainstalaciones.mx]');
    expect(`${LEAD_SUBJECT_TAG} ${DIRECT_CONTACT_TOPIC}`).toBe(uiStrings.mailSubjectDirect.text);
  });

  it('builds the direct contact link with the fixed topic', () => {
    expect(buildDirectMailtoLink('proyectos1@kvainstalaciones.mx')).toBe(
      buildMailtoLink({ email: 'proyectos1@kvainstalaciones.mx', topic: 'Contacto' }),
    );
  });

  it('URL-encodes every value', () => {
    const link = buildMailtoLink({ email: 'a+b@example.mx', topic: 'Cotización & más?' });
    expect(link).toBe(
      'mailto:a%2Bb@example.mx?subject=%5Bkvainstalaciones.mx%5D%20Cotizaci%C3%B3n%20%26%20m%C3%A1s%3F',
    );
    expect(link.split('?')).toHaveLength(2);
  });

  it.each([
    [{ email: '', topic: 'Contacto' }],
    [{ email: '   ', topic: 'Contacto' }],
    [{ email: 'sin-arroba', topic: 'Contacto' }],
    [{ email: 'a@b.mx', topic: ' ' }],
  ])('rejects invalid mailto input %j', (input) => {
    expect(() => buildMailtoLink(input)).toThrow(/invalid/i);
  });

  it.each(['', '5640003344', '+15551234567', '+52 56 4000 3344', '+5256400033', '+520640003344'])(
    'rejects non Mexican E.164 phone %j',
    (phone) => {
      expect(() => buildTelLink(phone)).toThrow(/invalid/i);
    },
  );
});

describe('composer lead email validation and mailto builder (3.3-AC-04)', () => {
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
  ])('matches contact-composer email validation for %j -> %s', (email, expected) => {
    expect(isValidLeadEmail(email)).toBe(expected);
    expect(isValidLeadEmail(email)).toBe(isValidComposerEmail(email));
  });

  it('builds the encoded tagged composer mailto link with CRLF (%0D%0A) line breaks', () => {
    const link = buildComposerMailtoLink({
      to: 'proyectos1@kvainstalaciones.mx',
      service: 'Instalaciones',
      email: '  ana@empresa.com  ',
    });

    expect(link).toBe(
      'mailto:proyectos1@kvainstalaciones.mx' +
        '?subject=%5Bkvainstalaciones.mx%5D%20Instalaciones' +
        '&body=Hola%2C%20kVA%3A%0D%0AMe%20interesa%3A%20Instalaciones%0D%0AMi%20correo%3A%20ana%40empresa.com',
    );
    expect(link).not.toContain('%0A%0A');
    expect(link.match(/%0D%0A/g)).toHaveLength(2);
  });

  it('agrees with uiStrings mailSubjectComposer and mailBody and normalizes LF to CRLF', () => {
    const servicio = 'Desarrollo e Ingeniería de Proyecto';
    const email = 'ing.perez+obra@planta.com.mx';
    const subject = formatUiString(uiStrings.mailSubjectComposer, { servicio });
    const body = formatUiString(uiStrings.mailBody, { servicio, email });

    const fromDefaults = buildComposerMailtoLink({
      to: 'proyectos1@kvainstalaciones.mx',
      service: servicio,
      email,
    });
    const fromStrings = buildComposerMailtoLink({
      to: 'proyectos1@kvainstalaciones.mx',
      service: servicio,
      email,
      subject,
      body,
    });

    expect(fromStrings).toBe(fromDefaults);
    const [, query] = fromStrings.split('?');
    const params = new Map(
      query.split('&').map((pair): [string, string] => {
        const [key, value = ''] = pair.split('=');
        return [key, value];
      }),
    );
    expect(decodeURIComponent(params.get('subject') ?? '')).toBe(
      `[kvainstalaciones.mx] ${servicio}`,
    );
    expect(decodeURIComponent(params.get('body') ?? '')).toBe(
      `Hola, kVA:\r\nMe interesa: ${servicio}\r\nMi correo: ${email}`,
    );
  });

  it('encodes special characters and normalizes mixed line endings in custom body', () => {
    const link = buildComposerMailtoLink({
      to: 'proyectos1@kvainstalaciones.mx',
      service: 'Diseño & Obra?',
      email: 'a+b@empresa.mx',
      body: 'Línea 1\r\nLínea 2\nLínea 3\rLínea 4',
    });

    expect(link.split('?')).toHaveLength(2);
    expect(link).toContain('subject=%5Bkvainstalaciones.mx%5D%20Dise%C3%B1o%20%26%20Obra%3F');
    expect(link).toContain(
      'L%C3%ADnea%201%0D%0AL%C3%ADnea%202%0D%0AL%C3%ADnea%203%0D%0AL%C3%ADnea%204',
    );
  });

  it.each([
    [{ to: 'bad', service: 'Instalaciones', email: 'ana@empresa.com' }],
    [{ to: 'proyectos1@kvainstalaciones.mx', service: '   ', email: 'ana@empresa.com' }],
    [{ to: 'proyectos1@kvainstalaciones.mx', service: 'Instalaciones', email: 'ana@' }],
    [
      {
        to: 'proyectos1@kvainstalaciones.mx',
        service: 'Instalaciones',
        email: 'ana@empresa.com',
        subject: '  ',
      },
    ],
    [
      {
        to: 'proyectos1@kvainstalaciones.mx',
        service: 'Instalaciones',
        email: 'ana@empresa.com',
        body: '  ',
      },
    ],
    [
      {
        to: 'proyectos1@kvainstalaciones.mx',
        service: 'Instalaciones',
        email: 'ana@empresa.com',
        subject: '[kvainstalaciones.mx] Línea 1\nLínea 2',
      },
    ],
    [
      {
        to: 'proyectos1@kvainstalaciones.mx',
        service: 'Instalaciones',
        email: 'ana@empresa.com',
        subject: '[kvainstalaciones.mx] Línea 1\rLínea 2',
      },
    ],
    [
      {
        to: 'proyectos1@kvainstalaciones.mx',
        service: 'Instalaciones',
        email: 'ana@empresa.com',
        subject: 123 as unknown as string,
      },
    ],
    [
      {
        to: 'proyectos1@kvainstalaciones.mx',
        service: 'Instalaciones',
        email: 'ana@empresa.com',
        body: null as unknown as string,
      },
    ],
  ])('rejects invalid composer mailto input %j', (input) => {
    expect(() => buildComposerMailtoLink(input)).toThrow(/invalid/i);
  });
});
