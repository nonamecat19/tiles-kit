import type { Mode, ThemePlace, Tone } from '@tiles-kit/themes';
import { change, safeVar } from './state.ts';
import type { Design } from './state.ts';

export interface Pasted {
  state: Design;
  taken: number;
  skipped: string[];
}

function pieces(text: string, ends: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quoted = '';
  let part = '';
  for (const ch of text) {
    if (quoted) {
      if (ch === quoted) quoted = '';
    } else if (ch === '"' || ch === "'") quoted = ch;
    else if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (!quoted && depth === 0 && ends.includes(ch)) {
      out.push(part);
      part = '';
    } else part += ch;
  }
  out.push(part);
  return out;
}

function placeOf(selector: string): ThemePlace {
  const mode: Mode = /data-mode\s*=\s*["']?dark/.test(selector) ? 'dark' : 'light';
  const tone = /data-tone\s*=\s*["']?([a-d])\b/.exec(selector)?.[1] as Tone | undefined;
  const guest = selector.includes('data-slot');
  if (tone) return { kind: guest ? 'guestTones' : 'tones', mode, tone };
  if (guest) return { kind: 'guest', mode };
  return { kind: selector.includes('data-tile') ? 'tile' : 'root', mode };
}

export function paste(state: Design, css: string): Pasted {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks: [string, string][] = [];
  const outside = text.replace(/([^{};]*)\{([^{}]*)\}/g, (_, selector: string, body: string) => {
    blocks.push([selector, body]);
    return '';
  });
  if (outside.includes('--')) blocks.unshift(['', outside]);
  const result: Pasted = { state, taken: 0, skipped: [] };
  for (const [selector, body] of blocks) {
    const place = placeOf(selector);
    for (const line of pieces(body, ';')) {
      const colon = line.indexOf(':');
      const name = line.slice(0, colon).trim();
      if (colon < 0 || !name) continue;
      const value = line
        .slice(colon + 1)
        .replace(/\s+/g, ' ')
        .trim();
      if (!safeVar(name, value)) {
        result.skipped.push(name);
        continue;
      }
      result.state = change(result.state, place, name, value);
      result.taken++;
    }
  }
  return result;
}
