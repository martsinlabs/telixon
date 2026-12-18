import { provideZonelessChangeDetection, type ApplicationConfig } from '@angular/core';
import { provideTelixon } from '@telixon/angular';
import { installAllRegions } from '@telixon/core/all';

// The quick start offers every region, installed once before the application starts.
installAllRegions();

export const appConfig: ApplicationConfig = {
  providers: [provideZonelessChangeDetection(), provideTelixon()],
};
