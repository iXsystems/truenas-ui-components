import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TnTableTesting } from './table-testing';
import { TnTableComponent, TN_TABLE_DEFAULT_LABELS, TN_TABLE_LABELS, type TnTableLabels } from './table.component';
import { accessibleName } from '../a11y/accessible-name-testing';
import {
  TnCellDefDirective, TnHeaderCellDefDirective, TnTableColumnDirective,
} from '../table-column/table-column.directive';

interface App {
  name: string;
  state: string;
}

/**
 * The selection checkboxes' names (#412). A row checkbox is `hideLabel`, so its label is the
 * whole of what a screen reader announces: it has to name the row, not its position, and it has
 * to come through `TN_TABLE_LABELS` like the rest of the chrome.
 *
 * The title column is `application` while the row's name is `name` — the shape of the web UI's
 * Installed Apps table, where `getCellValue` finds nothing under the column key.
 */
@Component({
  selector: 'tn-table-selection-labels-host',
  standalone: true,
  imports: [TnTableComponent, TnTableColumnDirective, TnHeaderCellDefDirective, TnCellDefDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  // eslint-disable-next-line @angular-eslint/component-max-inline-declarations
  template: `
    <tn-table
      mobileLayout="cards"
      [selectable]="true"
      [dataSource]="rows()"
      [displayedColumns]="columns()"
      [rowLabel]="rowLabel()">
      <ng-container tnColumnDef="application" label="Application">
        <ng-template tnHeaderCellDef>Application</ng-template>
        <ng-template let-row tnCellDef>{{ row.name }}</ng-template>
      </ng-container>
      <ng-container tnColumnDef="name" label="Name">
        <ng-template tnHeaderCellDef>Name</ng-template>
        <ng-template let-row tnCellDef>{{ row.name }}</ng-template>
      </ng-container>
      <ng-container tnColumnDef="state" label="State">
        <ng-template tnHeaderCellDef>State</ng-template>
        <ng-template let-row tnCellDef>{{ row.state }}</ng-template>
      </ng-container>
    </tn-table>
  `
})
class SelectionLabelsHostComponent {
  rows = signal<App[]>([{ name: 'plex', state: 'Running' }, { name: 'minio', state: 'Stopped' }]);
  columns = signal(['application', 'state']);
  rowLabel = signal<((row: App) => string) | undefined>((row) => row.name);
}

describe('TnTableComponent selection labels', () => {
  const french: TnTableLabels = {
    ...TN_TABLE_DEFAULT_LABELS,
    selectAll: 'Tout sélectionner',
    selectRow: '{row} : sélectionner',
  };

  type Fixture = ComponentFixture<SelectionLabelsHostComponent>;

  const CARD_WIDTH = 320;
  const TABLE_WIDTH = 1200;

  /**
   * @param width Below `cardBreakpoint` the table renders cards; above it, the `<table>`.
   * @param configure Applied to the host before the first render.
   */
  function setup(
    width: number,
    labels?: TnTableLabels,
    configure: (host: SelectionLabelsHostComponent) => void = () => undefined,
  ): Fixture {
    TestBed.configureTestingModule({
      imports: [SelectionLabelsHostComponent, NoopAnimationsModule],
      providers: labels ? [{ provide: TN_TABLE_LABELS, useValue: labels }] : [],
    });
    const fixture = TestBed.createComponent(SelectionLabelsHostComponent);
    configure(fixture.componentInstance);
    fixture.detectChanges();
    // jsdom has no ResizeObserver, hence the installed stand-in.
    TnTableTesting.emitContainerWidth(width);
    fixture.detectChanges();
    return fixture;
  }

  const ROW_SELECTOR = {
    table: '.tn-table__row .tn-table__select-cell input[type="checkbox"]',
    cards: '.tn-table__card-select input[type="checkbox"]',
  };

  const ALL_SELECTOR = {
    table: '.tn-table__header .tn-table__select-cell input[type="checkbox"]',
    cards: '.tn-table__cards-selectall input[type="checkbox"]',
  };

  const names = (fixture: Fixture, selector: string): (string | null)[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector))
      .map((el) => accessibleName(el));

  let restoreResizeObserver: () => void;

  beforeEach(() => { restoreResizeObserver = TnTableTesting.installResizeObserver(); });

  afterEach(() => {
    restoreResizeObserver();
    TestBed.resetTestingModule();
  });

  describe.each([
    ['table', TABLE_WIDTH],
    ['cards', CARD_WIDTH],
  ] as const)('in %s mode', (mode, width) => {
    it('names each row checkbox from rowLabel', () => {
      const fixture = setup(width);
      expect(names(fixture, ROW_SELECTOR[mode])).toEqual(['Select plex', 'Select minio']);
    });

    it('places the row name where the selectRow label puts {row}', () => {
      const fixture = setup(width, french);
      expect(names(fixture, ROW_SELECTOR[mode])).toEqual(['plex : sélectionner', 'minio : sélectionner']);
    });

    it('names select-all from the selectAll label', () => {
      expect(names(setup(width), ALL_SELECTOR[mode])).toEqual(['Select all']);
      TestBed.resetTestingModule();
      expect(names(setup(width, french), ALL_SELECTOR[mode])).toEqual(['Tout sélectionner']);
    });

    it('falls back to the card-title value when rowLabel is not set and the value is a string', () => {
      const fixture = setup(width, undefined, (host) => {
        host.rowLabel.set(undefined);
        host.columns.set(['name', 'state']);
      });
      expect(names(fixture, ROW_SELECTOR[mode])).toEqual(['Select plex', 'Select minio']);
    });

    it('falls back to the row number when neither rowLabel nor a string card-title value exists', () => {
      const fixture = setup(width, undefined, (host) => host.rowLabel.set(undefined));
      expect(names(fixture, ROW_SELECTOR[mode])).toEqual(['Select row 1', 'Select row 2']);
    });

    it('treats a blank rowLabel result as no name', () => {
      const fixture = setup(width, undefined, (host) => host.rowLabel.set(() => '  '));
      expect(names(fixture, ROW_SELECTOR[mode])).toEqual(['Select row 1', 'Select row 2']);
    });
  });

  it('falls back past a card-title value that is not a string', () => {
    const fixture = setup(TABLE_WIDTH, undefined, (host) => {
      host.rowLabel.set(undefined);
      host.rows.set([{ name: 'plex', state: 'Running', application: { id: 1 } } as unknown as App]);
    });
    expect(names(fixture, ROW_SELECTOR.table)).toEqual(['Select row 1']);
  });
});
