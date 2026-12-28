import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ContentFacade } from './core/content/content-facade';
import { Clients } from './features/clients/clients';
import { Contact } from './features/contact/contact';
import { Footer } from './features/footer/footer';
import { Header } from './features/header/header';
import { SkipLink } from './features/header/skip-link';
import { Hero } from './features/hero/hero';
import { Nosotros } from './features/nosotros/nosotros';
import { Privacy } from './features/privacy/privacy';
import { Projects } from './features/projects/projects';
import { Services } from './features/services/services';
import { Trust } from './features/trust/trust';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Clients,
    Contact,
    Footer,
    Header,
    Hero,
    Nosotros,
    Privacy,
    Projects,
    Services,
    SkipLink,
    Trust,
  ],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  private readonly content = inject(ContentFacade);
  protected readonly site = this.content.site;
  protected readonly showServices = this.content.visibleSections.includes('servicios');
  protected readonly showProjects = this.content.visibleSections.includes('proyectos');
  protected readonly showNosotros = this.content.visibleSections.includes('nosotros');
  protected readonly showTrust = this.content.visibleSections.includes('confianza');
  protected readonly nosotros = this.content.nosotros;
  protected readonly trust = this.content.trust;
  protected readonly clients = this.content.clients;
  protected readonly trustTitle = this.content.format('trustTitle');

  constructor() {
    inject(Title).setTitle(this.site.pageTitle);
    inject(Meta).updateTag({ name: 'description', content: this.site.description });
  }
}
