import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { ContactCta } from '../../core/contact/contact-cta';
import { ContentFacade } from '../../core/content/content-facade';
import { SectionNavigation } from '../../core/navigation/section-navigation';
import { ResponsiveImage } from '../../shared/responsive-image/responsive-image';

@Component({
  selector: 'app-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ResponsiveImage],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero {
  private readonly content = inject(ContentFacade);
  private readonly navigation = inject(SectionNavigation);
  private readonly contact = inject(ContactCta);

  protected readonly hero = this.content.hero;
  protected readonly backgroundImage = this.content.images['cover-blueprint-tools'];
  protected readonly logo = this.hero.logo;
  protected readonly logoSrcset = `${this.logo.src} 1x, ${this.logo.src2x} 2x`;
  protected readonly logoAlt = '';
  protected readonly enhanced = signal(false);
  protected readonly showServices = this.content.visibleSections.includes('servicios');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // The CTA listener goes first so navigation skips a click the composer handled.
      destroyRef.onDestroy(this.contact.listen(host));
      destroyRef.onDestroy(this.navigation.listen(host));
      this.enhanced.set(true);
    });
  }
}
