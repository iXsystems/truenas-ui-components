import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TnTabsComponent } from './tabs.component';
import { axeScan } from '../a11y/axe-testing';
import { TnTabComponent } from '../tab/tab.component';
import { TnTabPanelComponent } from '../tab-panel/tab-panel.component';
import { TnTableTesting } from '../table/table-testing';

/**
 * A horizontal tab row that overflows (#434): the selected tab is brought into view, and an
 * edge cue shows on each side with tabs hidden past it.
 *
 * jsdom has no layout, so the row is laid out by hand: five 100px tabs in a 250px row, each
 * tab's box moving left as the row's `scrollLeft` grows. jsdom implements no element
 * `scrollTo`, so the component assigns `scrollLeft`; the specs that check how it scrolls
 * install a `scrollTo` that does the same and records its options. Whether the cues stay at
 * the visible edges and never take a tap is layout, which only the `ScrollingRow` story shows.
 */

const TAB_WIDTH = 100;
const TAB_COUNT = 5;
const VISIBLE = 250;
const CONTENT = TAB_WIDTH * TAB_COUNT;

@Component({
  selector: 'tn-tabs-scroll-host',
  standalone: true,
  imports: [TnTabsComponent, TnTabComponent, TnTabPanelComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  // eslint-disable-next-line @angular-eslint/component-max-inline-declarations
  template: `
    <tn-tabs [selectedIndex]="selectedIndex()" [orientation]="orientation()">
      @for (label of labels; track label) {
        <tn-tab [label]="label" />
      }
      @for (label of labels; track label) {
        <tn-tab-panel>{{ label }} content</tn-tab-panel>
      }
    </tn-tabs>
  `,
})
class TabsScrollHostComponent {
  labels = ['Configuration', 'Portals', 'Initiators', 'Authorized Access', 'Targets'];
  selectedIndex = signal(0);
  orientation = signal<'horizontal' | 'vertical'>('horizontal');
}

describe('tn-tabs horizontal scrolling (#434)', () => {
  let fixture: ComponentFixture<TabsScrollHostComponent>;
  let host: TabsScrollHostComponent;
  let restoreResizeObserver: () => void;

  function row(): HTMLElement {
    return fixture.nativeElement.querySelector('.tn-tabs__header') as HTMLElement;
  }

  function tabButtons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('button[role="tab"]'));
  }

  function rect(left: number, width: number): DOMRect {
    return { left, right: left + width, width, top: 0, bottom: 48, height: 48, x: left, y: 0 } as DOMRect;
  }

  /** Lay the row out as `content` wide in a `VISIBLE` box, with every tab moving as it scrolls. */
  function layOut(content = CONTENT): void {
    const header = row();
    Object.defineProperty(header, 'clientWidth', { value: VISIBLE, configurable: true });
    Object.defineProperty(header, 'scrollWidth', { value: content, configurable: true });
    header.getBoundingClientRect = () => rect(0, VISIBLE);
    const tabs = Array.from(fixture.nativeElement.querySelectorAll('tn-tab')) as HTMLElement[];
    tabs.forEach((tab, i) => {
      tab.getBoundingClientRect = () => rect(i * TAB_WIDTH - header.scrollLeft, TAB_WIDTH);
    });
  }

  /** A `scrollTo` such as a browser's, minus the animation, recording each call's options. */
  function installScrollTo(): jest.Mock {
    const header = row();
    const scrollTo = jest.fn((options: ScrollToOptions) => {
      header.scrollLeft = options.left ?? header.scrollLeft;
      header.dispatchEvent(new Event('scroll'));
    });
    header.scrollTo = scrollTo as unknown as HTMLElement['scrollTo'];
    return scrollTo;
  }

  /** Lets `ngAfterViewInit`'s deferred first measure run, as it does once a page has laid out. */
  async function settle(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
  }

  function cueVisible(side: 'start' | 'end'): boolean {
    const cue = fixture.nativeElement.querySelector(`.tn-tabs__scroll-cue--${side}`);
    return cue?.classList.contains('tn-tabs__scroll-cue--visible') ?? false;
  }

  beforeEach(async () => {
    restoreResizeObserver = TnTableTesting.installResizeObserver();
    await TestBed.configureTestingModule({
      imports: [TabsScrollHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(TabsScrollHostComponent);
    host = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
    restoreResizeObserver();
  });

  describe('bringing the selected tab into view', () => {
    it('jumps to a selected tab past the end on first render, without animating', async () => {
      host.selectedIndex.set(4);
      fixture.detectChanges();
      layOut();
      const scrollTo = installScrollTo();

      await settle();

      expect(row().scrollLeft).toBe(CONTENT - VISIBLE);
      expect(scrollTo).toHaveBeenCalledTimes(1);
      expect(scrollTo.mock.calls[0][0]).toEqual({ left: CONTENT - VISIBLE, behavior: 'auto' });
    });

    it('scrolls only as far as needed when selectedIndex changes, and animates', async () => {
      fixture.detectChanges();
      layOut();
      await settle();
      const scrollTo = installScrollTo();

      host.selectedIndex.set(3);
      fixture.detectChanges();

      // Tab 3 spans 300-400 and the row shows 0-250, so its end is brought to the row's end.
      expect(row().scrollLeft).toBe(400 - VISIBLE);
      expect(scrollTo.mock.calls[0][0]).toEqual({ left: 400 - VISIBLE, behavior: 'smooth' });
    });

    it('brings a partly visible tab fully into view when it is clicked', async () => {
      fixture.detectChanges();
      layOut();
      await settle();

      tabButtons()[2].click();
      fixture.detectChanges();

      expect(tabButtons()[2].getAttribute('aria-selected')).toBe('true');
      expect(row().scrollLeft).toBe(300 - VISIBLE);
    });

    it('does not move the row for a tab that is already fully visible', async () => {
      fixture.detectChanges();
      layOut();
      await settle();
      const scrollTo = installScrollTo();

      tabButtons()[1].click();
      fixture.detectChanges();

      expect(tabButtons()[1].getAttribute('aria-selected')).toBe('true');
      expect(scrollTo).not.toHaveBeenCalled();
      expect(row().scrollLeft).toBe(0);
    });

    it('scrolls back toward the start for a tab hidden past the start edge', async () => {
      host.selectedIndex.set(4);
      fixture.detectChanges();
      layOut();
      await settle();
      expect(row().scrollLeft).toBe(CONTENT - VISIBLE);

      host.selectedIndex.set(1);
      fixture.detectChanges();

      expect(row().scrollLeft).toBe(TAB_WIDTH);
    });

    it('does not animate for a user who prefers reduced motion', async () => {
      const original = window.matchMedia;
      window.matchMedia = jest.fn((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
      })) as unknown as typeof window.matchMedia;
      try {
        fixture.detectChanges();
        layOut();
        await settle();
        const scrollTo = installScrollTo();

        host.selectedIndex.set(4);
        fixture.detectChanges();

        expect(scrollTo.mock.calls[0][0]).toEqual({ left: CONTENT - VISIBLE, behavior: 'auto' });
      } finally {
        window.matchMedia = original;
      }
    });

    it('places the highlight bar under the tab in the scrolled row', async () => {
      host.selectedIndex.set(4);
      fixture.detectChanges();
      layOut();
      await settle();

      const bar = fixture.nativeElement.querySelector('.tn-tabs__highlight-bar') as HTMLElement;
      // Absolutely placed in the scrolling row, so measured from its content's start.
      expect(bar.style.left).toBe(`${4 * TAB_WIDTH}px`);
      expect(bar.style.width).toBe(`${TAB_WIDTH}px`);
    });

    it('leaves a vertical group as it was', async () => {
      host.orientation.set('vertical');
      host.selectedIndex.set(4);
      fixture.detectChanges();
      layOut();
      const scrollTo = installScrollTo();

      await settle();

      expect(scrollTo).not.toHaveBeenCalled();
      expect(row().scrollLeft).toBe(0);
      expect(fixture.nativeElement.querySelector('.tn-tabs__scroll-cue')).toBeNull();
    });
  });

  describe('edge cues', () => {
    /** Lay the row out as `content` wide, scrolled to `left`, and scroll. */
    function scrollTo(left: number, content = CONTENT): void {
      layOut(content);
      row().scrollLeft = left;
      row().dispatchEvent(new Event('scroll'));
      fixture.detectChanges();
    }

    beforeEach(() => {
      fixture.detectChanges();
    });

    it('shows only the end cue at the start', () => {
      scrollTo(0);
      expect(cueVisible('start')).toBe(false);
      expect(cueVisible('end')).toBe(true);
    });

    it('shows both mid-scroll', () => {
      scrollTo(100);
      expect(cueVisible('start')).toBe(true);
      expect(cueVisible('end')).toBe(true);
    });

    it('shows only the start cue at the end', () => {
      scrollTo(CONTENT - VISIBLE);
      expect(cueVisible('start')).toBe(true);
      expect(cueVisible('end')).toBe(false);
    });

    it('treats a fractional shortfall at the end as the end', () => {
      scrollTo(CONTENT - VISIBLE - 0.5);
      expect(cueVisible('end')).toBe(false);
    });

    it('shows neither when every tab fits', () => {
      scrollTo(0, VISIBLE);
      expect(cueVisible('start')).toBe(false);
      expect(cueVisible('end')).toBe(false);
    });

    it('re-measures on a resize, not only on scroll', () => {
      scrollTo(0);
      expect(cueVisible('end')).toBe(true);

      Object.defineProperty(row(), 'scrollWidth', { value: VISIBLE, configurable: true });
      TnTableTesting.emitContainerWidth(VISIBLE);
      fixture.detectChanges();

      expect(cueVisible('end')).toBe(false);
    });

    it('shows the left cue at the start of a right-to-left row, where its hidden tabs are', () => {
      row().style.direction = 'rtl';
      scrollTo(0);
      expect(cueVisible('start')).toBe(true);
      expect(cueVisible('end')).toBe(false);
    });

    it('shows the right cue at the end of a right-to-left row', () => {
      row().style.direction = 'rtl';
      // A right-to-left row's scrollLeft runs from 0 down to minus what is hidden.
      scrollTo(-(CONTENT - VISIBLE));
      expect(cueVisible('start')).toBe(false);
      expect(cueVisible('end')).toBe(true);
    });

    it('hides the cues from assistive technology and keeps them out of the tablist', () => {
      const cues = Array.from(fixture.nativeElement.querySelectorAll('.tn-tabs__scroll-cue')) as HTMLElement[];
      expect(cues.length).toBe(2);
      cues.forEach((cue) => {
        expect(cue.getAttribute('aria-hidden')).toBe('true');
        expect(cue.hasAttribute('tabindex')).toBe(false);
        expect(row().contains(cue)).toBe(false);
      });
    });

    it('leaves axe clean with both cues showing', async () => {
      scrollTo(100);
      expect(cueVisible('start') && cueVisible('end')).toBe(true);

      const { violations } = await axeScan(fixture);

      expect(violations).toEqual([]);
    });
  });
});
