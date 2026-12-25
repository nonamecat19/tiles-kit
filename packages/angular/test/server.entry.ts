import '@angular/compiler';
import { ErrorHandler, provideZonelessChangeDetection } from '@angular/core';
import type { Type } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { SCENES as controls } from './controls.scenes';
import { SCENES as display } from './display.scenes';
import { SCENES as forms } from './forms.scenes';
import { SCENES as mirror } from './mirror.scenes';
import { SCENES as overlays } from './overlays.scenes';
import { SCENES as wall } from './wall.scenes';

const FILES: Record<string, Record<string, Type<unknown>>> = { controls, display, forms, mirror, overlays, wall };

export const stories = Object.entries(FILES).flatMap(([file, scenes]) =>
  Object.keys(scenes).map((story) => [file, story] as const),
);

export async function render(file: string, story: string): Promise<{ html: string; problems: string[] }> {
  const problems: string[] = [];
  const handleError = (error: unknown) => void problems.push(String(error));
  const html = await renderApplication(
    (context) =>
      bootstrapApplication(
        FILES[file]![story]!,
        {
          providers: [
            provideZonelessChangeDetection(),
            provideServerRendering(),
            provideClientHydration(),
            { provide: ErrorHandler, useValue: { handleError } },
          ],
        },
        context,
      ),
    {
      document: `<!doctype html><html lang="en"><head><title>t</title></head><body data-story="${story}"><div id="app"><test-app></test-app></div></body></html>`,
      url: '/',
    },
  );
  return { html, problems };
}
