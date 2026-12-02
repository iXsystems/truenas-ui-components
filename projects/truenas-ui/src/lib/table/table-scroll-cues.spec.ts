import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TnTableTesting } from './table-testing';
import { TnTableComponent } from './table.component';
import { axeScan } from '../a11y/axe-testing';

/**
 * The edge cues' state machine (#414): which cue shows at which scroll position.
 *
 * jsdom has no layout, so the scroller's `scrollWidth`, `clientWidth` and `scrollLeft` are
 * stubbed and a `scroll` event is dispatched by hand. Whether the cues stay at the visible edges,
 * clear the pinned columns and never take a tap is layout, which only the
 * `ScrollEdgeCues` story can check.
 */

interface Row { id: number; name: string }

const ROWS: Row[] = [
  { id: 1, name: 'alpha' },
  { id: 2, name: 'beta' },
];

@Component({
  selector: 'tn-table-scroll-cues-host',
  standalone: true,
  imports: [TnTableComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  // eslint-disable-next-line @angular-eslint/component-max-inline-declarations
  template: `
    <tn-table
      [mobileLayout]="layout()"
      [dataSource]="rows"
      [displayedColumns]="['id', 'name']" />
  `,
})
class TableScrollCuesHostComponent {
  rows = ROWS;
  layout = signal<'scroll' | 'cards'>('scroll');
}

describe('tn-table edge cues (#414)', () => {
  let fixture: ComponentFixture<TableScrollCuesHostComponent>;
  let restoreResizeObserver: () => void;

  const VISIBLE = 400;
  const CONTENT = 900;

  beforeEach(async () => {
    restoreResizeObserver = TnTableTesting.installResizeObserver();
    await TestBed.configureTestingModule({
      imports: [TableScrollCuesHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(TableScrollCuesHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    restoreResizeObserver();
  });

  function scroller(): HTMLElement {
    return fixture.nativeElement.querySelector('.tn-table__scroller') as HTMLElement;
  }

  function cue(side: 'start' | 'end'): HTMLElement | null {
    return fixture.nativeElement.querySelector(`.tn-table__scroll-cue--${side}`);
  }

  function visible(side: 'start' | 'end'): boolean {
    return cue(side)?.classList.contains('tn-table__scroll-cue--visible') ?? false;
  }

  /** Lay the scroller out as `content` wide in a `VISIBLE` box, scrolled to `left`, and scroll. */
  function scrollTo(left: number, content = CONTENT): void {
    const el = scroller();
    Object.defineProperty(el, 'scrollWidth', { value: content, configurable: true });
    Object.defineProperty(el, 'clientWidth', { value: VISIBLE, configurable: true });
    Object.defineProperty(el, 'scrollLeft', { value: left, configurable: true });
    el.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
  }

  it('shows only the end cue at the start', () => {
    scrollTo(0);
    expect(visible('start')).toBe(false);
    expect(visible('end')).toBe(true);
  });

  it('shows both mid-scroll', () => {
    scrollTo(200);
    expect(visible('start')).toBe(true);
    expect(visible('end')).toBe(true);
  });

  it('shows only the start cue at the end', () => {
    scrollTo(CONTENT - VISIBLE);
    expect(visible('start')).toBe(true);
    expect(visible('end')).toBe(false);
  });

  it('treats a fractional shortfall at the end as the end', () => {
    scrollTo(CONTENT - VISIBLE - 0.5);
    expect(visible('end')).toBe(false);
  });

  it('shows neither when the table fits', () => {
    scrollTo(0, VISIBLE);
    expect(visible('start')).toBe(false);
    expect(visible('end')).toBe(false);
  });

  it('re-measures on a resize, not only on scroll', () => {
    scrollTo(0);
    expect(visible('end')).toBe(true);

    Object.defineProperty(scroller(), 'scrollWidth', { value: VISIBLE, configurable: true });
    TnTableTesting.emitContainerWidth(VISIBLE);
    fixture.detectChanges();

    expect(visible('end')).toBe(false);
  });

  it('keeps the end cue clear of a classic vertical scrollbar', () => {
    Object.defineProperty(scroller(), 'offsetWidth', { value: VISIBLE + 15, configurable: true });
    scrollTo(0);
    TnTableTesting.emitContainerWidth(VISIBLE + 15);
    fixture.detectChanges();

    expect(cue('end')?.style.right).toBe('15px');
    expect(cue('start')?.style.left).toBe('0px');
  });

  it('hides the cues from assistive technology', () => {
    expect(cue('start')?.getAttribute('aria-hidden')).toBe('true');
    expect(cue('end')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('leaves axe clean with both cues showing', async () => {
    const el = scroller();
    el.style.overflowX = 'auto';
    scrollTo(200);
    // A resize is what makes the scroll region re-measure and take its tab stop.
    TnTableTesting.emitContainerWidth(VISIBLE);
    fixture.detectChanges();
    expect(visible('start') && visible('end')).toBe(true);
    expect(el.getAttribute('tabindex')).toBe('0');

    const { violations, incomplete, passed } = await axeScan(fixture);

    expect(violations).toEqual([]);
    expect(incomplete).toEqual([]);
    expect(passed).toContain('scrollable-region-focusable');
  });

  it('renders no cues in card mode, which does not scroll sideways', () => {
    fixture.componentInstance.layout.set('cards');
    TnTableTesting.emitContainerWidth(320);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.tn-table__cards')).not.toBeNull();
    expect(cue('start')).toBeNull();
    expect(cue('end')).toBeNull();
  });
});
