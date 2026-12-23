export const LEAD_SUBJECT_TAG = '[kvainstalaciones.mx]';
export const DIRECT_CONTACT_TOPIC = 'Contacto';

const mexicanE164 = /^\+52[1-9][0-9]{9}$/;
const mailbox = /^[^\s@]+@[^\s@]+$/;
const leadEmail = /^[^\s@]+@(?:[^\s@.]+\.)+[^\s@.]{2,}$/;

export function isValidLeadEmail(email: string): boolean {
  return typeof email === 'string' && leadEmail.test(email.trim());
}

export interface MailtoInput {
  readonly email: string;
  readonly topic: string;
}

export interface ComposerMailtoInput {
  readonly to: string;
  readonly service: string;
  readonly email: string;
  readonly subject?: string;
  readonly body?: string;
}

export function buildMailtoLink({ email, topic }: MailtoInput): string {
  if (!mailbox.test(email) || topic.trim().length === 0) {
    throw new Error('Invalid mailto input: expected an email address and a topic');
  }
  const address = encodeURIComponent(email).replace(/%40/g, '@');
  return `mailto:${address}?subject=${encodeURIComponent(`${LEAD_SUBJECT_TAG} ${topic}`)}`;
}

export function buildDirectMailtoLink(email: string): string {
  return buildMailtoLink({ email, topic: DIRECT_CONTACT_TOPIC });
}

export function buildComposerMailtoLink({
  to,
  service,
  email,
  subject,
  body,
}: ComposerMailtoInput): string {
  const recipient = typeof to === 'string' ? to.trim() : '';
  const serviceName = typeof service === 'string' ? service.trim() : '';
  const visitorEmail = typeof email === 'string' ? email.trim() : '';
  if (!isValidLeadEmail(recipient) || serviceName.length === 0 || !isValidLeadEmail(visitorEmail)) {
    throw new Error('Invalid composer mailto input: expected recipient, service and visitor email');
  }
  if (subject !== undefined && typeof subject !== 'string') {
    throw new Error('Invalid composer mailto input: subject must be a string');
  }
  if (body !== undefined && typeof body !== 'string') {
    throw new Error('Invalid composer mailto input: body must be a string');
  }
  const resolvedSubject =
    subject === undefined ? `${LEAD_SUBJECT_TAG} ${serviceName}` : subject.trim();
  const resolvedBody =
    body === undefined
      ? `Hola, kVA:\r\nMe interesa: ${serviceName}\r\nMi correo: ${visitorEmail}`
      : body.trim();
  if (resolvedSubject.length === 0 || /[\r\n]/.test(resolvedSubject) || resolvedBody.length === 0) {
    throw new Error('Invalid composer mailto input: subject and body must be non-empty');
  }
  const normalizedBody = resolvedBody.replace(/\r\n|\r|\n/g, '\r\n');
  const address = encodeURIComponent(recipient).replace(/%40/g, '@');
  return `mailto:${address}?subject=${encodeURIComponent(resolvedSubject)}&body=${encodeURIComponent(normalizedBody)}`;
}

export function buildTelLink(e164: string): string {
  if (!mexicanE164.test(e164)) throw new Error('Invalid phone: expected a Mexican E.164 number');
  return `tel:${e164}`;
}
