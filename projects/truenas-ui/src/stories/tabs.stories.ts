import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, within } from 'storybook/test';
import { TestIdInspectorComponent } from './testid-inspector.component';
import { loadHarnessDoc } from '../../.storybook/harness-docs-loader';
import { TnTabComponent } from '../lib/tab/tab.component';
import { TnTabPanelComponent } from '../lib/tab-panel/tab-panel.component';
import { TnTabsComponent } from '../lib/tabs/tabs.component';

const harnessDoc = loadHarnessDoc('tabs');

const meta: Meta<TnTabsComponent> = {
  title: 'Components/Tabs',
  component: TnTabsComponent,
  decorators: [
    moduleMetadata({
      imports: [TnTabsComponent, TnTabComponent, TnTabPanelComponent]
    })
  ],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: 'A customizable horizontal tabs component with full keyboard navigation, accessibility features, and animated highlight line.'
      }
    }
  },
  argTypes: {
    selectedIndex: {
      control: 'number',
      description: 'The index of the initially selected tab'
    },
    orientation: {
      control: 'select',
      options: ['horizontal', 'vertical'],
      description: 'The orientation of the tabs'
    },
    highlightPosition: {
      control: 'select',
      options: ['left', 'right', 'top', 'bottom'],
      description: 'The position of the highlight bar (left/right for vertical, top/bottom for horizontal)'
    },
    selectedIndexChange: {
      action: 'selectedIndexChange',
      description: 'Emitted when the selected tab index changes'
    },
    tabChange: {
      action: 'tabChange',
      description: 'Emitted when a tab is selected'
    }
  },
  tags: ['autodocs']
};

export default meta;
type Story = StoryObj<TnTabsComponent>;

export const Default: Story = {
  args: {
    selectedIndex: 0,
    orientation: 'horizontal',
    highlightPosition: 'bottom'
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 100%; height: 400px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs 
          [selectedIndex]="selectedIndex"
          (selectedIndexChange)="selectedIndexChange($event)"
          (tabChange)="tabChange($event)"
          style="width: 100%; height: 100%;"
        >
          <tn-tab label="Overview"></tn-tab>
          <tn-tab label="Details"></tn-tab>
          <tn-tab label="Settings"></tn-tab>
          
          <tn-tab-panel>
            <h3>Overview Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Details Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Settings Panel</h3>
          </tn-tab-panel>
        </tn-tabs>
      </div>
    `
  })
};

export const WithDisabledTab: Story = {
  args: {
    selectedIndex: 0
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 100%; height: 400px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs 
          [selectedIndex]="selectedIndex"
          (selectedIndexChange)="selectedIndexChange($event)"
          (tabChange)="tabChange($event)"
          style="width: 100%; height: 100%;"
        >
          <tn-tab label="Overview"></tn-tab>
          <tn-tab label="Details" [disabled]="true"></tn-tab>
          <tn-tab label="Settings"></tn-tab>
          <tn-tab label="Advanced" [disabled]="true"></tn-tab>
          
          <tn-tab-panel>
            <h3>Overview Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Details Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Settings Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Advanced Panel</h3>
          </tn-tab-panel>
        </tn-tabs>
      </div>
    `
  })
};

