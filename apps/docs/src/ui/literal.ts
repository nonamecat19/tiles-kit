const WIDTH = 70;

const quote = (text: string): string => `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const key = (name: string): string => (/^(\d+|[a-z_$][\w$]*)$/i.test(name) ? name : quote(name));

export function literal(
  value: unknown,
  { open = false, indent = '' }: { open?: boolean; indent?: string } = {},
): string {
  if (typeof value === 'string') return quote(value);
  if (typeof value !== 'object' || value === null) return String(value);
  const [start, end] = Array.isArray(value) ? ['[', ']'] : ['{', '}'];
  const parts = (at: string): string[] =>
    Array.isArray(value)
      ? value.map((item) => literal(item, { indent: at }))
      : Object.entries(value).flatMap(([name, item]) =>
          item === undefined ? [] : [`${key(name)}: ${literal(item, { indent: at })}`],
        );
  const flat = parts(indent);
  if (!flat.length) return start + end;
  const gap = start === '{' ? ' ' : '';
  const line = `${start}${gap}${flat.join(', ')}${gap}${end}`;
  if (!open && line.length < WIDTH && !line.includes('\n')) return line;
  const inner = `${indent}  `;
  return `${start}\n${parts(inner)
    .map((part) => `${inner}${part},\n`)
    .join('')}${indent}${end}`;
}
