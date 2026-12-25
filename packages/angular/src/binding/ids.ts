import { APP_ID, Injectable, inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
class Ids {
  private readonly app = inject(APP_ID);
  private last = 0;

  next(): string {
    return `${this.app}-tk-${this.last++}`;
  }
}

export const makeId = (): string => inject(Ids).next();
