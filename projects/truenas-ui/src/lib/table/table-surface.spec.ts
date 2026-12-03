import { readFileSync } from 'fs';
import { join } from 'path';
import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { TnTableComponent } from './table.component';
import { TnCardComponent } from '../card/card.component';
import { TnCellDefDirective, TnTableColumnDirective } from '../table-column/table-column.directive';

/**
 * A default `tn-card` is filled with `--tn-bg2`, the fill of card-mode rows too, so a table's
 * cards inside one ran together (#421). The card publishes its surface through `TN_SURFACE` and
 * the table outlines its cards while that surface is `--tn-bg2`.
 *
 * Jest applies no stylesheet, so the class is asserted here and the rule against the source;
 * the computed border is asserted in a real browser by the *Responsive Cards (in a tn-card)* story.
 */
@Component({
  selector: 'tn-table-surface-host',
  standalone: true,
  imports: [TnCardComponent, TnTableComponent, TnTableColumnDirective, TnCellDefDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  // eslint-disable-next-line @angular-eslint/component-max-inline-declarations
  template: `
    @if (inCard()) {
      <tn-card [background]="background()">
        @if (nested()) {
          <tn-card [background]="false">
            <tn-table mobileLayout="cards" [dataSource]="rows" [displayedColumns]="['name']" />
          </tn-card>
        } @else {
          <tn-table mobileLayout="cards" [dataSource]="rows" [displayedColumns]="['name']" />
        }
      </tn-card>
    } @else {
      <tn-table mobileLayout="cards" [dataSource]="rows" [displayedColumns]="['name']" />
    }
  `,
})
class SurfaceHostComponent {
  inCard = signal(true);
  background = signal(true);
  nested = signal(false);
  rows = [{ name: 'alpha' }];
}

describe('TnTableComponent on a tn-card surface', () => {
  const create = (state: { inCard?: boolean; background?: boolean; nested?: boolean }) => {
    TestBed.configureTestingModule({ imports: [SurfaceHostComponent, NoopAnimationsModule] });
    const fixture = TestBed.createComponent(SurfaceHostComponent);
    fixture.componentInstance.inCard.set(state.inCard ?? true);
    fixture.componentInstance.background.set(state.background ?? true);
    fixture.componentInstance.nested.set(state.nested ?? false);
    fixture.detectChanges();
    const host = fixture.nativeElement.querySelector('tn-table') as HTMLElement;
    return { fixture, host };
  };

  it('marks a table inside a default tn-card as on --tn-bg2', () => {
    const { host } = create({});
    expect(host.classList).toContain('tn-table--on-bg2');
    expect(host.classList).not.toContain('tn-table--bordered');
  });

  it('leaves a table on the page unmarked', () => {
    const { host } = create({ inCard: false });
    expect(host.classList).not.toContain('tn-table--on-bg2');
  });

  it('leaves a table unmarked inside a tn-card that fills nothing', () => {
    const { host } = create({ background: false });
    expect(host.classList).not.toContain('tn-table--on-bg2');
  });

  it('follows the card background when it changes', () => {
    const { fixture, host } = create({});
    fixture.componentInstance.background.set(false);
    fixture.detectChanges();
    expect(host.classList).not.toContain('tn-table--on-bg2');
  });

  it('takes the surface of the filled card around an unfilled one', () => {
    const { host } = create({ nested: true });
    expect(host.classList).toContain('tn-table--on-bg2');
  });

  it('outlines cards on --tn-bg2 with the rule [bordered] uses, without the host outline', () => {
    const scss = readFileSync(join(__dirname, 'table.component.scss'), 'utf8')
      .replace(/\/\/[^\n]*/g, '')
      .replace(/\s+/g, ' ');

    expect(scss).toContain(':host(.tn-table--on-bg2) .tn-table__card { border: 1px solid var(--tn-lines); }');
    expect(scss).not.toMatch(/:host\(\.tn-table--on-bg2\) \{/);
  });
});
