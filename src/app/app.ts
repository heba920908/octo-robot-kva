import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ContentFacade } from './core/content/content-facade';
import { Contact } from './features/contact/contact';
import { Footer } from './features/footer/footer';
import { Header } from './features/header/header';
import { SkipLink } from './features/header/skip-link';
import { Hero } from './features/hero/hero';
import { Privacy } from './features/privacy/privacy';
import { Projects } from './features/projects/projects';
import { Services } from './features/services/services';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Contact, Footer, Header, Hero, Privacy, Projects, Services, SkipLink],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly content = inject(ContentFacade);
  protected readonly site = this.content.site;
  protected readonly showServices = this.content.visibleSections.includes('servicios');
  protected readonly showProjects = this.content.visibleSections.includes('proyectos');

  constructor() {
    inject(Title).setTitle(this.site.pageTitle);
    inject(Meta).updateTag({ name: 'description', content: this.site.description });
  }
}
