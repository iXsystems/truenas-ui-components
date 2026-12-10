import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { loadHarnessDoc } from '../../.storybook/harness-docs-loader';
import { TnButtonComponent } from '../lib/button/button.component';
import { TnCardComponent } from '../lib/card/card.component';
import { TnCheckboxComponent } from '../lib/checkbox/checkbox.component';
import { tnIconMarker } from '../lib/icon/icon-marker';
import { TnIconComponent } from '../lib/icon/icon.component';
import { TnIconButtonComponent } from '../lib/icon-button/icon-button.component';
import { TnInputComponent } from '../lib/input/input.component';
import type { TnSortEvent } from '../lib/table/table.component';
import { TnTableComponent } from '../lib/table/table.component';
import {
  TnTableColumnDirective,
  TnHeaderCellDefDirective,
  TnCellDefDirective,
  TnDetailRowDefDirective,
  TnRowActionsDefDirective,
} from '../lib/table-column/table-column.directive';

const harnessDoc = loadHarnessDoc('table');

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'inactive';
}

const sampleData: User[] = [
  { id: 1, name: 'Alice Johnson', email: 'alice@example.com', role: 'Admin', status: 'active' },
  { id: 2, name: 'Bob Smith', email: 'bob@example.com', role: 'User', status: 'active' },
  { id: 3, name: 'Carol Williams', email: 'carol@example.com', role: 'Editor', status: 'inactive' },
  { id: 4, name: 'David Brown', email: 'david@example.com', role: 'User', status: 'active' },
  { id: 5, name: 'Eve Davis', email: 'eve@example.com', role: 'Admin', status: 'active' },
];

/**
 * Values with no break opportunity — a dataset path, a spelled-out cron — which under the old
 * nowrap + ellipsis default were silently truncated, and which under `auto` layout widen their
 * column enough to push the trailing ones out of view.
 */
const longValueData = [
  {
    task: 'nightly-replication',
    target: '/mnt/tank/apps/production/postgresql/data/backups/nightly',
    schedule: 'Every day at 02:00, except on the last Sunday of the month',
  },
  {
    task: 'scrub',
    target: '/mnt/tank',
    schedule: 'Every 35 days',
  },
  {
    task: 'snapshot-retention',
    target: '/mnt/tank/vm/windows-server-2022-domain-controller/disk0',
    schedule: 'Hourly, keeping 24 hourly, 7 daily and 4 weekly snapshots',
  },
];

const meta: Meta<TnTableComponent> = {
  title: 'Components/Table',
  component: TnTableComponent,
  decorators: [
    moduleMetadata({
      imports: [
        CommonModule,
        FormsModule,
        NoopAnimationsModule,
        TnTableComponent,
        TnTableColumnDirective,
        TnHeaderCellDefDirective,
        TnCellDefDirective,
        TnDetailRowDefDirective,
        TnRowActionsDefDirective,
        TnCheckboxComponent,
        TnIconComponent,
        TnIconButtonComponent,
        TnInputComponent,
        TnButtonComponent,
        TnCardComponent,
      ],
    }),
  ],
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A flexible table component with sorting, row selection, and expandable detail rows. All features are opt-in — set `[sortable]` on columns, `[selectable]` or `[expandable]` on the table.',
      },
    },
  },
  argTypes: {
    dataSource: { description: 'Data array or TnTableDataSource object', control: false },
    displayedColumns: { description: 'Column names to display in order', control: false },
    selectable: { description: 'Show checkbox column for row selection', control: 'boolean' },
    selectionKey: {
      description:
        'Identity function `(row) => key`, bound as a stable member (`[selectionKey]="rowKey"`) since '
        + 'Angular templates have no arrow functions. Tracks selection by key instead of by object reference, so it '
        + 'survives a `dataSource` change — paging, sorting, filtering, or a reload that rebuilt its rows. '
        + 'Select-all stays scoped to the visible page.',
      control: false,
    },
    expandable: { description: 'Enable click-to-expand detail rows', control: 'boolean' },
    expansionKey: {
      description:
        'Identity function `(row) => key`, bound as a stable member (`[expansionKey]="rowKey"`) since '
        + 'Angular templates have no arrow functions. Keys open detail rows instead of holding them by object '
        + 'reference, so a background reload that rebuilt its rows leaves them open rather than collapsing them. '
        + 'A row that leaves the page is retained and re-opens when it comes back; call `clearExpansion()` when '
        + 'it is gone for good.',
      control: false,
    },
    rowTestId: {
      description:
        'Test id for each row, `(row, index) => base`, bound as a stable member (`[rowTestId]="rowTestId"`) '
        + 'since Angular templates have no arrow functions. The row element carries `row-<base>` — on the `<tr>`, '
        + 'or on the card in card mode — through the same directive as every other id, so it honours '
        + '`TN_TEST_ATTR` and is kebab-cased. Without it a row the table renders is unaddressable: a cell body '
        + 'may be bare interpolation, leaving an automated suite nothing to select a row by but position or text. '
        + 'Key it on the row, not the index.',
      control: false,
    },
    isRowExpandable: {
      description: 'Optional per-row predicate `(row) => boolean`; rows returning false show no expand control',
      control: false,
    },
    bordered: { description: 'Adds an outer border around the table, and around each card in card mode', control: 'boolean' },
    activeRow: { description: 'Row reference to mark with the active-row indicator (left bar)', control: false },
    activeBg: { description: 'Override for the active-row background color (any CSS color or var())', control: 'text' },
    activeIndicator: { description: 'Override for the left-side indicator color (any CSS color or var())', control: 'text' },
    loading: { description: 'Shows a spinner overlay over the table while reloading data', control: 'boolean' },
    loadingMessage: { description: 'Accessible label announced while loading', control: 'text' },
    clickable: { description: 'Makes rows keyboard-focusable (tabindex=0); Enter/Space emit rowClick', control: 'boolean' },
    expandOnRowClick: {
      description: 'Activating a row (click or Enter/Space) also toggles its expansion; needs clickable + expandable',
      control: 'boolean',
    },
    singleExpand: { description: 'Expanding a row collapses the previously expanded one', control: 'boolean' },
    fixedLayout: {
      description: 'Equal-width columns (cells wrap regardless — that is the default)',
      control: 'boolean',
    },
    minColumnWidth: {
      description: 'Opt-in: smallest a column may shrink to with fixedLayout, before the host scrolls instead. '
        + 'The width floor is this times the column count; empty (the default) applies no floor',
      control: 'text',
    },
    minWidth: {
      description: 'Explicit width floor (any CSS length), overriding the minColumnWidth derivation',
      control: 'text',
    },
    mobileLayout: {
      description: 'How the table adapts below cardBreakpoint: `scroll` (default) keeps the table '
        + 'and pins its edge columns while it overflows; `cards` collapses each row into a card',
      control: { type: 'inline-radio' },
      options: ['scroll', 'cards'],
    },
    cardBreakpoint: {
      description: 'Container width (px) below which mobileLayout takes effect. Measured on the '
        + "table's own host, so a narrow sidebar adapts on a wide screen",
      control: 'number',
    },
    cardPrimaryCount: {
      description: 'Fields shown directly on each card before the rest fold under "More fields", '
        + 'or into "Details" on a card whose row can expand. The title column is not counted',
      control: 'number',
    },
    cardEmptyPlaceholder: {
      description: 'Shows a muted "—" in an empty card field (null, undefined or whitespace; not 0 or false). '
        + 'A column whose template shows something other than `row[column]` sets `cardIsEmpty`. Card mode only',
      control: 'boolean',
    },
    emptyMessage: { description: 'Headline shown when there are no rows', control: 'text' },
    emptyDescription: { description: 'Optional second line under emptyMessage', control: 'text' },
  },
};

export default meta;
type Story = StoryObj<TnTableComponent>;

