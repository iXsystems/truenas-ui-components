import { TestKey } from '@angular/cdk/testing';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TnChipInputComponent, TN_CHIP_INPUT_SEPARATOR_KEYS } from './chip-input.component';
import { TnChipInputHarness } from './chip-input.harness';

/**
 * The app-wide default for `[separatorKeys]`. With no binding the chip input
 * uses whatever `TN_CHIP_INPUT_SEPARATOR_KEYS` supplies (Enter plus comma when
 * nothing is provided), and an explicit binding still wins over the token.
 */

@Component({
  selector: 'tn-chip-input-separator-default-host',
  standalone: true,
  imports: [TnChipInputComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<tn-chip-input />',
})
class DefaultHostComponent {}

@Component({
  selector: 'tn-chip-input-separator-bound-host',
  standalone: true,
  imports: [TnChipInputComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<tn-chip-input [separatorKeys]="separatorKeys()" />',
})
class BoundHostComponent {
  separatorKeys = signal<string[]>(['Enter', ',']);
}

describe('TnChipInputComponent separator keys', () => {
  async function setup(
    host: typeof DefaultHostComponent | typeof BoundHostComponent,
    separatorKeys?: readonly string[],
  ): Promise<TnChipInputHarness> {
    TestBed.configureTestingModule({
      imports: [host],
      providers: separatorKeys ? [{ provide: TN_CHIP_INPUT_SEPARATOR_KEYS, useValue: separatorKeys }] : [],
    });
    const fixture = TestBed.createComponent(host);
    const loader: HarnessLoader = TestbedHarnessEnvironment.loader(fixture);
    return loader.getHarness(TnChipInputHarness);
  }

  it('commits on a comma when nothing is provided', async () => {
    const chipInput = await setup(DefaultHostComponent);
    await chipInput.typeText('08:00');
    await chipInput.pressKey(',');

    expect(await chipInput.getChips()).toEqual(['08:00']);
  });

  it('does not commit on a comma when the token leaves it out', async () => {
    const chipInput = await setup(DefaultHostComponent, ['Enter']);
    await chipInput.typeText('--chmod=D755');
    await chipInput.pressKey(',');

    expect(await chipInput.getChips()).toEqual([]);
  });

  it('commits a value that contains a comma on Enter when the token leaves the comma out', async () => {
    const chipInput = await setup(DefaultHostComponent, ['Enter']);
    await chipInput.typeText('--chmod=D755,F644');
    await chipInput.pressKey(TestKey.ENTER);

    expect(await chipInput.getChips()).toEqual(['--chmod=D755,F644']);
  });

  it('still commits on Enter when the token leaves Enter out', async () => {
    const chipInput = await setup(DefaultHostComponent, [' ']);
    await chipInput.typeText('a,b');
    await chipInput.pressKey(TestKey.ENTER);

    expect(await chipInput.getChips()).toEqual(['a,b']);
  });

  it('lets an explicit [separatorKeys] binding win over the token', async () => {
    const chipInput = await setup(BoundHostComponent, ['Enter']);
    await chipInput.typeText('08:00');
    await chipInput.pressKey(',');

    expect(await chipInput.getChips()).toEqual(['08:00']);
  });
});
