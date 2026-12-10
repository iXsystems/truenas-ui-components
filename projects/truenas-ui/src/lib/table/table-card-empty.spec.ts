import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TnTableTesting } from './table-testing';
import { TnTableComponent } from './table.component';
import { TnTableHarness } from './table.harness';
import {
  TnCellDefDirective,
  TnDetailRowDefDirective,
  TnTableColumnDirective,
} from '../table-column/table-column.directive';

interface Share {
  name: string;
  path: string | null;
  comment?: string;
  owner?: { name: string };
  count: number;
  enabled: boolean;
}

/**
 * `path` has no template, `comment` has one that shows `row.comment`, and `ownerName` shows
 * `row.owner.name`, which `row.ownerName` cannot see, so it supplies its own check. `count` and
 * `enabled` carry `0` and `false`, which are values.
 */
const SHARES: Share[] = [
  { name: 'empty', path: null, comment: '   ', owner: { name: '' }, count: 0, enabled: false },
  { name: 'full', path: '/mnt/tank', comment: 'Media', owner: { name: 'root' }, count: 5, enabled: true },
];

@Component({
  selector: 'tn-table-card-empty-test',
  standalone: true,
  imports: [TnTableComponent, TnTableColumnDirective, TnCellDefDirective, TnDetailRowDefDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  // eslint-disable-next-line @angular-eslint/component-max-inline-declarations
  template: `
    <tn-table
      mobileLayout="cards"
      [dataSource]="rows"
      [displayedColumns]="['name', 'path', 'comment', 'ownerName', 'count', 'enabled']"
      [cardEmptyPlaceholder]="placeholder()"
      [cardPrimaryCount]="primaryCount()"
      [expandable]="expandable()">
      <ng-container tnColumnDef="name" label="Name" [cardTitle]="true">
        <ng-template let-row tnCellDef>{{ row.name }}</ng-template>
      </ng-container>
      <ng-container tnColumnDef="path" label="Path" />
      <ng-container tnColumnDef="comment" label="Comment">
        <ng-template let-row tnCellDef>{{ row.comment }}</ng-template>
      </ng-container>
      <ng-container tnColumnDef="ownerName" label="Owner" [cardIsEmpty]="ownerIsEmpty">
        <ng-template let-row tnCellDef>{{ row.owner?.name }}</ng-template>
      </ng-container>
      <ng-container tnColumnDef="count" label="Count" />
      <ng-container tnColumnDef="enabled" label="Enabled">
        <ng-template let-row tnCellDef>{{ row.enabled }}</ng-template>
      </ng-container>
      <ng-template let-row tnDetailRowDef>Detail for {{ row.name }}</ng-template>
    </tn-table>
  `,
})
class CardEmptyHostComponent {
  rows = SHARES;
  placeholder = signal(true);
  primaryCount = signal(5);
  expandable = signal(false);
  ownerIsEmpty = (row: Share): boolean => !row.owner?.name;
}

describe('TnTableComponent card empty placeholder', () => {
  let fixture: ComponentFixture<CardEmptyHostComponent>;
  let host: CardEmptyHostComponent;
  let loader: HarnessLoader;
  let restoreResizeObserver: () => void;

  beforeEach(() => {
    restoreResizeObserver = TnTableTesting.installResizeObserver();
    TestBed.configureTestingModule({ imports: [CardEmptyHostComponent, NoopAnimationsModule] });
    fixture = TestBed.createComponent(CardEmptyHostComponent);
    host = fixture.componentInstance;
    loader = TestbedHarnessEnvironment.loader(fixture);
  });

  afterEach(() => {
    restoreResizeObserver();
    TestBed.resetTestingModule();
  });

  function render(width = 320): void {
    fixture.detectChanges();
    TnTableTesting.emitContainerWidth(width);
    fixture.detectChanges();
  }

  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;

  const field = (row: number, column: string): HTMLElement =>
    root().querySelector<HTMLElement>(
      `.tn-table__card[data-row-index="${row}"] .tn-table__card-field[data-column="${column}"] .tn-table__card-field-value`,
    )!;

  const hasPlaceholder = (row: number, column: string): boolean =>
    !!field(row, column).querySelector('.tn-table__card-field-empty');

  it('marks no field when the input is unset, and leaves empty values blank', () => {
    host.placeholder.set(false);
    render();

    expect(root().querySelector('.tn-table__card-field-empty')).toBeNull();
    expect(root().querySelector('[data-empty]')).toBeNull();
    expect(field(0, 'path').textContent!.trim()).toBe('');
    expect(field(0, 'comment').textContent!.trim()).toBe('');
  });

  it('shows the placeholder for a null value in a column without a template', () => {
    render();
    expect(hasPlaceholder(0, 'path')).toBe(true);
    expect(hasPlaceholder(1, 'path')).toBe(false);
    expect(field(1, 'path').textContent!.trim()).toBe('/mnt/tank');
  });

  it('shows the placeholder for a whitespace-only value in a column with a template', () => {
    render();
    expect(hasPlaceholder(0, 'comment')).toBe(true);
    expect(hasPlaceholder(1, 'comment')).toBe(false);
    expect(field(1, 'comment').textContent!.trim()).toBe('Media');
  });

  it('lets a column override the check, in both directions', () => {
    render();
    // `row.ownerName` is undefined on both rows, so the default rule would mark both.
    expect(hasPlaceholder(0, 'ownerName')).toBe(true);
    expect(hasPlaceholder(1, 'ownerName')).toBe(false);
    expect(field(1, 'ownerName').textContent!.trim()).toBe('root');
  });

  it('treats 0 and false as values', () => {
    render();
    expect(hasPlaceholder(0, 'count')).toBe(false);
    expect(field(0, 'count').textContent!.trim()).toBe('0');
    expect(hasPlaceholder(0, 'enabled')).toBe(false);
    expect(field(0, 'enabled').textContent!.trim()).toBe('false');
  });

  it('hides the dash from screen readers and names the field with the emptyValue label', () => {
    render();
    const value = field(0, 'path');
    expect(value.querySelector('.tn-table__card-field-empty')!.getAttribute('aria-hidden')).toBe('true');
    expect(value.querySelector('.cdk-visually-hidden')!.textContent!.trim()).toBe('None');
  });

  it('shows the placeholder among the fields folded under "More fields"', () => {
    host.primaryCount.set(1);
    render();
    const more = root().querySelector('.tn-table__card[data-row-index="0"] .tn-table__card-more')!;
    expect(more.querySelector('[data-column="comment"] .tn-table__card-field-empty')).not.toBeNull();
  });

  it('shows the placeholder among the fields folded into "Details"', async () => {
    host.primaryCount.set(1);
    host.expandable.set(true);
    render();
    const harness = await loader.getHarness(TnTableHarness);
    await harness.expandCardMoreFields(0);
    const detail = root().querySelector('.tn-table__card[data-row-index="0"] .tn-table__card-detail')!;
    expect(detail.querySelector('[data-column="comment"] .tn-table__card-field-empty')).not.toBeNull();
  });

  it('never shows the placeholder in the regular table layout', () => {
    render(1200);
    expect(root().querySelector('.tn-table__table')).not.toBeNull();
    expect(root().querySelector('.tn-table__card-field-empty')).toBeNull();
    expect(root().textContent).not.toContain('—');
    expect(root().textContent).not.toContain('None');
  });

  it('reads an empty field as an empty string through the harness', async () => {
    render();
    const harness = await loader.getHarness(TnTableHarness);
    expect(await harness.getCardFieldValue(0, 'path')).toBe('');
    expect(await harness.getCardFieldValue(0, 'comment')).toBe('');
    expect(await harness.getCardFieldValue(0, 'ownerName')).toBe('');
    expect(await harness.getCardFieldValue(0, 'count')).toBe('0');
    expect(await harness.getCardFieldValue(1, 'path')).toBe('/mnt/tank');
  });
});