export const BasicTable: Story = {
  args: {
    dataSource: sampleData,
    displayedColumns: ['id', 'name', 'email', 'role', 'status'],
  },
  render: (args) => ({
    props: args,
    template: `
      <tn-table [dataSource]="dataSource" [displayedColumns]="displayedColumns">
        <ng-container tnColumnDef="id">
          <ng-template tnHeaderCellDef>ID</ng-template>
          <ng-template let-user tnCellDef>{{ user.id }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="status">
          <ng-template tnHeaderCellDef>Status</ng-template>
          <ng-template let-user tnCellDef>
            <span [style.color]="user.status === 'active' ? 'var(--tn-success, var(--tn-green, #416f26))' : 'var(--tn-error-text, var(--tn-red, #b91c1c))'">
              {{ user.status }}
            </span>
          </ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const SortableTable: Story = {
  render: () => ({
    props: {
      tableData: [...sampleData],
      tableColumns: ['name', 'email', 'role'],
      onSort(event: TnSortEvent) {
        if (!event.direction) {
          this['tableData'] = [...sampleData];
          return;
        }
        this['tableData'] = [...sampleData].sort((a, b) => {
          const key = event.column as keyof User;
          const cmp = String(a[key]).localeCompare(String(b[key]));
          return event.direction === 'asc' ? cmp : -cmp;
        });
      },
    },
    template: `
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        (sortChange)="onSort($event)">
        <ng-container tnColumnDef="name" [sortable]="true">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email" [sortable]="true">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role" [sortable]="true">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const SelectableTable: Story = {
  render: () => ({
    props: {
      tableData: sampleData,
      tableColumns: ['name', 'email', 'role'],
      selectedCount: 0,
      onSelect(users: User[]) {
        this['selectedCount'] = users.length;
      },
    },
    template: `
      <p style="margin-bottom: 8px;">Selected: {{ selectedCount }}</p>
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [selectable]="true"
        (selectionChange)="onSelect($event)">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const SelectionAcrossPages: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Without `[selectionKey]` a `dataSource` change clears the selection, so a paged table loses '
          + 'everything the user ticked the moment they turn the page. Passing an identity function keeps the '
          + 'selection keyed by row, so it survives paging and comes back checked — while the header checkbox '
          + 'stays scoped to the page on screen. Tick a row, page forward, tick another, and page back.',
      },
    },
  },
  render: () => ({
    props: {
      pageSize: 2,
      page: 0,
      selected: [] as User[],
      allData: sampleData,
      tableColumns: ['name', 'email', 'role'],
      selectionKey: (user: User) => user.id,
      // Plain properties recomputed in the handlers, not getters: `@storybook/angular`
      // applies story props with `Object.assign`, which invokes an accessor once and
      // copies the value, so a getter here would freeze at its first result and neither
      // paging nor selecting would ever show.
      pageData: sampleData.slice(0, 2),
      selectedNames: 'none',
      turnPage(delta: number) {
        const last = Math.ceil(this['allData'].length / this['pageSize']) - 1;
        this['page'] = Math.min(Math.max(this['page'] + delta, 0), last);
        const start = this['page'] * this['pageSize'];
        this['pageData'] = this['allData'].slice(start, start + this['pageSize']);
      },
      onSelect(users: User[]) {
        // The mirrored copy a consumer keeps, and the label read off it.
        this['selected'] = users;
        this['selectedNames'] = this['selected'].map((user: User) => user.name).join(', ') || 'none';
      },
    },
    template: `
      <p style="margin-bottom: 8px;">Selected: {{ selectedNames }}</p>
      <tn-table
        [dataSource]="pageData"
        [displayedColumns]="tableColumns"
        [selectable]="true"
        [selectionKey]="selectionKey"
        (selectionChange)="onSelect($event)">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
      <div style="display: flex; gap: 8px; margin-top: 8px;">
        <tn-icon-button name="chevron-left" library="mdi" ariaLabel="Previous page" (onClick)="turnPage(-1)" />
        <tn-icon-button name="chevron-right" library="mdi" ariaLabel="Next page" (onClick)="turnPage(1)" />
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Each checkbox is named from its row's `name` cell, the table's first column.
    const row = (name: string): HTMLElement => canvas.getByLabelText(`Select ${name}`);
    const summary = (): HTMLElement => canvas.getByText(/^Selected:/);

    await userEvent.click(row('Alice Johnson'));
    await expect(summary()).toHaveTextContent('Selected: Alice Johnson');

    // Page forward: a new `dataSource` array, and the tick on page one has to survive it.
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    await expect(canvas.getByText('Carol Williams')).toBeInTheDocument();
    await expect(row('Carol Williams')).not.toBeChecked();

    await userEvent.click(row('David Brown'));
    await expect(summary()).toHaveTextContent('Selected: Alice Johnson, David Brown');

    // ...and back: the row selected on page one is still checked.
    await userEvent.click(canvas.getByRole('button', { name: 'Previous page' }));
    await expect(canvas.getByText('Alice Johnson')).toBeInTheDocument();
    await expect(row('Alice Johnson')).toBeChecked();
    await expect(row('Bob Smith')).not.toBeChecked();
  },
};

export const RowTestIds: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'A row the table renders is the one element a consumer cannot tag from their own template: the '
          + '`<tr>` is the library\'s, and a cell body may be bare interpolation that renders nothing to bind an '
          + 'id to. `[rowTestId]` names each row from its data — inspect a row here and it carries '
          + '`data-testid="row-alice-johnson"`. Delete a row and the ids below it are unchanged, which is why '
          + 'the key is the row rather than its index.',
      },
    },
  },
  render: () => ({
    props: {
      tableColumns: ['name', 'email', 'role'],
      users: sampleData.slice(0, 3),
      // A stable member, not an inline arrow: Angular's template grammar has no arrow functions.
      rowTestId: (user: User) => user.name,
    },
    template: `
      <tn-table
        [dataSource]="users"
        [displayedColumns]="tableColumns"
        [rowTestId]="rowTestId">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
  play: async ({ canvasElement }) => {
    const rows = Array.from(canvasElement.querySelectorAll('.tn-table__row'));

    await expect(rows.map((row) => row.getAttribute('data-testid'))).toEqual([
      'row-alice-johnson',
      'row-bob-smith',
      'row-carol-williams',
    ]);
  },
};

export const ExpansionSurvivesReload: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Detail rows are held by object identity, so a background reload — which hands back new objects '
          + 'for the same rows — collapses them, usually just when their contents are worth watching. '
          + '`[expansionKey]` keys them instead, so they stay open across the swap. Open a row, hit Reload, '
          + 'and compare the two tables: the keyed one keeps the row open, the unkeyed one closes it.',
      },
    },
  },
  render: () => ({
    props: {
      tableColumns: ['name', 'email', 'role'],
      rowKey: (user: User) => user.id,
      // Two independent copies, so the same Reload button can show both outcomes side by side.
      keyedData: sampleData.slice(0, 3),
      unkeyedData: sampleData.slice(0, 3),
      reloads: 0,
      reload() {
        // Exactly what a re-fetch does: same rows, new objects.
        this['reloads'] = this['reloads'] + 1;
        this['keyedData'] = this['keyedData'].map((user: User) => ({ ...user }));
        this['unkeyedData'] = this['unkeyedData'].map((user: User) => ({ ...user }));
      },
    },
    template: `
      <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 8px;">
        <tn-button label="Reload" (onClick)="reload()" />
        <span>Reloads: {{ reloads }}</span>
      </div>

      <p style="margin: 8px 0 4px;"><strong>With [expansionKey]</strong></p>
      <tn-table
        [dataSource]="keyedData"
        [displayedColumns]="tableColumns"
        [expandable]="true"
        [expansionKey]="rowKey">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
        <ng-template let-user tnDetailRowDef>
          <div style="padding: 8px 0;">Still open after {{ reloads }} reload(s) — {{ user.email }}</div>
        </ng-template>
      </tn-table>

      <p style="margin: 16px 0 4px;"><strong>Without it</strong></p>
      <tn-table
        [dataSource]="unkeyedData"
        [displayedColumns]="tableColumns"
        [expandable]="true">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
        <ng-template let-user tnDetailRowDef>
          <div style="padding: 8px 0;">Closed by the next reload — {{ user.email }}</div>
        </ng-template>
      </tn-table>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Scope each query to its own table. Both render the same rows, so a document-order
    // lookup across the whole canvas would take two buttons out of the keyed table and
    // never touch the unkeyed one — which is the contrast this story exists to show.
    const [keyedTable, unkeyedTable] = Array.from(canvasElement.querySelectorAll('tn-table')) as HTMLElement[];
    const keyed = within(keyedTable);
    const unkeyed = within(unkeyedTable);

    await userEvent.click(keyed.getAllByLabelText('Expand row')[0]);
    await userEvent.click(unkeyed.getAllByLabelText('Expand row')[0]);
    await expect(keyed.getByText(/Still open after 0 reload/)).toBeInTheDocument();
    await expect(unkeyed.getByText(/Closed by the next reload/)).toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: 'Reload' }));

    // The keyed table re-points its open row at the new object; the unkeyed one drops it.
    await expect(keyed.getByText(/Still open after 1 reload/)).toBeInTheDocument();
    await expect(unkeyed.queryByText(/Closed by the next reload/)).not.toBeInTheDocument();
  },
};