export const WithTemplateIcons: Story = {
  args: {
    selectedIndex: 0
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 100%; height: 400px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs 
          [selectedIndex]="selectedIndex"
          (selectedIndexChange)="selectedIndexChange($event)"
          (tabChange)="tabChange($event)"
          style="width: 100%; height: 100%;"
        >
          <tn-tab label="Dashboard" [iconTemplate]="dashboardIcon"></tn-tab>
          <tn-tab label="Settings" [iconTemplate]="settingsIcon"></tn-tab>
          <tn-tab label="Users" [iconTemplate]="usersIcon"></tn-tab>
          <tn-tab label="Reports" [iconTemplate]="reportsIcon"></tn-tab>
          
          <tn-tab-panel>
            <h3>Dashboard Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Settings Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Users Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Reports Panel</h3>
          </tn-tab-panel>
        </tn-tabs>
      </div>
      
      <!-- Template definitions -->
      <ng-template #dashboardIcon>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
        </svg>
      </ng-template>
      
      <ng-template #settingsIcon>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"/>
          <path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24"/>
        </svg>
      </ng-template>
      
      <ng-template #usersIcon>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      </ng-template>
      
      <ng-template #reportsIcon>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/>
        </svg>
      </ng-template>
    `
  })
};

export const WithContentProjection: Story = {
  args: {
    selectedIndex: 0
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 100%; height: 400px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs 
          [selectedIndex]="selectedIndex"
          (selectedIndexChange)="selectedIndexChange($event)"
          (tabChange)="tabChange($event)"
          style="width: 100%; height: 100%;"
        >
          <tn-tab label="Home">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                <polyline points="9,22 9,12 15,12 15,22"/>
              </svg>
            </ng-template>
          </tn-tab>
          
          <tn-tab label="Profile">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                <circle cx="12" cy="7" r="4"/>
              </svg>
            </ng-template>
          </tn-tab>
          
          <tn-tab label="Messages">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            </ng-template>
          </tn-tab>
          
          <tn-tab-panel>
            <h3>Home Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Profile Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Messages Panel</h3>
          </tn-tab-panel>
        </tn-tabs>
      </div>
    `
  })
};

export const Vertical: Story = {
  args: {
    selectedIndex: 0,
    orientation: 'vertical',
    highlightPosition: 'right'
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 100%; height: 400px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs 
          [selectedIndex]="selectedIndex"
          [orientation]="orientation"
          [highlightPosition]="highlightPosition"
          (selectedIndexChange)="selectedIndexChange($event)"
          (tabChange)="tabChange($event)"
          style="width: 100%; height: 100%;"
        >
          <tn-tab label="Dashboard">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Settings">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Users">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Reports">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/>
              </svg>
            </ng-template>
          </tn-tab>
          
          <tn-tab-panel>
            <h3>Dashboard Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Settings Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Users Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Reports Panel</h3>
          </tn-tab-panel>
        </tn-tabs>
      </div>
    `
  })
};

export const VerticalRightHighlight: Story = {
  args: {
    selectedIndex: 0,
    orientation: 'vertical',
    highlightPosition: 'right'
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 100%; height: 400px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs 
          [selectedIndex]="selectedIndex"
          [orientation]="orientation"
          [highlightPosition]="highlightPosition"
          (selectedIndexChange)="selectedIndexChange($event)"
          (tabChange)="tabChange($event)"
          style="width: 100%; height: 100%;"
        >
          <tn-tab label="Analytics">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Performance">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 2v10l3.09 3.09"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Security">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Alerts">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </ng-template>
          </tn-tab>
          
          <tn-tab-panel>
            <h3>Analytics Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Performance Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Security Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Alerts Panel</h3>
          </tn-tab-panel>
        </tn-tabs>
      </div>
    `
  })
};

