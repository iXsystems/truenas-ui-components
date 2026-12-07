import { Clipboard } from '@angular/cdk/clipboard';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { tnIconMarker } from '../icon/icon-marker';
import type { IconSize } from '../icon/icon.component';
import { TnIconButtonComponent } from '../icon-button/icon-button.component';
import type { TnTestIdValue } from '../test-id';

// The sprite generator only sees icon names in templates and in `tnIconMarker()` calls,
// and this component picks its icon at runtime, so both are marked here.
const COPY_ICON = tnIconMarker('content-copy', 'mdi');
const COPIED_ICON = tnIconMarker('check', 'mdi');

/** How long the check stays after a successful copy before the copy icon returns. */
export const TN_COPY_BUTTON_CONFIRM_MS = 2000;

/**
 * An icon button that copies `text` to the clipboard.
 *
 * Copies through the CDK `Clipboard`, which falls back to a hidden textarea and
 * `execCommand('copy')`, so it also works where the app is served over plain
 * HTTP and `navigator.clipboard` is unavailable. A successful copy shows a check
 * for `TN_COPY_BUTTON_CONFIRM_MS`. Each attempt emits `copied` with its result;
 * the component announces nothing itself, so the app can say "Copied" or report a
 * failure in its own translated words.
 *
 * The inner `tn-icon-button` pads the icon by 8px on each side, so the target is
 * at least 28 by 28 CSS pixels at the smallest size.
 */
@Component({
  selector: 'tn-copy-button',
  standalone: true,
  imports: [TnIconButtonComponent],
  templateUrl: './copy-button.component.html',
  styleUrl: './copy-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TnCopyButtonComponent {
  /** The text a click copies. */
  text = input.required<string>();
  /** The button's accessible name; say what it copies, e.g. "Copy expiration date". */
  ariaLabel = input.required<string>();
  /**
   * Semantic test-id base for the rendered `<button>`, as on `tn-icon-button`:
   * `testId="copy-expiration"` → `button-copy-expiration`.
   */
  testId = input<TnTestIdValue>(undefined);
  /** Icon size. Every size keeps the target at least 24 by 24 CSS pixels. */
  size = input<IconSize>('sm');

  /** The result of each copy attempt: `true` when the text reached the clipboard. */
  copied = output<boolean>();

  /** Whether the check is showing after a successful copy. */
  protected readonly confirming = signal(false);
  protected readonly icon = computed(() => (this.confirming() ? COPIED_ICON : COPY_ICON));

  private clipboard = inject(Clipboard);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected copy(): void {
    const succeeded = this.clipboard.copy(this.text());
    if (succeeded) {
      clearTimeout(this.timer);
      this.confirming.set(true);
      this.timer = setTimeout(() => this.confirming.set(false), TN_COPY_BUTTON_CONFIRM_MS);
    }
    this.copied.emit(succeeded);
  }
}
