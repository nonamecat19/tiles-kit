import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCompilerHost, formatDiagnostics, performCompilation, readConfiguration } from '@angular/compiler-cli';
import type { Plugin } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export function angular(entry: string | readonly string[], config: string): Plugin {
  const scripts = new Map<string, string>();
  const types = new Map<string, string>();
  const rootNames = [entry].flat().map((one) => resolve(root, one));
  return {
    name: 'tiles-kit-angular',
    enforce: 'pre',
    buildStart() {
      if (scripts.size) return;
      const { options, errors } = readConfiguration(resolve(root, config));
      const outDir = resolve(root, 'dist/types');
      Object.assign(options, { noEmit: false, allowImportingTsExtensions: false, outDir });
      options.rootDir ??= resolve(root, '../..');
      const host = createCompilerHost({ options });
      host.writeFile = (name, text, _, __, sources) => {
        if (name.endsWith('.d.ts')) types.set(`types/${relative(outDir, name)}`, text);
        else for (const { fileName } of sources ?? []) scripts.set(fileName, text);
      };
      const { diagnostics } = performCompilation({ rootNames, options, host });
      const problems = [...errors, ...diagnostics];
      if (problems.length) this.error(formatDiagnostics(problems));
    },
    load: (id) => scripts.get(id),
    generateBundle() {
      for (const [fileName, source] of types) this.emitFile({ type: 'asset', fileName, source });
    },
  };
}