export const VerticalLeftHighlight: Story = {
  args: {
    selectedIndex: 0,
    orientation: 'vertical',
    highlightPosition: 'left'
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 100%; height: 400px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs 
          [selectedIndex]="selectedIndex"
          [orientation]="orientation"
          [highlightPosition]="highlightPosition"
          (selectedIndexChange)="selectedIndexChange($event)"
          (tabChange)="tabChange($event)"
          style="width: 100%; height: 100%;"
        >
          <tn-tab label="Projects">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
                <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Tasks">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 12l2 2 4-4"/>
                <path d="M21 12c0 5.523-4.477 10-10 10S1 17.523 1 12 5.477 2 11 2s10 4.477 10 10"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Calendar">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </ng-template>
          </tn-tab>
          
          <tn-tab-panel>
            <h3>Projects Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Tasks Panel</h3>
          </tn-tab-panel>
          
          <tn-tab-panel>
            <h3>Calendar Panel</h3>
          </tn-tab-panel>
        </tn-tabs>
      </div>
    `
  })
};

export const HorizontalTopHighlight: Story = {
  args: {
    selectedIndex: 0,
    orientation: 'horizontal',
    highlightPosition: 'top'
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 100%; height: 400px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs
          [selectedIndex]="selectedIndex"
          [orientation]="orientation"
          [highlightPosition]="highlightPosition"
          (selectedIndexChange)="selectedIndexChange($event)"
          (tabChange)="tabChange($event)"
          style="width: 100%; height: 100%;"
        >
          <tn-tab label="Dashboard">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Analytics">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Reports">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10,9 9,9 8,9"/>
              </svg>
            </ng-template>
          </tn-tab>
          <tn-tab label="Settings">
            <ng-template #iconContent>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24"/>
              </svg>
            </ng-template>
          </tn-tab>

          <tn-tab-panel>
            <h3>Dashboard Panel</h3>
          </tn-tab-panel>

          <tn-tab-panel>
            <h3>Analytics Panel</h3>
          </tn-tab-panel>

          <tn-tab-panel>
            <h3>Reports Panel</h3>
          </tn-tab-panel>

          <tn-tab-panel>
            <h3>Settings Panel</h3>
          </tn-tab-panel>
        </tn-tabs>
      </div>
    `
  })
};

export const ScrollingRow: Story = {
  name: 'Scrolling Row',
  parameters: {
    docs: {
      description: {
        story: 'A horizontal row with more tabs than fit scrolls sideways with its scrollbar hidden, at any viewport width. A fade at each edge with tabs hidden past it says that it scrolls. The selected tab is brought fully into view on first render, when `selectedIndex` changes and when a partly hidden tab is clicked or tapped, moving the row only as far as needed and never the page. The cues never take a click and are hidden from assistive technology. A row that fits, like the second one here, shows neither.'
      }
    }
  },
  render: () => ({
    template: `
      <div data-testid="overflowing" style="width: 358px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs [selectedIndex]="4">
          <tn-tab label="Configuration"></tn-tab>
          <tn-tab label="Portals"></tn-tab>
          <tn-tab label="Initiators Groups"></tn-tab>
          <tn-tab label="Authorized Access"></tn-tab>
          <tn-tab label="Targets"></tn-tab>
          <tn-tab-panel><p>Configuration</p></tn-tab-panel>
          <tn-tab-panel><p>Portals</p></tn-tab-panel>
          <tn-tab-panel><p>Initiators Groups</p></tn-tab-panel>
          <tn-tab-panel><p>Authorized Access</p></tn-tab-panel>
          <tn-tab-panel><p>Targets</p></tn-tab-panel>
        </tn-tabs>
      </div>
      <div data-testid="fitting" style="width: 358px; margin-top: 24px; border: 1px solid var(--tn-lines); border-radius: 4px;">
        <tn-tabs>
          <tn-tab label="Overview"></tn-tab>
          <tn-tab label="Details"></tn-tab>
          <tn-tab-panel><p>Overview</p></tn-tab-panel>
          <tn-tab-panel><p>Details</p></tn-tab-panel>
        </tn-tabs>
      </div>
    `
  }),
  // Whether a tab is wholly visible, where the cues sit and what takes a click is layout, which
  // jsdom does not do; tabs-scroll.spec.ts covers the scroll arithmetic and the cue states.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Past a smooth scroll and the cues' opacity transition.
    const settle = () => new Promise((resolve) => setTimeout(resolve, 600));
    const parts = (testId: string) => {
      const group = canvas.getByTestId(testId);
      return {
        row: group.querySelector('.tn-tabs__header') as HTMLElement,
        tabs: Array.from(group.querySelectorAll('button[role="tab"]')) as HTMLElement[],
        start: group.querySelector('.tn-tabs__scroll-cue--start') as HTMLElement,
        end: group.querySelector('.tn-tabs__scroll-cue--end') as HTMLElement,
      };
    };
    const shown = (cue: HTMLElement): boolean => getComputedStyle(cue).opacity !== '0';
    const inView = (row: HTMLElement, tab: HTMLElement): boolean => {
      const view = row.getBoundingClientRect();
      const box = tab.getBoundingClientRect();
      return box.left >= view.left - 1 && box.right <= view.right + 1;
    };

    const { row, tabs, start, end } = parts('overflowing');
    await settle();
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);

    // Opened on the last tab, the row is scrolled to show it whole.
    await expect(inView(row, tabs[4])).toBe(true);
    await expect(shown(start)).toBe(true);
    await expect(shown(end)).toBe(false);

    // Clicking the half-hidden first tab brings it whole into view, and the page stays put.
    const pageScroll = window.scrollY;
    await userEvent.click(tabs[0]);
    await settle();
    await expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    await expect(inView(row, tabs[0])).toBe(true);
    await expect(window.scrollY).toBe(pageScroll);
    await expect(shown(start)).toBe(false);
    await expect(shown(end)).toBe(true);

    // A tab already wholly visible does not move the row.
    const before = row.scrollLeft;
    await userEvent.click(tabs[1]);
    await settle();
    await expect(row.scrollLeft).toBe(before);

    // The cues sit at the row's visible edges, never take a click, and are hidden from assistive technology.
    const view = row.getBoundingClientRect();
    await expect(Math.round(end.getBoundingClientRect().right)).toBe(Math.round(view.right));
    await expect(getComputedStyle(end).pointerEvents).toBe('none');
    const box = end.getBoundingClientRect();
    const under = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    await expect(end.contains(under)).toBe(false);
    await expect(end.getAttribute('aria-hidden')).toBe('true');

    const fitting = parts('fitting');
    await expect(fitting.row.scrollWidth).toBeLessThanOrEqual(fitting.row.clientWidth);
    await expect(shown(fitting.start)).toBe(false);
    await expect(shown(fitting.end)).toBe(false);
  }
};

