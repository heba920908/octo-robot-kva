import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideClientHydration } from '@angular/platform-browser';
import { provideKvaIcons } from './core/icons/icons';
import { OVERLAY_COMPONENTS } from './core/layers/overlay-components';
import { ContactComposer } from './features/contact/contact-composer';
import { PrivacyDialog } from './features/privacy/privacy-dialog';
import { ProjectDetail } from './features/projects/project-detail';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideClientHydration(),
    provideHttpClient(),
    provideKvaIcons(),
    {
      provide: OVERLAY_COMPONENTS,
      useValue: {
        'contact-composer': ContactComposer,
        'privacy-notice': PrivacyDialog,
        'project-detail': ProjectDetail,
      },
    },
  ],
};
