import { DestroyRef, NgZone, effect, inject, signal } from '@angular/core';
import type { Signal } from '@angular/core';

/**
 * How far from an edge the scroll position has to be before that edge counts as
 * having hidden tabs. `scrollLeft` is fractional under zoom and on high-DPI screens,
 * so a row scrolled all the way can read a fraction short of the end.
 */
const EDGE_TOLERANCE_PX = 1;

/**
 * What `tn-tabs` binds its two edge cues to (#434). The cues sit at the row's physical
 * edges, as `tn-table`'s do: `start` is the left one and `end` the right, in either direction.
 */
export interface TnTabsScrollCues {
  /** Tabs are hidden past the left edge. */
  start: Signal<boolean>;
  /** Tabs are hidden past the right edge. */
  end: Signal<boolean>;
  /** Re-measure now, for a change no observer sees, such as a tab added or removed. */
  measure(): void;
}

/**
 * Track which edges of `tn-tabs`' horizontal tab row have tabs hidden past them.
 *
 * Must be called from an injection context. Kept current by a `scroll` listener for the
 * position and a `ResizeObserver` on the row and its tabs for the row's box and the
 * tabs' widths. `measure()` re-observes the tabs, so the caller calls it when the set of
 * tabs changes. All of it runs outside the zone; the signals notify Angular when an
 * answer actually changes.
 *
 * @param row The scrolling tab row, or nothing while there is none to watch.
 */
export function tnTabsScrollCues(row: () => HTMLElement | null | undefined): TnTabsScrollCues {
  const zone = inject(NgZone);
  const destroyRef = inject(DestroyRef);

  const start = signal(false);
  const end = signal(false);

  let attached: HTMLElement | undefined;
  let resize: ResizeObserver | undefined;

  const measure = (element: HTMLElement): void => {
    const hidden = element.scrollWidth - element.clientWidth;
    const scrolled = Math.abs(element.scrollLeft);
    // A right-to-left row starts at its right edge and scrolls toward its left, so what has
    // scrolled away is hidden past the left edge in one direction and the right in the other.
    const rtl = typeof getComputedStyle === 'function' && getComputedStyle(element).direction === 'rtl';
    const hiddenLeft = rtl ? hidden - scrolled : scrolled;
    const hiddenRight = rtl ? scrolled : hidden - scrolled;
    start.set(hiddenLeft > EDGE_TOLERANCE_PX);
    end.set(hiddenRight > EDGE_TOLERANCE_PX);
  };

  const onScroll = (): void => {
    if (attached) {
      measure(attached);
    }
  };

  const observeBoxes = (element: HTMLElement): void => {
    if (!resize) {
      return;
    }
    resize.disconnect();
    resize.observe(element);
    Array.from(element.children).forEach((child) => resize?.observe(child));
  };

  const detach = (): void => {
    resize?.disconnect();
    resize = undefined;
    attached?.removeEventListener('scroll', onScroll);
    attached = undefined;
    start.set(false);
    end.set(false);
  };

  effect(() => {
    const element = row() ?? undefined;
    if (element === attached) {
      return;
    }
    detach();
    if (!element) {
      return;
    }
    attached = element;
    zone.runOutsideAngular(() => {
      element.addEventListener('scroll', onScroll, { passive: true });
      if (typeof ResizeObserver !== 'undefined') {
        resize = new ResizeObserver(() => measure(element));
      }
      observeBoxes(element);
    });
    measure(element);
  });

  destroyRef.onDestroy(detach);

  return {
    start: start.asReadonly(),
    end: end.asReadonly(),
    measure: () => {
      if (attached) {
        observeBoxes(attached);
        measure(attached);
      }
    },
  };
}
