import { FocusMonitor, A11yModule } from '@angular/cdk/a11y';
import { LEFT_ARROW, RIGHT_ARROW, UP_ARROW, DOWN_ARROW, HOME, END, ENTER, SPACE } from '@angular/cdk/keycodes';
import { CommonModule } from '@angular/common';
import type { AfterContentInit, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { Component, contentChildren, input, output, ChangeDetectionStrategy, inject, ChangeDetectorRef, viewChild, signal, computed, effect } from '@angular/core';
import { tnTabsScrollCues } from './tabs-scroll-cues';
import { TnTabComponent } from '../tab/tab.component';
import { TnTabPanelComponent } from '../tab-panel/tab-panel.component';
import { TnTestIdDirective, type TnTestIdValue } from '../test-id';

let nextGroupId = 0;

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export interface TabChangeEvent {
  index: number;
  tab: TnTabComponent;
  previousIndex: number;
}

@Component({
  selector: 'tn-tabs',
  standalone: true,
  imports: [CommonModule, A11yModule, TnTabComponent, TnTabPanelComponent, TnTestIdDirective],
  templateUrl: './tabs.component.html',
  styleUrl: './tabs.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TnTabsComponent implements AfterContentInit, AfterViewInit, OnDestroy {
  tabs = contentChildren(TnTabComponent);
  panels = contentChildren(TnTabPanelComponent);
  tabHeader = viewChild.required<ElementRef<HTMLElement>>('tabHeader');

  selectedIndex = input<number>(0);
  orientation = input<'horizontal' | 'vertical'>('horizontal');
  highlightPosition = input<'left' | 'right' | 'top' | 'bottom'>('bottom');
  /**
   * Test-id applied to the root element — the wrapper around the tablist and the panels,
   * not the tablist itself, which is the header inside it. Rendered under whichever
   * attribute name is configured via `TN_TEST_ATTR` (default `data-testid`).
   */
  testId = input<TnTestIdValue>(undefined);

  /**
   * Namespace for the ids this group hands to its tabs and panels, so that two `tn-tabs`
   * on one page cannot both mint `tab-0` and cross-wire each other's `aria-controls` and
   * `aria-labelledby`. See `tab-ids.ts`.
   */
  private readonly groupId = `tn-tabs-${nextGroupId++}`;

  selectedIndexChange = output<number>();
  tabChange = output<TabChangeEvent>();

  // Internal state for selected index (mutable)
  private internalSelectedIndex = signal<number>(0);

  highlightBarLeft = signal<number>(0);
  highlightBarWidth = signal<number>(0);
  highlightBarTop = signal<number>(0);
  highlightBarHeight = signal<number>(0);
  highlightBarVisible = signal<boolean>(false);

  /**
   * Which edges of a horizontal tab row have tabs hidden past them, for the edge cues
   * (#434). The row hides its scrollbar, so without a cue nothing says it scrolls.
   */
  protected scrollCues = tnTabsScrollCues(() =>
    this.orientation() === 'horizontal' ? this.tabHeader().nativeElement : undefined
  );

  /**
   * Whether the first layout has settled, after which bringing the selected tab into view
   * may animate. Before it, the row jumps there, so a page opened on its last tab does not
   * scroll the row in front of the user.
   */
  private viewSettled = false;

  private focusMonitor = inject(FocusMonitor);
  private cdr = inject(ChangeDetectorRef);
  constructor() {
    // Sync input to internal state
    effect(() => {
      this.internalSelectedIndex.set(this.selectedIndex());
    });

    // Reactive child state management - update tabs and panels when selectedIndex changes
    effect(() => {
      const currentIndex = this.internalSelectedIndex();

      const tabs = this.tabs();
      if (tabs && tabs.length > 0) {
        tabs.forEach((tab, i) => {
          tab.isActive.set(i === currentIndex);
        });
      }

      const panels = this.panels();
      if (panels && panels.length > 0) {
        panels.forEach((panel, i) => {
          panel.isActive.set(i === currentIndex);
          if (i === currentIndex) {
            panel.onActivate();
          }
        });
      }

      this.cdr.detectChanges();
    });

    // Listen for tab changes
    effect(() => {
      // Runs on an empty tab set as well, because `initializeTabs` is what clears each
      // panel's `hasTab`: skipping it when the last tab is removed would leave every panel
      // pointing `aria-labelledby` at a tab that no longer exists, which is the dangling
      // reference #232 removed. Both calls below no-op on their own when there are no tabs.
      this.initializeTabs();
      this.updateHighlightBar();
      // Selection by `selectedIndex`, by a click or tap, and a change to the tabs all pass here.
      this.scrollSelectedTabIntoView();
      this.scrollCues.measure();
    });
  }

  ngAfterContentInit() {
    this.initializeTabs();
    this.selectTab(this.internalSelectedIndex());
  }

  ngAfterViewInit() {
    // Wait for next tick to ensure DOM is fully rendered
    setTimeout(() => {
      this.scrollSelectedTabIntoView();
      this.viewSettled = true;
      this.scrollCues.measure();
      this.updateHighlightBar();
      this.highlightBarVisible.set(true);
      this.cdr.detectChanges();
    }, 0);
  }


  ngOnDestroy() {
    this.tabs().forEach(tab => {
      if (tab.elementRef) {
        this.focusMonitor.stopMonitoring(tab.elementRef);
      }
    });
  }

  private initializeTabs() {
    const currentIndex = this.internalSelectedIndex();
    // Tabs and panels are separate content children and nothing pairs them up but their
    // position, so a group can be given more of one than the other. Each side is told
    // whether its opposite number exists, and renders its cross-reference only if it does.
    const tabCount = this.tabs().length;
    const panelCount = this.panels().length;

    this.tabs().forEach((tab, index) => {
      tab.index.set(index);
      tab.groupId.set(this.groupId);
      tab.hasPanel.set(index < panelCount);
      tab.isActive.set(index === currentIndex);
      tab.tabsComponent = this;

      // Set up focus monitoring
      if (tab.elementRef) {
        this.focusMonitor.monitor(tab.elementRef);
      }
    });

    this.panels().forEach((panel, index) => {
      panel.index.set(index);
      panel.groupId.set(this.groupId);
      panel.hasTab.set(index < tabCount);
      panel.isActive.set(index === currentIndex);
    });

    // Trigger change detection to update DOM
    this.cdr.detectChanges();
  }

  selectTab(index: number) {
    const tabs = this.tabs();
    if (index < 0 || index >= tabs.length) {
      return;
    }

    const tab = tabs[index];
    if (tab && tab.disabled()) {
      return;
    }

    const previousIndex = this.internalSelectedIndex();
    this.internalSelectedIndex.set(index);

    // Effect will update child states automatically

    // Update highlight bar
    this.updateHighlightBar();

    // Emit events
    this.selectedIndexChange.emit(index);
    if (tab) {
      this.tabChange.emit({
        index,
        tab,
        previousIndex
      });
    }
  }

  private updateHighlightBar() {
    const tabHeader = this.tabHeader();
    const tabs = this.tabs();
    if (!tabHeader || !tabs || tabs.length === 0) {
      return;
    }

    const activeTab = tabs[this.internalSelectedIndex()];
    if (!activeTab || !activeTab.elementRef) {
      return;
    }

    const tabElement = activeTab.elementRef.nativeElement;
    const headerElement = tabHeader.nativeElement;

    // Get the position and dimensions of the active tab relative to the header
    const tabRect = tabElement.getBoundingClientRect();
    const headerRect = headerElement.getBoundingClientRect();

    if (this.orientation() === 'vertical') {
      // For vertical tabs, animate top position and height
      this.highlightBarTop.set(tabRect.top - headerRect.top);
      this.highlightBarHeight.set(tabRect.height);
      // Position highlight bar based on highlightPosition
      if (this.highlightPosition() === 'left') {
        this.highlightBarLeft.set(tabRect.left - headerRect.left);
        this.highlightBarWidth.set(3);
      } else { // right
        this.highlightBarLeft.set((tabRect.right - headerRect.left) - 3);
        this.highlightBarWidth.set(3);
      }
    } else {
      // For horizontal tabs, animate left position and width. The bar scrolls with the
      // tabs, so its offset is from the start of the row's content, not its visible edge.
      this.highlightBarLeft.set(tabRect.left - headerRect.left + headerElement.scrollLeft);
      this.highlightBarWidth.set(tabRect.width);
      // Position highlight bar based on highlightPosition
      if (this.highlightPosition() === 'top') {
        this.highlightBarTop.set(tabRect.top - headerRect.top);
        this.highlightBarHeight.set(2);
      } else { // bottom
        this.highlightBarTop.set((tabRect.bottom - headerRect.top) - 2);
        this.highlightBarHeight.set(2);
      }
    }

    // Trigger change detection to update the highlight bar position
    this.cdr.detectChanges();
  }

  /**
   * Scrolls a horizontal tab row just far enough that the selected tab is wholly inside it
   * (#434), and not at all when it already is. Only the row moves: setting the row's own
   * scroll position, unlike `scrollIntoView()`, never scrolls the page. A tab wider than
   * the row is aligned to its start.
   */
  private scrollSelectedTabIntoView() {
    if (this.orientation() !== 'horizontal') {
      return;
    }
    const tab = this.tabs()[this.internalSelectedIndex()];
    if (!tab?.elementRef) {
      return;
    }
    const row = this.tabHeader().nativeElement;
    const tabRect = (tab.elementRef.nativeElement as HTMLElement).getBoundingClientRect();
    const viewStart = row.getBoundingClientRect().left + row.clientLeft;
    const viewEnd = viewStart + row.clientWidth;

    let delta = 0;
    if (tabRect.left < viewStart) {
      delta = tabRect.left - viewStart;
    } else if (tabRect.right > viewEnd) {
      delta = Math.min(tabRect.right - viewEnd, tabRect.left - viewStart);
    }
    if (delta === 0) {
      return;
    }

    const left = row.scrollLeft + delta;
    // jsdom implements no element `scrollTo`; assigning the position is the same jump.
    if (typeof row.scrollTo === 'function') {
      const animate = this.viewSettled && !prefersReducedMotion();
      row.scrollTo({ left, behavior: animate ? 'smooth' : 'auto' });
    } else {
      row.scrollLeft = left;
    }
  }

  onKeydown(event: KeyboardEvent, currentIndex: number) {
    let targetIndex = currentIndex;

    switch (event.keyCode) {
      case LEFT_ARROW:
        if (this.orientation() === 'horizontal') {
          targetIndex = this.getPreviousEnabledTabIndex(currentIndex);
        } else {
          return; // No action for vertical tabs
        }
        break;
      case RIGHT_ARROW:
        if (this.orientation() === 'horizontal') {
          targetIndex = this.getNextEnabledTabIndex(currentIndex);
        } else {
          return; // No action for vertical tabs
        }
        break;
      case UP_ARROW:
        if (this.orientation() === 'vertical') {
          targetIndex = this.getPreviousEnabledTabIndex(currentIndex);
        } else {
          return; // No action for horizontal tabs
        }
        break;
      case DOWN_ARROW:
        if (this.orientation() === 'vertical') {
          targetIndex = this.getNextEnabledTabIndex(currentIndex);
        } else {
          return; // No action for horizontal tabs
        }
        break;
      case HOME:
        targetIndex = this.getFirstEnabledTabIndex();
        break;
      case END:
        targetIndex = this.getLastEnabledTabIndex();
        break;
      case ENTER:
      case SPACE:
        this.selectTab(currentIndex);
        event.preventDefault();
        return;
      default:
        return;
    }

    if (targetIndex !== currentIndex) {
      this.focusTab(targetIndex);
      event.preventDefault();
    }
  }

  private getPreviousEnabledTabIndex(currentIndex: number): number {
    const tabs = this.tabs();
    for (let i = currentIndex - 1; i >= 0; i--) {
      if (!tabs[i]?.disabled()) {
        return i;
      }
    }
    return this.getLastEnabledTabIndex();
  }

  private getNextEnabledTabIndex(currentIndex: number): number {
    const tabs = this.tabs();
    for (let i = currentIndex + 1; i < tabs.length; i++) {
      if (!tabs[i]?.disabled()) {
        return i;
      }
    }
    return this.getFirstEnabledTabIndex();
  }

  private getFirstEnabledTabIndex(): number {
    const tabs = this.tabs();
    for (let i = 0; i < tabs.length; i++) {
      if (!tabs[i]?.disabled()) {
        return i;
      }
    }
    return 0;
  }

  private getLastEnabledTabIndex(): number {
    const tabs = this.tabs();
    for (let i = tabs.length - 1; i >= 0; i--) {
      if (!tabs[i]?.disabled()) {
        return i;
      }
    }
    return tabs.length - 1;
  }

  private focusTab(index: number) {
    this.tabs()[index]?.focus();
  }

  classes = computed(() => {
    const classes = ['tn-tabs'];

    if (this.orientation() === 'vertical') {
      classes.push('tn-tabs--vertical');
    } else {
      classes.push('tn-tabs--horizontal');
    }

    // Add highlight position class
    classes.push(`tn-tabs--highlight-${this.highlightPosition()}`);

    return classes.join(' ');
  });
}
