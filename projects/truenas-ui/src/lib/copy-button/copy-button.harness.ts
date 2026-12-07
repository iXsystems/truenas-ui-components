import type { BaseHarnessFilters } from '@angular/cdk/testing';
import { ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/**
 * Harness for interacting with tn-copy-button in tests.
 * Clicks the button and reads whether the check confirming a copy is showing.
 *
 * @example
 * ```typescript
 * const copy = await loader.getHarness(
 *   TnCopyButtonHarness.with({ ariaLabel: 'Copy expiration date' })
 * );
 * await copy.click();
 * expect(await copy.isShowingCheck()).toBe(true);
 * ```
 */
export class TnCopyButtonHarness extends ComponentHarness {
  /**
   * The selector for the host element of a `TnCopyButtonComponent` instance.
   */
  static hostSelector = 'tn-copy-button';

  private button = this.locatorFor('button');
  private icon = this.locatorFor('tn-icon');

  /**
   * Gets a `HarnessPredicate` that can be used to search for a copy button
   * with specific attributes.
   *
   * @param options Options for filtering which copy button instances are considered a match.
   * @returns A `HarnessPredicate` configured with the given options.
   *
   * @example
   * ```typescript
   * const copy = await loader.getHarness(
   *   TnCopyButtonHarness.with({ ariaLabel: 'Copy expiration date' })
   * );
   * ```
   */
  static with(options: CopyButtonHarnessFilters = {}) {
    return new HarnessPredicate(TnCopyButtonHarness, options)
      .addOption('ariaLabel', options.ariaLabel, (harness, label) =>
        HarnessPredicate.stringMatches(harness.getAriaLabel(), label));
  }

  /**
   * Gets the button's accessible name.
   *
   * @returns Promise resolving to the button's `aria-label`.
   *
   * @example
   * ```typescript
   * const copy = await loader.getHarness(TnCopyButtonHarness);
   * expect(await copy.getAriaLabel()).toBe('Copy expiration date');
   * ```
   */
  async getAriaLabel(): Promise<string | null> {
    return (await this.button()).getAttribute('aria-label');
  }

  /**
   * Checks whether the check confirming a successful copy is showing, rather
   * than the copy icon.
   *
   * @returns Promise resolving to true while the check is showing.
   *
   * @example
   * ```typescript
   * const copy = await loader.getHarness(TnCopyButtonHarness);
   * await copy.click();
   * expect(await copy.isShowingCheck()).toBe(true);
   * ```
   */
  async isShowingCheck(): Promise<boolean> {
    return (await (await this.icon()).getAttribute('name')) === 'mdi-check';
  }

  /**
   * Clicks the button, copying its text.
   *
   * @returns Promise that resolves when the click action is complete.
   *
   * @example
   * ```typescript
   * const copy = await loader.getHarness(TnCopyButtonHarness);
   * await copy.click();
   * ```
   */
  async click(): Promise<void> {
    return (await this.button()).click();
  }
}

/**
 * A set of criteria that can be used to filter a list of `TnCopyButtonHarness` instances.
 */
export interface CopyButtonHarnessFilters extends BaseHarnessFilters {
  /** Filters by the button's accessible name. */
  ariaLabel?: string | RegExp;
}
