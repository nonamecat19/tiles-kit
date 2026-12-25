import { HostAttributeToken, inject } from '@angular/core';

export type Flag = boolean | '' | 'true' | 'false' | undefined;
export type Numeric = number | `${number}` | undefined;

export const flag = (value: Flag): boolean | undefined =>
  value === undefined ? undefined : value !== false && value !== 'false';

export const num = (value: Numeric): number | undefined => (value === undefined ? undefined : Number(value));

export const given = (name: string): string | null => inject(new HostAttributeToken(name), { optional: true });
