import { Clipboard } from '@angular/cdk/clipboard';
import type { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { TN_COPY_BUTTON_CONFIRM_MS, TnCopyButtonComponent } from './copy-button.component';
import { TnCopyButtonHarness } from './copy-button.harness';
import { accessibleName } from '../a11y/accessible-name-testing';

@Component({
  standalone: true,
  imports: [TnCopyButtonComponent],
  template: `@if (shown()) {
    <tn-copy-button text="2027-03-14" ariaLabel="Copy expiration date" testId="copy-expiration" (copied)="results.push($event)" />
  }`,
})
class HostComponent {
  shown = signal(true);
  results: boolean[] = [];
}

describe('TnCopyButtonComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let loader: HarnessLoader;
  let clipboard: { copy: jest.Mock<boolean, [string]> };

  const button = () => fixture.nativeElement.querySelector('button') as HTMLButtonElement;

  beforeEach(async () => {
    clipboard = { copy: jest.fn<boolean, [string]>(() => true) };
    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: Clipboard, useValue: clipboard }],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    loader = TestbedHarnessEnvironment.loader(fixture);
  });

  afterEach(() => jest.useRealTimers());

  it('renders an icon button showing the copy icon', async () => {
    const copy = await loader.getHarness(TnCopyButtonHarness);

    expect(fixture.nativeElement.querySelector('tn-icon-button')).not.toBeNull();
    expect(await copy.isShowingCheck()).toBe(false);
    expect(fixture.nativeElement.querySelector('tn-icon').getAttribute('name')).toBe('mdi-content-copy');
  });

  it('is named by its ariaLabel', async () => {
    const copy = await loader.getHarness(TnCopyButtonHarness.with({ ariaLabel: 'Copy expiration date' }));

    expect(await copy.getAriaLabel()).toBe('Copy expiration date');
    expect(accessibleName(button())).toBe('Copy expiration date');
  });

  it('gives the button the test id button-<testId>', () => {
    expect(button().getAttribute('data-testid')).toBe('button-copy-expiration');
  });

  it('copies its text through the CDK Clipboard on click', async () => {
    const copy = await loader.getHarness(TnCopyButtonHarness);
    await copy.click();

    expect(clipboard.copy).toHaveBeenCalledTimes(1);
    expect(clipboard.copy).toHaveBeenCalledWith('2027-03-14');
  });

  it('shows a check after a successful copy and emits true', async () => {
    const copy = await loader.getHarness(TnCopyButtonHarness);
    await copy.click();

    expect(await copy.isShowingCheck()).toBe(true);
    expect(fixture.componentInstance.results).toEqual([true]);
  });

  it('keeps the copy icon after a failed copy and emits false', async () => {
    clipboard.copy.mockReturnValue(false);
    const copy = await loader.getHarness(TnCopyButtonHarness);
    await copy.click();

    expect(await copy.isShowingCheck()).toBe(false);
    expect(fixture.componentInstance.results).toEqual([false]);
  });

  it('emits once for each attempt', async () => {
    const copy = await loader.getHarness(TnCopyButtonHarness);
    await copy.click();
    clipboard.copy.mockReturnValue(false);
    await copy.click();

    expect(fixture.componentInstance.results).toEqual([true, false]);
  });

  describe('the confirmation timer', () => {
    beforeEach(() => jest.useFakeTimers());

    function click(): void {
      button().click();
      fixture.detectChanges();
    }

    function advance(ms: number): void {
      jest.advanceTimersByTime(ms);
      fixture.detectChanges();
    }

    const showingCheck = () =>
      fixture.nativeElement.querySelector('tn-icon').getAttribute('name') === 'mdi-check';

    it('returns to the copy icon after the confirmation time', () => {
      click();
      expect(showingCheck()).toBe(true);

      advance(TN_COPY_BUTTON_CONFIRM_MS - 1);
      expect(showingCheck()).toBe(true);

      advance(1);
      expect(showingCheck()).toBe(false);
    });

    it('restarts the wait on a second copy inside it', () => {
      click();
      advance(TN_COPY_BUTTON_CONFIRM_MS - 500);
      click();

      advance(TN_COPY_BUTTON_CONFIRM_MS - 1);
      expect(showingCheck()).toBe(true);

      advance(1);
      expect(showingCheck()).toBe(false);
    });

    it('clears the pending timer when destroyed', () => {
      click();
      expect(jest.getTimerCount()).toBe(1);

      fixture.componentInstance.shown.set(false);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('tn-copy-button')).toBeNull();
      expect(jest.getTimerCount()).toBe(0);
    });
  });
});
