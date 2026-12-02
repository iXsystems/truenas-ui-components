import { DestroyRef, NgZone, effect, inject, signal } from '@angular/core';
import type { Signal } from '@angular/core';

/**
 * How far from an edge the scroll position has to be before that edge counts as
 * having hidden content. `scrollLeft` is fractional under zoom and on high-DPI
 * screens, so a table scrolled all the way can read a fraction short of the end.
 */
const EDGE_TOLERANCE_PX = 1;

/** What `tn-table` binds its two edge cues to (#414). */
export interface TnTableScrollCues {
  /** Content is hidden past the start edge: the table is scrolled away from its start. */
  start: Signal<boolean>;
  /** Content is hidden past the end edge. */
  end: Signal<boolean>;
  /**
   * Width of the columns pinned at each edge, so a cue sits just inside them — where the
   * scrolling content disappears — rather than over their controls.
   */
  startInset: Signal<number>;
  endInset: Signal<number>;
  /** Height of a classic horizontal scrollbar, so a cue does not dim it. 0 for overlay scrollbars. */
  bottomInset: Signal<number>;
  /** Re-measure now, for a change no observer sees — see the effect in `tn-table` that calls it. */
  measure(): void;
}

/** Summed width of the sticky cells at one end of the header row, which is what pins a column. */
function pinnedWidth(cells: HTMLElement[], side: 'left' | 'right'): number {
  return cells
    .filter((cell) => {
      const style = getComputedStyle(cell);
      return style.position === 'sticky' && style[side] !== 'auto';
    })
    .reduce((total, cell) => total + cell.getBoundingClientRect().width, 0);
}

/**
 * Track which edges of `tn-table`'s scroller have content hidden past them.
 *
 * Must be called from an injection context. Kept current from three directions:
 * a `scroll` listener for the position, a `ResizeObserver` on the scroller and its
 * direct children for the box and the table growing (rows, columns), and a
 * `MutationObserver` on the scroller's own children for the table being swapped
 * for the card list and back. All of it runs outside the zone; the signals notify
 * Angular when an answer actually changes.
 *
 * Physical left/right, as the pinned columns are: the table has no RTL layout.
 *
 * @param region The scrolling element, read from inside an `effect`.
 */
export function tnTableScrollCues(region: () => HTMLElement | null | undefined): TnTableScrollCues {
  const zone = inject(NgZone);
  const destroyRef = inject(DestroyRef);

  const start = signal(false);
  const end = signal(false);
  const startInset = signal(0);
  const endInset = signal(0);
  const bottomInset = signal(0);

  let attached: HTMLElement | undefined;
  let resize: ResizeObserver | undefined;
  let mutations: MutationObserver | undefined;

  const measurePosition = (element: HTMLElement): void => {
    const hidden = element.scrollWidth - element.clientWidth;
    const scrolled = Math.abs(element.scrollLeft);
    start.set(scrolled > EDGE_TOLERANCE_PX);
    end.set(hidden - scrolled > EDGE_TOLERANCE_PX);
  };

  const measure = (element: HTMLElement): void => {
    measurePosition(element);
    if (typeof getComputedStyle !== 'function') {
      return;
    }
    const headerRow = element.querySelector(':scope > table .tn-table__header-row');
    const cells = headerRow ? (Array.from(headerRow.children) as HTMLElement[]) : [];
    // The scroller has no border, so what its offset box has beyond its client box is a
    // classic scrollbar. A vertical one sits between the pinned end column and the host's edge.
    const verticalScrollbar = Math.max(0, element.offsetWidth - element.clientWidth);
    startInset.set(pinnedWidth(cells, 'left'));
    endInset.set(pinnedWidth(cells, 'right') + verticalScrollbar);
    bottomInset.set(Math.max(0, element.offsetHeight - element.clientHeight));
  };

  const onScroll = (): void => {
    if (attached) {
      measurePosition(attached);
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
    mutations?.disconnect();
    resize = undefined;
    mutations = undefined;
    attached?.removeEventListener('scroll', onScroll);
    attached = undefined;
  };

  effect(() => {
    const element = region() ?? undefined;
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
      if (typeof MutationObserver !== 'undefined') {
        mutations = new MutationObserver(() => {
          observeBoxes(element);
          measure(element);
        });
        mutations.observe(element, { childList: true });
      }
      observeBoxes(element);
    });
    measure(element);
  });

  destroyRef.onDestroy(detach);

  return {
    start: start.asReadonly(),
    end: end.asReadonly(),
    startInset: startInset.asReadonly(),
    endInset: endInset.asReadonly(),
    bottomInset: bottomInset.asReadonly(),
    measure: () => {
      if (attached) {
        measure(attached);
      }
    },
  };
}
