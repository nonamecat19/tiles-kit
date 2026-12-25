import '@angular/compiler';
import { ErrorHandler, provideZonelessChangeDetection } from '@angular/core';
import type { Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';

export async function start(component: Type<unknown>) {
  const app = await bootstrapApplication(component, {
    providers: [
      provideZonelessChangeDetection(),
      document.getElementById('ng-state') ? provideClientHydration() : [],
      { provide: ErrorHandler, useValue: { handleError: (error: unknown) => console.error(String(error)) } },
    ],
  });
  Object.assign(window, { unmount: () => app.destroy() });
}