export const ExpandableTable: Story = {
  render: () => ({
    props: {
      tableData: sampleData,
      tableColumns: ['name', 'email', 'role'],
    },
    template: `
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [expandable]="true">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>

        <ng-template let-user tnDetailRowDef>
          <div style="padding: 8px 0;">
            <strong>{{ user.name }}</strong> — {{ user.email }}<br>
            Role: {{ user.role }} · Status: {{ user.status }}
          </div>
        </ng-template>
      </tn-table>
    `,
  }),
};

export const PerRowExpandable: Story = {
  render: () => ({
    props: {
      tableData: sampleData,
      tableColumns: ['name', 'email', 'status'],
      // Only active users can expand; inactive rows show no expand control.
      canExpand: (user: User) => user.status === 'active',
    },
    template: `
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [expandable]="true"
        [isRowExpandable]="canExpand">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="status">
          <ng-template tnHeaderCellDef>Status</ng-template>
          <ng-template let-user tnCellDef>{{ user.status }}</ng-template>
        </ng-container>

        <ng-template let-user tnDetailRowDef>
          <div style="padding: 8px 0;">
            <strong>{{ user.name }}</strong> — {{ user.email }}
          </div>
        </ng-template>
      </tn-table>
    `,
  }),
};

export const FullFeaturedTable: Story = {
  render: () => ({
    props: {
      tableData: [...sampleData],
      tableColumns: ['name', 'email', 'role'],
      selectedCount: 0,
      onSort(event: TnSortEvent) {
        if (!event.direction) {
          this['tableData'] = [...sampleData];
          return;
        }
        this['tableData'] = [...sampleData].sort((a, b) => {
          const key = event.column as keyof User;
          const cmp = String(a[key]).localeCompare(String(b[key]));
          return event.direction === 'asc' ? cmp : -cmp;
        });
      },
      onSelect(users: User[]) {
        this['selectedCount'] = users.length;
      },
    },
    template: `
      <p style="margin-bottom: 8px;">Selected: {{ selectedCount }}</p>
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [selectable]="true"
        [expandable]="true"
        (sortChange)="onSort($event)"
        (selectionChange)="onSelect($event)">
        <ng-container tnColumnDef="name" [sortable]="true">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email" [sortable]="true">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role" [sortable]="true">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>

        <ng-template let-user tnDetailRowDef>
          <div style="padding: 8px 0;">
            <strong>{{ user.name }}</strong> — {{ user.email }}<br>
            Role: {{ user.role }} · Status: {{ user.status }}
          </div>
        </ng-template>
      </tn-table>
    `,
  }),
};

