import { provideZonelessChangeDetection } from '@angular/core';
import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { provideTelixon } from '@telixon/angular';
import { installAllRegions } from '@telixon/core/all';
import { PlaygroundDemo } from './playground-demo';

// The demo offers every region, installed once before the application starts.
installAllRegions();

// The demo is a custom element, which lets the playground place it inline and configure it through properties.
const application = await createApplication({
  providers: [provideZonelessChangeDetection(), provideTelixon()],
});
customElements.define(
  'telixon-playground-demo',
  createCustomElement(PlaygroundDemo, { injector: application.injector }),
);
