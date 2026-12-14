export type NumberFormat<Args extends unknown[]> = Intl.NumberFormatOptions | ((...args: Args) => string);

export const numberWriter = (
  format: Intl.NumberFormatOptions | undefined,
  locale: string | undefined,
): ((value: number) => string) => {
  const numbers = new Intl.NumberFormat(locale, format);
  return (value) => numbers.format(value);
};
