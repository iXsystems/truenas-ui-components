import { InjectionToken } from '@angular/core';
import type { Signal } from '@angular/core';

/**
 * The surface a component is projected onto, published over DI by `tn-card` so content can
 * adapt to it without the consumer saying anything (#421).
 *
 * `tn-table`'s cards are filled with `--tn-bg2`, which sets them apart from the page
 * (`--tn-bg1`) and from nothing at all on a default `tn-card`, which is filled with `--tn-bg2`
 * too. The table injects this optionally — absent outside a card — and outlines its cards while
 * {@link filledBg2} is true.
 */
export interface TnSurface {
  /**
   * Whether the nearest filled surface is `--tn-bg2`. A `tn-card` with `[background]="false"`
   * fills nothing, so it reports the surface around it instead.
   */
  filledBg2: Signal<boolean>;
}

/** DI token under which `tn-card` exposes its {@link TnSurface} to its projected content. */
export const TN_SURFACE = new InjectionToken<TnSurface>('TN_SURFACE');