export const LoadingTable: Story = {
  render: () => ({
    props: {
      tableData: sampleData,
      tableColumns: ['name', 'email', 'role'],
      loading: true,
    },
    template: `
      <p style="margin-bottom: 8px;">
        Toggle <code>[loading]</code> to see the overlay over the existing data.
      </p>
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [loading]="loading">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const LoadingEmptyTable: Story = {
  render: () => ({
    props: {
      tableData: [],
      tableColumns: ['name', 'email', 'role'],
      loading: true,
    },
    template: `
      <p style="margin-bottom: 8px;">
        Initial load: no rows yet, spinner replaces the empty state.
      </p>
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [loading]="loading"
        emptyMessage="No data yet">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const ActiveRow: Story = {
  render: () => ({
    props: {
      tableData: sampleData,
      tableColumns: ['name', 'email', 'role'],
      activeUser: sampleData[1],
      setActive(user: User) {
        this['activeUser'] = user;
      },
    },
    template: `
      <p style="margin-bottom: 8px;">
        Active: {{ activeUser?.name }} — click a row (or focus + Enter) to change
      </p>
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [activeRow]="activeUser"
        [clickable]="true"
        (rowClick)="setActive($event)">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const CustomActiveColors: Story = {
  render: () => ({
    props: {
      tableData: sampleData,
      tableColumns: ['name', 'email', 'role'],
      activeUser: sampleData[1],
      setActive(user: User) {
        this['activeUser'] = user;
      },
    },
    template: `
      <p style="margin-bottom: 8px;">
        Custom active row bg (green tint) and indicator (green).
      </p>
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [activeRow]="activeUser"
        [clickable]="true"
        activeBg="rgba(113, 191, 68, 0.15)"
        activeIndicator="var(--tn-green)"
        (rowClick)="setActive($event)">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const BorderedTable: Story = {
  args: {
    dataSource: sampleData,
    displayedColumns: ['id', 'name', 'email', 'role', 'status'],
    bordered: true,
  },
  render: (args) => ({
    props: args,
    template: `
      <tn-table
        [dataSource]="dataSource"
        [displayedColumns]="displayedColumns"
        [bordered]="bordered">
        <ng-container tnColumnDef="id">
          <ng-template tnHeaderCellDef>ID</ng-template>
          <ng-template let-user tnCellDef>{{ user.id }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="status">
          <ng-template tnHeaderCellDef>Status</ng-template>
          <ng-template let-user tnCellDef>
            <span [style.color]="user.status === 'active' ? 'var(--tn-success, var(--tn-green, #416f26))' : 'var(--tn-error-text, var(--tn-red, #b91c1c))'">
              {{ user.status }}
            </span>
          </ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const TableWithFiltering: Story = {
  render: () => ({
    props: {
      allData: sampleData,
      filteredData: sampleData,
      tableColumns: ['id', 'name', 'email', 'role', 'status'],
      filterText: '',
      updateFilter: function () {
        if (!this['filterText'].trim()) {
          this['filteredData'] = this['allData'];
        } else {
          const filter = this['filterText'].toLowerCase();
          this['filteredData'] = this['allData'].filter(
            (user: User) =>
              user.name.toLowerCase().includes(filter) ||
              user.email.toLowerCase().includes(filter) ||
              user.role.toLowerCase().includes(filter) ||
              user.status.toLowerCase().includes(filter)
          );
        }
      },
    },
    template: `
      <div style="margin-bottom: 16px;">
        <tn-input
          [(ngModel)]="filterText"
          (ngModelChange)="updateFilter()"
          placeholder="Filter users..."
          label="Filter"
          style="width: 100%;" />
      </div>

      <tn-table [dataSource]="filteredData" [displayedColumns]="tableColumns">
        <ng-container tnColumnDef="id">
          <ng-template tnHeaderCellDef>ID</ng-template>
          <ng-template let-user tnCellDef>{{ user.id }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="status">
          <ng-template tnHeaderCellDef>Status</ng-template>
          <ng-template let-user tnCellDef>
            <span [style.color]="user.status === 'active' ? 'var(--tn-success, var(--tn-green, #416f26))' : 'var(--tn-error-text, var(--tn-red, #b91c1c))'">
              {{ user.status }}
            </span>
          </ng-template>
        </ng-container>
      </tn-table>

      @if (filteredData.length === 0 && filterText.trim()) {
        <div style="text-align: center; padding: 32px; color: var(--tn-fg2);">
          No results found for "{{ filterText }}"
        </div>
      }
    `,
  }),
};

export const ColumnWidths: Story = {
  render: () => ({
    props: {
      tableData: sampleData,
      tableColumns: ['id', 'name', 'email', 'actions'],
    },
    template: `
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns">
        <ng-container tnColumnDef="id" width="60px">
          <ng-template tnHeaderCellDef>ID</ng-template>
          <ng-template let-user tnCellDef>{{ user.id }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="actions" width="48px" label="Actions" [hideLabel]="true">
          <ng-template let-user tnCellDef>⋮</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
};

export const WrappingAndFixedLayout: Story = {
  args: {
    fixedLayout: false,
    minColumnWidth: '120px',
  },
  render: (args) => ({
    props: { ...args, tableData: longValueData, tableColumns: ['task', 'target', 'schedule'] },
    template: `
      <p style="margin-bottom: 8px;">
        Text wraps at spaces rather than being truncated. By default a column is never narrower
        than the longest word in its cells, so a long unbreakable value (a dataset path) widens its
        column, and a table that can't fit its container scrolls sideways. Toggle
        <code>[fixedLayout]</code> in Controls to give every column an equal share instead of
        sizing them to their content; then a value wider than its column wraps inside it. Narrow
        the preview past <code>minColumnWidth × 3</code> to see the table scroll rather than
        shrink to unreadable columns. That floor is opt-in — this story sets
        <code>[minColumnWidth]</code> to get it; clear the control and the table keeps shrinking
        with its container instead.
      </p>
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [fixedLayout]="fixedLayout"
        [minColumnWidth]="minColumnWidth"
        [bordered]="true">
        <ng-container tnColumnDef="task">
          <ng-template tnHeaderCellDef>Task</ng-template>
          <ng-template let-row tnCellDef>{{ row.task }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="target">
          <ng-template tnHeaderCellDef>Target</ng-template>
          <ng-template let-row tnCellDef>{{ row.target }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="schedule">
          <ng-template tnHeaderCellDef>Schedule</ng-template>
          <ng-template let-row tnCellDef>{{ row.schedule }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const cell = canvas.getByText(longValueData[0].target);

    // The value wraps within its column instead of being clipped, so the cell is taller than the
    // single line it would occupy under the old nowrap + ellipsis default.
    await expect(cell).toBeInTheDocument();
    await expect(getComputedStyle(cell.closest('.tn-table__cell-content')!).whiteSpace)
      .toBe('normal');
  },
};

const auditData = [
  {
    service: 'Middleware',
    user: 'truenas_admin',
    event: 'AUTHENTICATION',
    data: 'Credentials: Password Login',
    path: '/mnt/tank/apps/production/postgresql/data/backups/nightly',
  },
  { service: 'SMB', user: 'root', event: 'CONNECT', data: 'Login', path: '/mnt/tank' },
];

export const WordWrapInNarrowContainer: Story = {
  name: 'Word Wrap in a Narrow Container',
  parameters: {
    docs: {
      description: {
        story:
          'Both tables sit in a 360px container. With the default auto layout, text wraps at spaces and a column never gets narrower than its longest word, so `AUTHENTICATION` stays whole and the table scrolls sideways instead. Under `fixedLayout` the columns share the width equally whatever their content, so a path wider than its column wraps inside it.',
      },
    },
  },
  render: () => ({
    props: { tableData: auditData },
    template: `
      <div data-testid="auto-layout" style="width: 360px;">
        <tn-table
          [dataSource]="tableData"
          [displayedColumns]="['service', 'user', 'event', 'data']">
          <ng-container tnColumnDef="service" label="Service">
            <ng-template let-row tnCellDef>{{ row.service }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="user" label="User">
            <ng-template let-row tnCellDef>{{ row.user }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="event" label="Event">
            <ng-template let-row tnCellDef>{{ row.event }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="data" label="Event Data">
            <ng-template let-row tnCellDef>{{ row.data }}</ng-template>
          </ng-container>
        </tn-table>
      </div>
      <div data-testid="fixed-layout" style="width: 360px; margin-top: 24px;">
        <tn-table
          [dataSource]="tableData"
          [displayedColumns]="['service', 'path']"
          [fixedLayout]="true">
          <ng-container tnColumnDef="service" label="Service">
            <ng-template let-row tnCellDef>{{ row.service }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="path" label="Path">
            <ng-template let-row tnCellDef>{{ row.path }}</ng-template>
          </ng-container>
        </tn-table>
      </div>
    `,
  }),
  // Wrapping and column widths are layout, which jsdom does not do, so this is the only place
  // they are checked. A text node's line count is the number of client rects its range returns.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const lines = (text: string, host: HTMLElement): number => {
      const content = within(host).getByText(text);
      const range = document.createRange();
      range.selectNodeContents(content);
      return range.getClientRects().length;
    };

    // The ids are on the wrappers because `tn-table` does not keep a `data-testid` of its own.
    const tableIn = (testId: string): HTMLElement =>
      canvas.getByTestId(testId).querySelector('tn-table') as HTMLElement;

    const autoHost = tableIn('auto-layout');
    // A single word stays on one line, so its column is at least as wide as the word…
    await expect(lines('AUTHENTICATION', autoHost)).toBe(1);
    await expect(lines('truenas_admin', autoHost)).toBe(1);
    // …which makes the table wider than its container, and its scroller scrolls.
    const autoScroller = autoHost.querySelector('.tn-table__scroller') as HTMLElement;
    await expect(autoScroller.scrollWidth).toBeGreaterThan(autoScroller.clientWidth);
    // Multi-word text still wraps at its spaces, and its row grows to hold it.
    await expect(lines('Credentials: Password Login', autoHost)).toBeGreaterThan(1);
    const [wrappedRow, singleLineRow] = [
      ...autoHost.querySelectorAll<HTMLElement>('.tn-table__row'),
    ];
    await expect(wrappedRow.getBoundingClientRect().height)
      .toBeGreaterThan(singleLineRow.getBoundingClientRect().height);

    const fixedHost = tableIn('fixed-layout');
    // Under fixedLayout the long path breaks inside itself and fits its column: neither clipped by
    // the cell nor pushing the table past its container.
    await expect(lines(auditData[0].path, fixedHost)).toBeGreaterThan(1);
    const pathContent = within(fixedHost).getByText(auditData[0].path);
    await expect(pathContent.scrollWidth).toBeLessThanOrEqual(pathContent.clientWidth);
    const fixedScroller = fixedHost.querySelector('.tn-table__scroller') as HTMLElement;
    await expect(fixedScroller.scrollWidth).toBeLessThanOrEqual(fixedScroller.clientWidth);
  },
};

export const ExpandOnRowClick: Story = {
  args: {
    singleExpand: true,
  },
  render: (args) => ({
    props: { ...args, tableData: sampleData, tableColumns: ['name', 'email', 'role'] },
    template: `
      <p style="margin-bottom: 8px;">
        The whole row toggles its detail — click it, or focus it and press Enter. With
        <code>[singleExpand]</code> on, opening one row closes the previous one; toggle it off in
        Controls to allow several at once.
      </p>
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        [expandable]="true"
        [clickable]="true"
        [expandOnRowClick]="true"
        [singleExpand]="singleExpand">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>

        <ng-template let-user tnDetailRowDef>
          <div style="padding: 8px 0;">
            Status: {{ user.status }}
          </div>
        </ng-template>
      </tn-table>
    `,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = canvas.getAllByRole('row').filter((row) => row.classList.contains('tn-table__row'));
    const chevron = (row: HTMLElement): HTMLElement =>
      row.querySelector('.tn-table__expand-button') as HTMLElement;

    // The state is announced by the chevron, not by the row: `aria-expanded` is a treegrid-row
    // attribute, so on this plain table the row could not publish it to anyone (#246).
    await expect(rows[0]).not.toHaveAttribute('aria-expanded');
    await expect(chevron(rows[0])).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(rows[0]);
    await expect(chevron(rows[0])).toHaveAttribute('aria-expanded', 'true');
    // The row keeps the half of the association its role does allow.
    await expect(rows[0]).toHaveAttribute('aria-controls');

    // singleExpand: opening the second row closes the first.
    await userEvent.click(rows[1]);
    await expect(chevron(rows[1])).toHaveAttribute('aria-expanded', 'true');
    await expect(chevron(rows[0])).toHaveAttribute('aria-expanded', 'false');
    await expect(rows[0]).not.toHaveAttribute('aria-controls');
  },
};

export const EmptyTable: Story = {
  args: {
    bordered: true
  },

  render: () => ({
    props: {
      tableData: [],
      tableColumns: ['name', 'email', 'role'],
      emptyIcon: tnIconMarker('account-group', 'mdi'),
    },
    template: `
      <tn-table
        [dataSource]="tableData"
        [displayedColumns]="tableColumns"
        emptyMessage="No users found"
        [emptyIcon]="emptyIcon">
        <ng-container tnColumnDef="name">
          <ng-template tnHeaderCellDef>Name</ng-template>
          <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="email">
          <ng-template tnHeaderCellDef>Email</ng-template>
          <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
        </ng-container>
        <ng-container tnColumnDef="role">
          <ng-template tnHeaderCellDef>Role</ng-template>
          <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
        </ng-container>
      </tn-table>
    `,
  })
};

export const ResponsiveCards: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'When the table container is narrower than `cardBreakpoint` and `mobileLayout="cards"` is set, each row collapses into a card. Card mode is opt-in — `mobileLayout` defaults to `scroll`, which keeps the table and scrolls it horizontally instead. The `cardTitle` column anchors the card header alongside any `[tnRowActionsDef]` controls; remaining columns become priority-ranked fields, with lower-priority ones folded under "More fields". With `cardEmptyPlaceholder`, an empty field shows a muted "—" rather than a label over nothing — see Frank Miller\'s role and email.\n\nThe switch is driven by a `ResizeObserver` on the table\'s own host, so it follows the **container**, not the viewport — a table in a narrow sidebar goes to cards on a wide screen. The wrapper here starts at 520px (below the breakpoint, so cards) and is resizable: **drag its bottom-right handle** past 640px to watch the regular table come back. Lowering the `cardBreakpoint` control below 520 flips it the same way.\n\nCards follow `[bordered]` the way `tn-card` does: unbordered by default, set apart from the page by their background alone. See *Responsive Cards (bordered)* for the outlined look, and *Responsive Cards (in a tn-card)* for a table on a card, where the cards are outlined without it.',
      },
    },
  },
  args: {
    // The last row's name is longer than its card header, so its title wraps.
    dataSource: [
      ...sampleData,
      {
        id: 6,
        name: 'Alexandra Montgomery-Fitzwilliam, Storage Infrastructure Administrator',
        email: 'alexandra@example.com',
        role: 'Admin',
        status: 'active',
      },
      // No role and no email, so `cardEmptyPlaceholder` shows on a primary field and a folded one.
      { id: 7, name: 'Frank Miller', email: '', role: '', status: 'inactive' },
    ].map((user) => ({ ...user, lastSignIn: user.id * 5400 })),
    displayedColumns: ['name', 'email', 'role', 'status', 'lastSignIn'],
    selectable: true,
    bordered: false,
    cardBreakpoint: 640,
    mobileLayout: 'cards',
    // Two of the three fields show directly; the rest fold, so the "More fields"
    // disclosure the description talks about is actually visible.
    cardPrimaryCount: 2,
    cardEmptyPlaceholder: true,
  },
  render: (args) => ({
    props: {
      ...args,
      editIcon: tnIconMarker('pencil', 'mdi'),
      deleteIcon: tnIconMarker('delete', 'mdi'),
    },
    template: `
      <div style="width: 520px; max-width: 100%; resize: horizontal; overflow: auto; padding: 0 8px 8px 0;">
        <tn-table
          [dataSource]="dataSource"
          [displayedColumns]="displayedColumns"
          [selectable]="selectable"
          [bordered]="bordered"
          [cardBreakpoint]="cardBreakpoint"
          [cardPrimaryCount]="cardPrimaryCount"
          [cardEmptyPlaceholder]="cardEmptyPlaceholder"
          [mobileLayout]="mobileLayout">
          <ng-container tnColumnDef="name" label="Name" [cardTitle]="true" [sortable]="true">
            <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
          </ng-container>
          <!--
            Status is weighted, not colored: the red token on the card background measures
            2.78:1, under AA. Color alone would also be the only cue, which fails 1.4.1.
          -->
          <ng-container tnColumnDef="status" label="Status" [cardPriority]="100" [sortable]="true">
            <ng-template let-user tnCellDef>
              <span [style.font-weight]="user.status === 'active' ? '600' : '400'">
                {{ user.status }}
              </span>
            </ng-template>
          </ng-container>
          <ng-container tnColumnDef="role" label="Role" [cardPriority]="80">
            <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="email" label="Email" cardLabel="Email address" [cardPriority]="20">
            <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
          </ng-container>
          <!-- A long sortable label, so the sort picker shows how it fits beside its caret. -->
          <ng-container tnColumnDef="lastSignIn" label="Seconds Since Last Sign-In" [cardPriority]="10" [sortable]="true">
            <ng-template let-user tnCellDef>{{ user.lastSignIn }}</ng-template>
          </ng-container>
          <ng-template tnRowActionsDef let-user>
            <tn-icon-button [name]="editIcon" size="lg" ariaLabel="Edit" />
            <tn-icon-button [name]="deleteIcon" size="lg" ariaLabel="Delete" />
          </ng-template>
        </tn-table>
      </div>
    `,
  }),
};

export const ResponsiveCardsBordered: Story = {
  name: 'Responsive Cards (bordered)',
  parameters: {
    docs: {
      description: {
        story:
          '`[bordered]="true"` outlines each card with a 1px `--tn-lines` border as well as the table, so the one input means "bordered" in both layouts. Without it, as in *Responsive Cards*, cards have no outline.',
      },
    },
  },
  args: {
    ...ResponsiveCards.args,
    bordered: true,
  },
  render: ResponsiveCards.render,
};

export const ResponsiveCardsDetailRow: Story = {
  name: 'Responsive Cards (detail row)',
  parameters: {
    docs: {
      description: {
        story:
          'A table with a `tnDetailRowDef` gives each card one disclosure, "Details", rather than "More fields" beside it. Opened, it shows the fields past `cardPrimaryCount`, then the detail template. Its open state is the row\'s expansion state, the same one the table layout\'s chevron toggles, so a row opened here is still open after the container widens.\n\nA row that `isRowExpandable` rules out has no detail panel, so its card keeps "More fields" — the inactive user below.',
      },
    },
  },
  args: {
    dataSource: sampleData,
    displayedColumns: ['name', 'email', 'role', 'status'],
    expandable: true,
    cardPrimaryCount: 1,
  },
  render: (args) => ({
    props: {
      ...args,
      canExpand: (user: User) => user.status !== 'inactive',
    },
    template: `
      <div style="width: 520px; max-width: 100%; resize: horizontal; overflow: auto; padding: 0 8px 8px 0;">
        <tn-table
          mobileLayout="cards"
          [dataSource]="dataSource"
          [displayedColumns]="displayedColumns"
          [expandable]="expandable"
          [isRowExpandable]="canExpand"
          [cardPrimaryCount]="cardPrimaryCount">
          <ng-container tnColumnDef="name" label="Name" [cardTitle]="true">
            <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="status" label="Status" [cardPriority]="100">
            <ng-template let-user tnCellDef>{{ user.status }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="role" label="Role" [cardPriority]="80">
            <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="email" label="Email" [cardPriority]="20">
            <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
          </ng-container>
          <ng-template let-user tnDetailRowDef>
            <p style="margin: 0;">Last signed in from 10.0.0.{{ user.id }}.</p>
          </ng-template>
        </tn-table>
      </div>
    `,
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector('.tn-table__card')).not.toBeNull());
    const first = canvasElement.querySelector('.tn-table__card') as HTMLElement;
    await expect(first.querySelector('.tn-table__card-more')).toBeNull();

    await userEvent.click(within(first).getByRole('button', { name: 'Details' }));

    const panel = first.querySelector('.tn-table__card-detail') as HTMLElement;
    await expect(panel.querySelector('.tn-table__card-field[data-column="email"]')).not.toBeNull();
    await expect(panel.textContent).toContain('Last signed in');
  },
};

/**
 * Two boot-environment names, single tokens alike for their first twenty characters, so a title
 * cut to one line renders both as the same text; and a multi-word title that has to wrap at spaces.
 */
const longTitleData = [
  { name: '28.0.0-MASTER-20261022-175229', active: 'Now/Restart', used: '2.71 GiB' },
  { name: '28.0.0-MASTER-20261029-091504', active: 'No', used: '2.69 GiB' },
  {
    name: 'Replicate the apps, virtual machine and home datasets to the offsite pool',
    active: 'No',
    used: '4.10 GiB',
  },
];

export const ResponsiveCardsLongTitles: Story = {
  name: 'Responsive Cards (long titles)',
  parameters: {
    docs: {
      description: {
        story:
          'A card title wraps rather than truncating: it is the row\'s identifier, and a touch screen has no hover to read the rest of it. Words wrap at spaces; a single token wider than the line, such as a boot environment name, breaks inside the token. The selection checkbox and the row actions stay beside the title however many lines it takes.',
      },
    },
  },
  render: () => ({
    props: {
      rows: longTitleData,
      columns: ['name', 'active', 'used'],
      activateIcon: tnIconMarker('check', 'mdi'),
      copyIcon: tnIconMarker('content-copy', 'mdi'),
      editIcon: tnIconMarker('pencil', 'mdi'),
      deleteIcon: tnIconMarker('delete', 'mdi'),
    },
    template: `
      <div style="width: 360px; max-width: 100%;">
        <tn-table
          mobileLayout="cards"
          [selectable]="true"
          [dataSource]="rows"
          [displayedColumns]="columns">
          <ng-container tnColumnDef="name" label="Name" [cardTitle]="true">
            <ng-template let-be tnCellDef>{{ be.name }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="active" label="Active">
            <ng-template let-be tnCellDef>{{ be.active }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="used" label="Used">
            <ng-template let-be tnCellDef>{{ be.used }}</ng-template>
          </ng-container>
          <ng-template tnRowActionsDef let-be>
            <tn-icon-button [name]="activateIcon" ariaLabel="Activate" />
            <tn-icon-button [name]="copyIcon" ariaLabel="Clone" />
            <tn-icon-button [name]="editIcon" ariaLabel="Rename" />
            <tn-icon-button [name]="deleteIcon" ariaLabel="Delete" />
          </ng-template>
        </tn-table>
      </div>
    `,
  }),
  // Measured in the browser because jsdom has no layout.
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelectorAll('.tn-table__card')).toHaveLength(longTitleData.length),
    );

    for (const card of canvasElement.querySelectorAll<HTMLElement>('.tn-table__card')) {
      const header = card.querySelector('.tn-table__card-header') as HTMLElement;
      const title = header.querySelector('.tn-table__card-title') as HTMLElement;
      const name = title.textContent?.trim() ?? '';

      // Nothing hidden: the title shows its whole text, on more lines than one. Every title here
      // is wider than the 360px card's header leaves it.
      await expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth);
      await expect(getComputedStyle(title).textOverflow).not.toBe('ellipsis');
      const fontSize = parseFloat(getComputedStyle(title).fontSize);
      await expect(title.getBoundingClientRect().height).toBeGreaterThanOrEqual(fontSize * 2);

      // Ordinary words stay whole: each word of a multi-word title sits on one line.
      const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
      let text = walker.nextNode();
      while (text && !text.textContent?.trim()) {
        text = walker.nextNode();
      }
      await expect(text?.textContent?.trim()).toBe(name);
      if (text && name.includes(' ')) {
        for (const match of (text.textContent ?? '').matchAll(/\S+/g)) {
          const start = match.index ?? 0;
          const range = document.createRange();
          range.setStart(text, start);
          range.setEnd(text, start + match[0].length);
          await expect(range.getClientRects()).toHaveLength(1);
        }
      }

      // The checkbox and all four actions stay in the header, inside the card, and clickable.
      card.scrollIntoView({ block: 'center' });
      const cardBox = card.getBoundingClientRect();
      const controls = [
        header.querySelector('.tn-table__card-select tn-checkbox'),
        ...header.querySelectorAll('.tn-table__card-actions tn-icon-button'),
      ] as HTMLElement[];
      await expect(controls).toHaveLength(5);
      for (const control of controls) {
        const box = control.getBoundingClientRect();
        await expect(box.width).toBeGreaterThan(0);
        await expect(box.left).toBeGreaterThanOrEqual(cardBox.left);
        await expect(box.right).toBeLessThanOrEqual(cardBox.right);
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        await expect(control.contains(hit)).toBe(true);
      }
    }

    const firstCard = canvasElement.querySelector('.tn-table__card') as HTMLElement;
    firstCard.scrollIntoView({ block: 'center' });
    const checkbox = within(firstCard).getByRole('checkbox');
    await userEvent.click(checkbox);
    await expect(checkbox).toBeChecked();
  },
};

export const ResponsiveCardsInCard: Story = {
  name: 'Responsive Cards (in a tn-card)',
  parameters: {
    docs: {
      description: {
        story:
          'A default `tn-card` is filled with `--tn-bg2`, the same fill as each row\'s card, so there the fill sets the rows apart from nothing. `tn-card` tells projected content its surface through DI, and a table on it outlines its cards with `--tn-lines` — without `[bordered]`, and without the outline `[bordered]` draws around the whole table. The same table on the page, above, keeps its unbordered cards.',
      },
    },
  },
  args: {
    dataSource: sampleData.slice(0, 3),
    displayedColumns: ['name', 'email', 'role', 'status'],
    cardPrimaryCount: 2,
  },
  render: (args) => ({
    props: args,
    template: `
      <div style="width: 520px; max-width: 100%; display: flex; flex-direction: column; gap: 16px;">
        <tn-table
          data-surface="page"
          mobileLayout="cards"
          [dataSource]="dataSource"
          [displayedColumns]="displayedColumns"
          [cardPrimaryCount]="cardPrimaryCount">
          <ng-container tnColumnDef="name" label="Name" [cardTitle]="true">
            <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="status" label="Status" [cardPriority]="100">
            <ng-template let-user tnCellDef>{{ user.status }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="role" label="Role" [cardPriority]="80">
            <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="email" label="Email" [cardPriority]="20">
            <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
          </ng-container>
        </tn-table>
        <tn-card title="Users" [fillHeight]="false">
          <tn-table
            data-surface="card"
            mobileLayout="cards"
            [dataSource]="dataSource"
            [displayedColumns]="displayedColumns"
            [cardPrimaryCount]="cardPrimaryCount">
            <ng-container tnColumnDef="name" label="Name" [cardTitle]="true">
              <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
            </ng-container>
            <ng-container tnColumnDef="status" label="Status" [cardPriority]="100">
              <ng-template let-user tnCellDef>{{ user.status }}</ng-template>
            </ng-container>
            <ng-container tnColumnDef="role" label="Role" [cardPriority]="80">
              <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
            </ng-container>
            <ng-container tnColumnDef="email" label="Email" [cardPriority]="20">
              <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
            </ng-container>
          </tn-table>
        </tn-card>
      </div>
    `,
  }),
  // Measured in the browser because jsdom applies no component stylesheet: the cards on the
  // card's `--tn-bg2` carry a border, the ones on the page do not, and neither host is outlined.
  play: async ({ canvasElement }) => {
    const onPage = canvasElement.querySelector('tn-table[data-surface="page"]') as HTMLElement;
    const onCard = canvasElement.querySelector('tn-table[data-surface="card"]') as HTMLElement;

    await waitFor(() => expect(onCard.querySelector('.tn-table__card')).not.toBeNull());
    await waitFor(() => expect(onPage.querySelector('.tn-table__card')).not.toBeNull());

    const border = (el: Element): string => {
      const style = getComputedStyle(el);
      return `${style.borderTopWidth} ${style.borderTopStyle}`;
    };

    for (const card of onCard.querySelectorAll('.tn-table__card')) {
      await expect(border(card)).toBe('1px solid');
    }
    for (const card of onPage.querySelectorAll('.tn-table__card')) {
      await expect(border(card)).toBe('0px none');
    }
    await expect(border(onCard)).toBe('0px none');
    await expect(border(onPage)).toBe('0px none');
  },
};

export const ResponsiveCardsInteractive: Story = {
  name: 'Responsive Cards (clickable + expandable)',
  parameters: {
    docs: {
      description: {
        story:
          'Card mode with `clickable`, `expandable` and `expandOnRowClick`. Activating a card — click, or focus it and press Enter — toggles its detail section and emits `rowClick`; both controls report the expanded state, deliberately — the "Details" button carries `aria-expanded` and `aria-controls` unconditionally, because it is what a screen-reader user reaches by tabbing, and the card carries the same pair while it is itself the trigger. Announcing one panel from two controls that each genuinely toggle it is the disclosure pattern applied twice: redundant, not invalid, and better than leaving the primary control mute. The active card is marked with `aria-current` rather than `aria-selected`, which `role="listitem"` does not permit.\n\nControls projected into the detail section stay usable: clicking a button or typing in a field inside the panel does not activate the card or collapse the panel out from under you.\n\n**Accessibility limitation:** a clickable card is focusable and responds to Enter/Space, but it is not *announced* as a control. The roles that would announce it (`button`, `option`) have presentational children, which would hide the card\'s own checkbox, row actions and "Details" toggle from assistive tech, so the card stays a `listitem`. If an action has to be discoverable by screen-reader users, project an explicit control through `[tnRowActionsDef]` instead of relying on card activation.',
      },
    },
  },
  args: {
    dataSource: sampleData,
    displayedColumns: ['name', 'email', 'role', 'status'],
    clickable: true,
    expandable: true,
    expandOnRowClick: true,
    cardPrimaryCount: 2,
  },
  render: (args) => ({
    props: {
      ...args,
      activeUser: sampleData[1],
      saveIcon: tnIconMarker('check', 'mdi'),
    },
    template: `
      <div style="width: 520px; max-width: 100%; resize: horizontal; overflow: auto; padding: 0 8px 8px 0;">
        <tn-table
          [dataSource]="dataSource"
          [displayedColumns]="displayedColumns"
          [clickable]="clickable"
          [expandable]="expandable"
          [expandOnRowClick]="expandOnRowClick"
          [cardPrimaryCount]="cardPrimaryCount"
          [activeRow]="activeUser"
          mobileLayout="cards"
          (rowClick)="activeUser = $event">
          <ng-container tnColumnDef="name" label="Name" [cardTitle]="true" [sortable]="true">
            <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="status" label="Status" [cardPriority]="100">
            <ng-template let-user tnCellDef>{{ user.status }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="role" label="Role" [cardPriority]="80">
            <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="email" label="Email" cardLabel="Email address" [cardPriority]="20">
            <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
          </ng-container>
          <!--
            Interactive content inside the detail panel — the case that has to keep
            working when the whole card is also clickable.
          -->
          <ng-template let-user tnDetailRowDef>
            <div style="display: flex; align-items: center; gap: 8px;">
              <tn-input
                [ariaLabel]="'Notes for ' + user.name"
                placeholder="Add a note"
                style="flex: 1;" />
              <tn-icon-button [name]="saveIcon" size="lg" ariaLabel="Save note" />
            </div>
          </ng-template>
        </tn-table>
      </div>
    `,
  }),
};

export const ScrollModePinnedColumns: Story = {
  name: 'Scroll Mode (pinned columns)',
  parameters: {
    docs: {
      description: {
        story:
          '`mobileLayout="scroll"` is the default: below `cardBreakpoint` the table is kept and scrolled horizontally, with the leading column and the `[tnRowActionsDef]` column pinned so a row stays identifiable and actionable while the middle scrolls. When `selectable` is on, the checkbox column pins at the edge and the first data column pins just past it — pinning follows the column\'s role, not its position.\n\n`fixedLayout` plus `minColumnWidth` gives the table a width floor (scaled by column count, including the actions column), which is what makes it overflow and scroll rather than wrapping every cell down to a few characters. **Drag the wrapper narrower** to see the columns pin.',
      },
    },
  },
  args: {
    dataSource: sampleData,
    displayedColumns: ['name', 'email', 'role', 'status'],
    selectable: true,
    fixedLayout: true,
    minColumnWidth: '140px',
  },
  render: (args) => ({
    props: {
      ...args,
      editIcon: tnIconMarker('pencil', 'mdi'),
      deleteIcon: tnIconMarker('delete', 'mdi'),
    },
    template: `
      <div style="width: 460px; max-width: 100%; resize: horizontal; overflow: auto; padding: 0 8px 8px 0;">
        <tn-table
          [dataSource]="dataSource"
          [displayedColumns]="displayedColumns"
          [selectable]="selectable"
          [fixedLayout]="fixedLayout"
          [minColumnWidth]="minColumnWidth"
          mobileLayout="scroll">
          <ng-container tnColumnDef="name" label="Name" [sortable]="true">
            <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="email" label="Email">
            <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="role" label="Role">
            <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="status" label="Status">
            <ng-template let-user tnCellDef>{{ user.status }}</ng-template>
          </ng-container>
          <ng-template tnRowActionsDef let-user>
            <tn-icon-button [name]="editIcon" size="lg" ariaLabel="Edit" />
            <tn-icon-button [name]="deleteIcon" size="lg" ariaLabel="Delete" />
          </ng-template>
        </tn-table>
      </div>
    `,
  }),
  // Pinning is host-scoped CSS and sticky geometry, which jsdom cannot lay out — so the unit
  // specs can only assert the state machine (the host class, which layout renders). These are the
  // invariants that actually broke: a pinned column overlapping its neighbour, a pinned action
  // button that paints but can't be clicked, and an actions column too narrow for its content.
  //
  // Run at two widths, and set them explicitly. The pinned groups only collide below ~314px
  // (the first data column's right edge is fixed once pinned, while the actions column's left edge
  // tracks the host), so a single wide measurement passes even with the pinning broken. The
  // wrapper's own `max-width: 100%` also means the effective width would otherwise depend on the
  // CI canvas — a guard whose coverage varies by viewport is not a guard.
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('tn-table') as HTMLElement;
    const wrapper = host.parentElement as HTMLElement;
    const scroller = host.querySelector('.tn-table__scroller') as HTMLElement;

    await expect(host.classList.contains('tn-table--scroll')).toBe(true);

    const settle = async (): Promise<void> => {
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    };

    const assertPinnedAt = async (width: string): Promise<void> => {
      wrapper.style.width = width;
      await settle();
      scroller.scrollLeft = 400;
      await settle();

      const row = host.querySelector('.tn-table__row') as HTMLElement;
      const cells = [...row.querySelectorAll('.tn-table__cell')] as HTMLElement[];
      const selectCell = cells[0];
      const firstDataCell = cells[1];
      const actionsCell = row.querySelector('.tn-table__actions-cell') as HTMLElement;
      await expect(selectCell.classList.contains('tn-table__select-cell')).toBe(true);

      const hostBox = host.getBoundingClientRect();
      const selectBox = selectCell.getBoundingClientRect();
      const dataBox = firstDataCell.getBoundingClientRect();

      // The checkbox column is flush with the host's left edge, and the first data column starts
      // exactly where it ends — no overlap, no gap.
      await expect(Math.round(selectBox.left)).toBe(Math.round(hostBox.left));
      await expect(Math.round(dataBox.left)).toBe(Math.round(selectBox.right));

      // The actions column stays flush with the host's right edge.
      await expect(Math.round(actionsCell.getBoundingClientRect().right))
        .toBe(Math.round(hostBox.right));

      // The projected controls fit the column, so a shortfall in `--tn-table-actions-width` fails
      // here — before a control's centre crosses the edge and silently stops being clickable. The
      // hit-test loop below does NOT catch that case on its own: a third control overflows the
      // column while its centre is still inside the host, so this assertion is the only guard.
      //
      // Compared on the cell's own scroll/client widths: `clientWidth` includes the cell's 32px of
      // padding, so measuring the content wrapper against it hands that padding over for free and
      // passes while the content overflows its real content box.
      //
      // Caveat: `scrollWidth` only sees inline-end overflow. This layout overflows right, so the
      // guard holds — but under `direction: rtl` the overflow would go left, where `scrollWidth`
      // reports nothing, and this would need a rect comparison instead.
      await expect(actionsCell.scrollWidth).toBeLessThanOrEqual(actionsCell.clientWidth);

      // Every action button is actually hittable at its centre — not merely painted.
      for (const button of [...actionsCell.querySelectorAll('button')] as HTMLElement[]) {
        const box = button.getBoundingClientRect();
        const topmost = document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2
        );
        await expect(button.contains(topmost) || button === topmost).toBe(true);
      }

      // The edge cues (#414) start where the pinned columns end, so neither sits over a pinned
      // control. Only checked where the pinned groups leave a scrolling middle: below that the
      // two groups overlap each other, and the cues' z-index keeps them under both.
      if (dataBox.right < actionsCell.getBoundingClientRect().left) {
        const startCue = host.querySelector('.tn-table__scroll-cue--start') as HTMLElement;
        const endCue = host.querySelector('.tn-table__scroll-cue--end') as HTMLElement;
        await expect(Math.round(startCue.getBoundingClientRect().left)).toBe(Math.round(dataBox.right));
        await expect(Math.round(endCue.getBoundingClientRect().right))
          .toBe(Math.round(actionsCell.getBoundingClientRect().left));
      }
      const checkbox = selectCell.querySelector('input') as HTMLElement;
      const checkboxBox = checkbox.getBoundingClientRect();
      const atCheckbox = document.elementFromPoint(
        checkboxBox.left + checkboxBox.width / 2,
        checkboxBox.top + checkboxBox.height / 2
      );
      await expect(selectCell.contains(atCheckbox)).toBe(true);
    };

    try {
      // Wide enough that the pinned groups don't meet, then narrow enough that they do.
      await assertPinnedAt('460px');
      await assertPinnedAt('280px');
    } finally {
      // Leave the published example as its template declares it. Without this the story renders at
      // the narrowest width the test uses, pre-scrolled, with the title column truncated — while
      // its own docs invite the reader to drag it narrower.
      wrapper.style.width = '460px';
      scroller.scrollLeft = 0;
      await settle();
    }
  },
};

export const ScrollModePinnedColumnsAutoLayout: Story = {
  name: 'Scroll Mode (pinned columns, auto layout)',
  parameters: {
    docs: {
      description: {
        story:
          'The same pinning under the default auto layout, with no `fixedLayout`: a selectable, expandable table in a 360px container overflows because no column gets narrower than its longest word. The checkbox column keeps its `--tn-table-select-width` even though its checkbox needs less, so the first data column, pinned at that offset, sits flush against it before and during the scroll (#422).',
      },
    },
  },
  render: () => ({
    props: { tableData: sampleData },
    template: `
      <div style="width: 360px;">
        <tn-table
          [dataSource]="tableData"
          [displayedColumns]="['name', 'email', 'role', 'status']"
          [selectable]="true"
          [expandable]="true">
          <ng-container tnColumnDef="name" label="Name">
            <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="email" label="Email">
            <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="role" label="Role">
            <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="status" label="Status">
            <ng-template let-user tnCellDef>{{ user.status }}</ng-template>
          </ng-container>
          <ng-template let-user tnDetailRowDef>
            <div style="padding: 8px 0;">{{ user.name }} — {{ user.email }}</div>
          </ng-template>
        </tn-table>
      </div>
    `,
  }),
  // Under auto layout a cell's `width` is not a floor once the table overflows: each column shrinks
  // to its min-content, which for the checkbox column is well under the offset the pinned column
  // uses. Only a browser lays that out, so this is the guard.
  play: async ({ canvasElement }) => {
    const host = canvasElement.querySelector('tn-table') as HTMLElement;
    const scroller = host.querySelector('.tn-table__scroller') as HTMLElement;
    const settle = async (): Promise<void> => {
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    };

    await settle();
    await expect(host.classList.contains('tn-table--scroll')).toBe(true);
    await expect(host.classList.contains('tn-table--fixed-layout')).toBe(false);
    await expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);

    // The header row and a body row each: the first data column starts where the checkbox column
    // ends, with no overlap and no gap.
    const assertFlush = async (): Promise<void> => {
      const rows = [
        host.querySelector('.tn-table__header-row'),
        host.querySelector('.tn-table__row'),
      ] as HTMLElement[];
      for (const row of rows) {
        const select = row.querySelector('.tn-table__select-cell') as HTMLElement;
        const firstData = select.nextElementSibling as HTMLElement;
        await expect(Math.round(select.getBoundingClientRect().left))
          .toBe(Math.round(host.getBoundingClientRect().left));
        await expect(Math.round(firstData.getBoundingClientRect().left))
          .toBe(Math.round(select.getBoundingClientRect().right));
      }
    };

    try {
      await assertFlush();
      const max = scroller.scrollWidth - scroller.clientWidth;
      for (const left of [Math.round(max / 2), max]) {
        scroller.scrollLeft = left;
        await settle();
        await assertFlush();
      }
    } finally {
      scroller.scrollLeft = 0;
      await settle();
    }
  },
};

export const ScrollEdgeCues: Story = {
  name: 'Scroll Edge Cues',
  parameters: {
    docs: {
      description: {
        story:
          'A table wider than its container shows a fade at each edge that has columns hidden past it: on the right at the start, on both sides mid-scroll, on the left at the end. Overlay scrollbars — phones, tablets, macOS by default — show nothing until a scroll starts, so without the cue a table cut at the edge looks complete. The cues stay at the visible edges, start just inside any pinned columns, never take a click, and are hidden from assistive technology. A table that fits, like the second one here, shows neither.',
      },
    },
  },
  render: () => ({
    props: { tableData: sampleData, editIcon: tnIconMarker('pencil', 'mdi') },
    template: `
      <div data-testid="overflowing" style="width: 360px;">
        <tn-table
          [dataSource]="tableData"
          [displayedColumns]="['name', 'email', 'role', 'status']">
          <ng-container tnColumnDef="name" label="Name">
            <ng-template let-user tnCellDef>{{ user.name }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="email" label="Email">
            <ng-template let-user tnCellDef>{{ user.email }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="role" label="Role">
            <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="status" label="Status">
            <ng-template let-user tnCellDef>{{ user.status }}</ng-template>
          </ng-container>
          <ng-template tnRowActionsDef let-user>
            <tn-icon-button [name]="editIcon" size="lg" ariaLabel="Edit" />
          </ng-template>
        </tn-table>
      </div>
      <div data-testid="fitting" style="width: 360px; margin-top: 24px;">
        <tn-table [dataSource]="tableData" [displayedColumns]="['id', 'role']">
          <ng-container tnColumnDef="id" label="ID">
            <ng-template let-user tnCellDef>{{ user.id }}</ng-template>
          </ng-container>
          <ng-container tnColumnDef="role" label="Role">
            <ng-template let-user tnCellDef>{{ user.role }}</ng-template>
          </ng-container>
        </tn-table>
      </div>
    `,
  }),
  // Position, overlap and hit-testing are layout, which jsdom does not do; the unit spec covers
  // the state machine and axe, and this covers what the cues look like in a browser.
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const settle = async (): Promise<void> => {
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
    };
    const parts = (testId: string): {
      host: HTMLElement; scroller: HTMLElement; start: HTMLElement; end: HTMLElement;
    } => {
      const host = canvas.getByTestId(testId).querySelector('tn-table') as HTMLElement;
      return {
        host,
        scroller: host.querySelector('.tn-table__scroller') as HTMLElement,
        start: host.querySelector('.tn-table__scroll-cue--start') as HTMLElement,
        end: host.querySelector('.tn-table__scroll-cue--end') as HTMLElement,
      };
    };
    const shown = (cue: HTMLElement): boolean => getComputedStyle(cue).opacity !== '0';

    const { host, scroller, start, end } = parts('overflowing');
    await settle();
    await expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth);

    const scrollTo = async (left: number): Promise<void> => {
      scroller.scrollLeft = left;
      await settle();
      // Past the opacity transition, so `shown` reads where it lands.
      await new Promise((resolve) => setTimeout(resolve, 250));
    };

    try {
      await scrollTo(0);
      await expect(shown(start)).toBe(false);
      await expect(shown(end)).toBe(true);

      const max = scroller.scrollWidth - scroller.clientWidth;
      await scrollTo(Math.round(max / 2));
      await expect(shown(start)).toBe(true);
      await expect(shown(end)).toBe(true);

      // Mid-scroll, the cues are at the visible strip's edges — just inside the pinned name and
      // actions columns — not wherever the content has scrolled them to.
      const row = scroller.querySelector('.tn-table__row') as HTMLElement;
      const pinnedName = row.querySelector('.tn-table__cell') as HTMLElement;
      const actions = row.querySelector('.tn-table__actions-cell') as HTMLElement;
      await expect(Math.round(start.getBoundingClientRect().left))
        .toBe(Math.round(pinnedName.getBoundingClientRect().right));
      await expect(Math.round(end.getBoundingClientRect().right))
        .toBe(Math.round(actions.getBoundingClientRect().left));

      // Never a hit target: what is under a cue's centre is the table, not the cue.
      for (const cue of [start, end]) {
        await expect(getComputedStyle(cue).pointerEvents).toBe('none');
        const box = cue.getBoundingClientRect();
        const under = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        await expect(cue.contains(under)).toBe(false);
      }
      await expect(start.getAttribute('aria-hidden')).toBe('true');

      // With a bounded height the scroller also scrolls vertically, and a classic vertical
      // scrollbar sits between the pinned actions column and the host's edge. The end cue still
      // ends at the actions column, not inside it or over the scrollbar.
      host.style.maxHeight = '100px';
      await settle();
      await expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
      await expect(Math.round(end.getBoundingClientRect().right))
        .toBe(Math.round(actions.getBoundingClientRect().left));
      host.style.maxHeight = '';
      await settle();

      await scrollTo(max);
      await expect(shown(start)).toBe(true);
      await expect(shown(end)).toBe(false);
    } finally {
      host.style.maxHeight = '';
      scroller.scrollLeft = 0;
      await settle();
    }

    const fitting = parts('fitting');
    await expect(fitting.scroller.scrollWidth).toBeLessThanOrEqual(fitting.scroller.clientWidth);
    await expect(shown(fitting.start)).toBe(false);
    await expect(shown(fitting.end)).toBe(false);
  },
};

export const ComponentHarness: Story = {
  tags: ['!dev'],
  parameters: {
    docs: {
      story: { height: 'auto' },
      canvas: { hidden: true, sourceState: 'none' },
      description: { story: harnessDoc || '' },
    },
    controls: { disable: true },
    layout: 'fullscreen',
  },
  render: () => ({ template: '' }),
};
