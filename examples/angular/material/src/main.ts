import { provideZonelessChangeDetection } from '@angular/core';
import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { provideTelixon } from '@telixon/angular';
import { installAllRegions } from '@telixon/core/all';
import { Contact } from './contact';

// The demo offers every region, installed once before the application starts.
installAllRegions();

// The demo is a custom element, which lets the docs place it inline.
const application = await createApplication({
  providers: [provideZonelessChangeDetection(), provideTelixon()],
});
customElements.define('telixon-material-demo', createCustomElement(Contact, { injector: application.injector }));