export const TabsComponentHarness: Story = {
  tags: ['!dev'],
  parameters: {
    docs: {
      canvas: { hidden: true, sourceState: 'none' },
      description: { story: harnessDoc || '' }
    },
    controls: { disable: true },
    layout: 'fullscreen'
  },
  render: () => ({ template: '' })
};

/**
 * **Test IDs (default).** `tn-tabs` emits `tabs-<base>` on its root element, each
 * `tn-tab` emits `tab-<base>` on its header button, and each `tn-tab-panel`
 * emits `tab-panel-<base>`, under `data-testid` (default) / `data-test`.
 */
export const TestIds: Story = {
  render: () => ({
    template: `
      <tn-testid-inspector>
        <tn-tabs testId="settings">
          <tn-tab testId="general" label="General" />
          <tn-tab-panel testId="general" label="General">General content</tn-tab-panel>
        </tn-tabs>
      </tn-testid-inspector>
    `,
    moduleMetadata: { imports: [TnTabsComponent, TnTabComponent, TnTabPanelComponent, TestIdInspectorComponent] },
  }),
};

/**
 * **Scoped test ids.** Array bases namespace each id — `['admin','settings']` →
 * `tabs-admin-settings`, `tab-admin-general`, `tab-panel-admin-general`.
 */
export const ScopedTestIds: Story = {
  render: () => ({
    template: `
      <tn-testid-inspector>
        <tn-tabs [testId]="['admin','settings']">
          <tn-tab [testId]="['admin','general']" label="General" />
          <tn-tab-panel [testId]="['admin','general']" label="General">General content</tn-tab-panel>
        </tn-tabs>
      </tn-testid-inspector>
    `,
    moduleMetadata: { imports: [TnTabsComponent, TnTabComponent, TnTabPanelComponent, TestIdInspectorComponent] },
  }),
};

