import { Injectable, signal } from '@angular/core';

/**
 * In-memory Contact draft shared across composer openings (AD-6). It is never written to storage,
 * cookies or the network, so it lasts only as long as the page.
 */
@Injectable({ providedIn: 'root' })
export class ContactDraft {
  private readonly emailState = signal('');
  private readonly serviceIdState = signal('');
  private readonly consentState = signal(false);

  readonly email = this.emailState.asReadonly();
  /** Immutable Service `id`; empty when no Service is chosen. */
  readonly serviceId = this.serviceIdState.asReadonly();
  readonly consent = this.consentState.asReadonly();

  setEmail(value: string): void {
    this.emailState.set(value);
  }

  setServiceId(value: string): void {
    this.serviceIdState.set(value);
  }

  setConsent(value: boolean): void {
    this.consentState.set(value);
  }
}
