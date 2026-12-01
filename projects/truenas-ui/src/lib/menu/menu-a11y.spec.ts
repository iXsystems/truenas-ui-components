import { Component, signal, viewChild, ChangeDetectionStrategy } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { TnMenuItemComponent } from './menu-item.component';
import { TnMenuTriggerDirective } from './menu-trigger.directive';
import type { TnMenuItem } from './menu.component';
import { TnMenuComponent } from './menu.component';
import { accessibleName } from '../a11y/accessible-name-testing';

/**
 * Guards #411: a menu item's icons are decoration, so its accessible name is
 * its label. It used to be "refresh Restart", or "Turn Off Service lock" with
 * the suffix icon from #409.
 */

@Component({
  standalone: true,
  imports: [TnMenuComponent, TnMenuItemComponent, TnMenuTriggerDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  // eslint-disable-next-line @angular-eslint/component-max-inline-declarations
  template: `
    <button class="trigger" [tnMenuTriggerFor]="menu">Open</button>
    <tn-menu #menu [items]="items()">
      <tn-menu-item label="Projected prefix" icon="refresh" iconLibrary="mdi" />
      <tn-menu-item label="Projected suffix" suffixIcon="lock" suffixIconLibrary="mdi" />
      <tn-menu-item label="Projected both" icon="refresh" iconLibrary="mdi" suffixIcon="lock" suffixIconLibrary="mdi" />
    </tn-menu>
  `,
})
class HostComponent {
  items = signal<TnMenuItem[]>([
    { id: 'prefix', label: 'Restart', icon: 'refresh', iconLibrary: 'mdi' },
    { id: 'suffix', label: 'Turn Off Service', suffixIcon: 'lock', suffixIconLibrary: 'mdi' },
    { id: 'both', label: 'Both', icon: 'refresh', iconLibrary: 'mdi', suffixIcon: 'lock', suffixIconLibrary: 'mdi' },
    {
      id: 'nested',
      label: 'More',
      icon: 'dots-horizontal',
      iconLibrary: 'mdi',
      suffixIcon: 'lock',
      suffixIconLibrary: 'mdi',
      children: [{ id: 'child', label: 'Child' }],
    },
  ]);
  trigger = viewChild.required(TnMenuTriggerDirective);
}

function item(label: string): HTMLElement {
  return Array.from(document.querySelectorAll<HTMLElement>('.tn-menu-item'))
    .find((el) => el.querySelector('.tn-menu-item-label')?.textContent?.trim() === label)!;
}

describe('tn-menu item accessible names (#411)', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.trigger') as HTMLElement).click();
    fixture.detectChanges();
  });

  afterEach(() => fixture.componentInstance.trigger().closeMenu());

  it.each([
    'Projected prefix',
    'Projected suffix',
    'Projected both',
    'Restart',
    'Turn Off Service',
    'Both',
    'More',
  ])('names "%s" by its label alone', (label) => {
    expect(item(label).getAttribute('role')).toBe('menuitem');
    expect(accessibleName(item(label))).toBe(label);
  });
});
