import { TestBed } from '@angular/core/testing';
import { clientGroups } from '../../core/content/clients.content';
import { ContentFacade } from '../../core/content/content-facade';
import { uiStrings } from '../../core/content/ui-strings.content';
import { Clients } from './clients';

describe('Clients populated default (5.3)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Clients],
      providers: [
        {
          provide: ContentFacade,
          useValue: {
            clients: [{ ...clientGroups[0], permission: true }],
            format: () => uiStrings.clientsHeading.text,
          },
        },
      ],
    }).compileComponents();
  });

  it('renders an omitted populated default but not an explicitly empty input', () => {
    const fallback = TestBed.createComponent(Clients);
    fallback.detectChanges();
    expect((fallback.nativeElement as HTMLElement).textContent).toContain(
      'Oficinas Gubernamentales',
    );

    const empty = TestBed.createComponent(Clients);
    empty.componentRef.setInput('groups', []);
    empty.detectChanges();
    expect((empty.nativeElement as HTMLElement).querySelector('.clients')).toBeNull();
  });
});
