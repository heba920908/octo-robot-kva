import { TestBed } from '@angular/core/testing';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { By } from '@angular/platform-browser';
import type { WritableSignal } from '@angular/core';
import { App } from '../../app';
import { ContentFacade } from '../../core/content/content-facade';
import { LayerController } from '../../core/layers/layers';
import { Projects } from './projects';

describe('Epic 4 integrated Project portfolio', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App, MatIconTestingModule],
    }).compileComponents();
  });

  it('prerenders all Projects and hides only the section and header link when empty (4.1-AC-02/04)', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('#proyectos article')).toHaveLength(9);
    expect(root.querySelectorAll('#proyectos h3')).toHaveLength(9);
    expect(root.querySelector('app-header a[href="#proyectos"]')).not.toBeNull();

    fixture.destroy();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [App, MatIconTestingModule],
    }).compileComponents();
    TestBed.overrideProvider(ContentFacade, {
      useFactory: () =>
        Object.assign(new ContentFacade(), {
          projects: [],
          visibleSections: ['hero', 'servicios', 'contacto'],
        }),
    });
    const empty = TestBed.createComponent(App);
    await empty.whenStable();
    const emptyRoot = empty.nativeElement as HTMLElement;
    expect(emptyRoot.querySelector('#proyectos')).toBeNull();
    expect(emptyRoot.querySelector('app-header a[href="#proyectos"]')).toBeNull();
  });

  it('registers Project detail without exposing modal markup in the static grid (4.3-AC-02/05)', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const grid = fixture.debugElement.query(By.directive(Projects))
      .componentInstance as unknown as {
      enhanced: WritableSignal<boolean>;
    };
    grid.enhanced.set(false);
    fixture.detectChanges();
    expect(root.querySelector('#proyectos [aria-haspopup="dialog"]')).toBeNull();
    await fixture.whenStable();
    expect(root.querySelector('#project-detail-title')).toBeNull();
    expect(TestBed.inject(LayerController).active()).toBeNull();
  });
});
