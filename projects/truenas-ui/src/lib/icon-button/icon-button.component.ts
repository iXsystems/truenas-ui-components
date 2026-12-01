import { CommonModule } from '@angular/common';
import type { AfterViewInit } from '@angular/core';
import { Component, ElementRef, computed, inject, input, output, viewChild, ChangeDetectionStrategy, isDevMode } from '@angular/core';
import type { IconSize, IconLibraryType } from '../icon/icon.component';
import { TnIconComponent } from '../icon/icon.component';
import { TnTestIdDirective, type TnTestIdValue } from '../test-id';
import type { TooltipPosition } from '../tooltip/tooltip.directive';
import { TnTooltipDirective } from '../tooltip/tooltip.directive';
import { defineFocusDelegate } from '../utils/focus-delegate';

@Component({
  selector: 'tn-icon-button',
  standalone: true,
  imports: [CommonModule, TnIconComponent, TnTestIdDirective, TnTooltipDirective],
  templateUrl: './icon-button.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./icon-button.component.scss'],
})
export class TnIconButtonComponent implements AfterViewInit {
  private static warnedNames = new Set<string>();

  // Button-related inputs
  disabled = input<boolean>(false);
  /** Compact variant with reduced padding, for dense contexts like toolbars. */
  dense = input<boolean>(false);
  ariaLabel = input<string | undefined>(undefined);
  /** Reflects an expanded/collapsed state (e.g. toggling a panel) onto the inner button. */
  ariaExpanded = input<boolean | undefined>(undefined);
  /**
   * Semantic test-id base for the rendered `<button>`. The library prepends the
   * element type (`button`) and renders the result under whichever attribute
   * name is configured via `TN_TEST_ATTR` (default `data-testid`) — e.g.
   * `testId="first-page"` → `button-first-page`.
   */
  testId = input<TnTestIdValue>(undefined);

  // Icon-related inputs
  name = input<string>('');
  size = input<IconSize>('md');
  color = input<string | undefined>(undefined);
  tooltip = input<string | undefined>(undefined);
  /** Position of the styled tooltip relative to the button. */
  tooltipPosition = input<TooltipPosition>('above');
  /**
   * Whether a tooltip message holding a link may be pinned open by clicking the button (see
   * `tnTooltipSticky`). On by default, like the directive.
   *
   * It does not make plain tooltips pinnable — an icon button's tooltip is nearly always a label
   * for its action, and those keep hovering and never touch the click. Set it to false only to
   * force a message that does hold a link back to hover behaviour, accepting that the link is
   * then unreachable.
   */
  tooltipSticky = input<boolean>(true);
  library = input<IconLibraryType | undefined>(undefined);
  /** Extra class(es) applied to the inner icon, e.g. for animations or state colors. */
  iconClass = input<string>('');

  onClick = output<MouseEvent>();

  private hostRef = inject(ElementRef<HTMLElement>);
  private buttonRef = viewChild.required<ElementRef<HTMLButtonElement>>('button');

  classes = computed(() => {
    const result = ['tn-icon-button'];
    if (this.color()) {result.push('tn-icon-button--custom-color');}
    if (this.dense()) {result.push('tn-icon-button--dense');}
    return result;
  });

  /**
   * The button's accessible name: `ariaLabel`, else the tooltip a sighted user
   * reads, else the icon name (#411). The last is an icon ID rather than words,
   * so falling back to it warns once per name in dev mode.
   */
  effectiveAriaLabel = computed(() => {
    const label = this.ariaLabel() || this.tooltip();
    if (label) {
      return label;
    }
    const name = this.name();
    if (name) {
      this.warnUnnamed(name);
    }
    return name || 'Icon button';
  });

  private warnUnnamed(name: string): void {
    if (!isDevMode() || TnIconButtonComponent.warnedNames.has(name)) {
      return;
    }
    TnIconButtonComponent.warnedNames.add(name);
    console.warn(
      `[TrueNAS UI] tn-icon-button '${name}' has no ariaLabel or tooltip, so it is announced by its icon name. ` +
      'Set ariaLabel to name it.'
    );
  }

  /**
   * Focuses the inner native `<button>`. Exposed as a public method so callers
   * with a `TnIconButtonComponent` reference (e.g. `@ViewChild`) can focus it
   * without reaching into the DOM themselves.
   */
  focus(options?: FocusOptions): void {
    this.buttonRef().nativeElement.focus(options);
  }

  ngAfterViewInit(): void {
    // Make `host.focus()` delegate to the inner `<button>`. Triggers that take
    // an element ref and call `.focus()` on it (MatMenuTrigger restores focus
    // this way; CDK A11y FocusMonitor also uses raw `.focus()`) target the
    // host custom element, which isn't focusable on its own — so without this
    // override the focus call silently no-ops and users see the focus ring
    // disappear after a menu closes. Forwarding to the inner button keeps the
    // public DOM API behaving like a native button.
    //
    // Intentionally per-instance, not on the prototype: each host owns its own
    // inner button ref. We don't restore the original `focus` on destroy
    // because the host element is destroyed at the same time.
    //
    // `defineProperty` rather than `host.focus = ...`: plain assignment is only
    // an own-property write while `focus` is a data property on
    // `HTMLElement.prototype`. Tooling that redefines it as an accessor with a
    // setter - Storybook's interactions addon does exactly this - turns the
    // assignment into a *global* write, and every element on the page then
    // focuses this instance's inner button. See `defineFocusDelegate`.
    //
    // If this component is ever moved to `ViewEncapsulation.ShadowDom`, drop
    // this override and rely on the shadow root's `delegatesFocus: true`
    // option, which is the platform-native equivalent.
    defineFocusDelegate(this.hostRef.nativeElement as HTMLElement, this.buttonRef().nativeElement);
  }
}
