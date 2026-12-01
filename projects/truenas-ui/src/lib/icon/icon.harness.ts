import type { BaseHarnessFilters } from '@angular/cdk/testing';
import { ComponentHarness, HarnessPredicate } from '@angular/cdk/testing';

/**
 * Harness for interacting with tn-icon in tests.
 * Provides filtering by icon name and library for existence checks, as well as click interaction.
 *
 * @example
 * ```typescript
 * // Check for existence
 * const icon = await loader.getHarness(TnIconHarness);
 *
 * // Find icon by name
 * const folderIcon = await loader.getHarness(
 *   TnIconHarness.with({ name: 'folder' })
 * );
 *
 * // Find icon by name and library
 * const mdiIcon = await loader.getHarness(
 *   TnIconHarness.with({ name: 'account-circle', library: 'mdi' })
 * );
 *
 * // Check if icon exists
 * const hasIcon = await loader.hasHarness(
 *   TnIconHarness.with({ name: 'check' })
 * );
 *
 * // Click an icon
 * const closeIcon = await loader.getHarness(
 *   TnIconHarness.with({ name: 'close' })
 * );
 * await closeIcon.click();
 * ```
 */
export class TnIconHarness extends ComponentHarness {
  /**
   * The selector for the host element of a `TnIconComponent` instance.
   */
  static hostSelector = 'tn-icon';

  /**
   * Gets a `HarnessPredicate` that can be used to search for an icon
   * with specific attributes.
   *
   * @param options Options for filtering which icon instances are considered a match.
   * @returns A `HarnessPredicate` configured with the given options.
   *
   * @example
   * ```typescript
   * // Find icon by name
   * const icon = await loader.getHarness(
   *   TnIconHarness.with({ name: 'home' })
   * );
   *
   * // Find icon by library
   * const customIcon = await loader.getHarness(
   *   TnIconHarness.with({ library: 'custom' })
   * );
   *
   * // Find icon with specific size
   * const largeIcon = await loader.getHarness(
   *   TnIconHarness.with({ size: 'lg' })
   * );
   * ```
   */
  static with(options: IconHarnessFilters = {}) {
    return new HarnessPredicate(TnIconHarness, options)
      .addOption('name', options.name, async (harness, name) => {
        return (await harness.getName()) === name;
      })
      .addOption('library', options.library, async (harness, library) => {
        return (await harness.getLibrary()) === library;
      })
      .addOption('size', options.size, async (harness, size) => {
        return (await harness.getSize()) === size;
      })
      .addOption('fullSize', options.fullSize, async (harness, fullSize) => {
        return (await harness.isFullSize()) === fullSize;
      })
      .addOption('customSize', options.customSize, async (harness, customSize) => {
        return (await harness.getCustomSize()) === customSize;
      })
      .addOption('testId', options.testId, async (harness, testId) => {
        return (await harness.getTestId()) === testId;
      });
  }

  private root = this.locatorFor('.tn-icon');

  /**
   * Gets the icon name.
   *
   * @returns Promise resolving to the icon name.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness);
   * const name = await icon.getName();
   * expect(name).toBe('folder');
   * ```
   */
  async getName(): Promise<string | null> {
    const host = await this.host();
    return host.getAttribute('name');
  }

  /**
   * Gets the icon library.
   *
   * @returns Promise resolving to the icon library.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness);
   * const library = await icon.getLibrary();
   * expect(library).toBe('mdi');
   * ```
   */
  async getLibrary(): Promise<string | null> {
    const host = await this.host();
    return host.getAttribute('library');
  }

  /**
   * Gets the icon size.
   *
   * @returns Promise resolving to the icon size.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness);
   * const size = await icon.getSize();
   * expect(size).toBe('lg');
   * ```
   */
  async getSize(): Promise<string | null> {
    const host = await this.host();
    return host.getAttribute('size');
  }

  /**
   * Gets the icon color.
   *
   * @returns Promise resolving to the icon color.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness);
   * const color = await icon.getColor();
   * expect(color).toBe('primary');
   * ```
   */
  async getColor(): Promise<string | null> {
    const host = await this.host();
    return host.getAttribute('color');
  }

  /**
   * Checks if the icon is in full-size mode.
   *
   * @returns Promise resolving to true if the icon is full-size, false otherwise.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness);
   * const isFullSize = await icon.isFullSize();
   * expect(isFullSize).toBe(true);
   * ```
   */
  async isFullSize(): Promise<boolean> {
    const host = await this.host();
    const fullSizeAttr = await host.getAttribute('full-size');
    return fullSizeAttr === 'true';
  }

  /**
   * Gets the icon custom size.
   *
   * @returns Promise resolving to the custom size value, or null if not set.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness);
   * const customSize = await icon.getCustomSize();
   * expect(customSize).toBe('64px');
   * ```
   */
  async getCustomSize(): Promise<string | null> {
    const host = await this.host();
    return host.getAttribute('custom-size');
  }

  /**
   * Checks if the icon is using a custom size.
   *
   * @returns Promise resolving to true if a custom size is set, false otherwise.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness);
   * const hasCustomSize = await icon.hasCustomSize();
   * expect(hasCustomSize).toBe(true);
   * ```
   */
  async hasCustomSize(): Promise<boolean> {
    const customSize = await this.getCustomSize();
    return customSize !== null;
  }

  /**
   * Gets the icon's accessible name, set through its `ariaLabel` input.
   *
   * @returns Promise resolving to the name, or null when the icon is decorative
   *   (hidden from assistive technology).
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness.with({ name: 'alert' }));
   * expect(await icon.getAriaLabel()).toBe('Warning');
   * ```
   */
  async getAriaLabel(): Promise<string | null> {
    const root = await this.root();
    return root.getAttribute('aria-label');
  }

  /**
   * Clicks the icon.
   *
   * @returns Promise that resolves when the click action is complete.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness.with({ name: 'close' }));
   * await icon.click();
   * ```
   */
  async click(): Promise<void> {
    const host = await this.host();
    return host.click();
  }

  /**
   * Gets the composed test-id attribute value (e.g. `icon-close`).
   *
   * @returns Promise resolving to the test-id string, or null when unset.
   *
   * @example
   * ```typescript
   * const icon = await loader.getHarness(TnIconHarness);
   * expect(await icon.getTestId()).toBe('icon-close');
   * ```
   */
  async getTestId(): Promise<string | null> {
    const root = await this.root();
    return (await root.getAttribute('data-testid')) ?? (await root.getAttribute('data-test'));
  }
}

/**
 * A set of criteria that can be used to filter a list of `TnIconHarness` instances.
 */
export interface IconHarnessFilters extends BaseHarnessFilters {
  /** Filters by icon name. */
  name?: string;
  /** Filters by icon library (material, mdi, custom, lucide). */
  library?: string;
  /** Filters by icon size (xs, sm, md, lg, xl). */
  size?: string;
  /** Filters by full-size mode. */
  fullSize?: boolean;
  /** Filters by custom size value. */
  customSize?: string;
  /** Filters by composed test-id value (e.g. `icon-close`). */
  testId?: string;
}
