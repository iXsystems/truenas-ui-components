import { FocusMonitor } from '@angular/cdk/a11y';
import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { TN_TEST_ATTR } from '../test-id';
import { TnCardFooterActionsDirective, TnCardHeaderActionsDirective } from './card-action.directive';
import { TnCardComponent } from './card.component';
import type {
  TnCardAction,
  TnCardControl,
  TnCardFooterLink,
  TnCardHeaderStatus,
} from './card.interfaces';
import type { TnMenuItem } from '../menu/menu.component';
import { TnTooltipDirective } from '../tooltip/tooltip.directive';

@Component({
  standalone: true,
  imports: [TnCardComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<tn-card [headerStatus]="status()" [headerControl]="control()" [headerMenu]="menu()" [headerMenuTriggerTestId]="menuTriggerTestId()" [headerMenuTriggerAriaLabel]="menuAriaLabel()" [headerMenuTriggerTooltip]="menuTooltip()" [tooltipSticky]="tooltipSticky()" [primaryAction]="primary()" [secondaryAction]="secondary()" [footerLink]="footerLink()">Content</tn-card>`,
})
class HostComponent {
  status = signal<TnCardHeaderStatus | undefined>(undefined);
  control = signal<TnCardControl | undefined>(undefined);
  menu = signal<TnMenuItem[] | undefined>(undefined);
  menuTriggerTestId = signal<string | undefined>(undefined);
  menuAriaLabel = signal<string | undefined>(undefined);
  menuTooltip = signal<string | undefined>(undefined);
  tooltipSticky = signal(true);
  primary = signal<TnCardAction | undefined>(undefined);
  secondary = signal<TnCardAction | undefined>(undefined);
  footerLink = signal<TnCardFooterLink | undefined>(undefined);
}

function createHost(providers: unknown[] = []) {
  TestBed.configureTestingModule({
    imports: [HostComponent],
    providers: providers as Parameters<typeof TestBed.configureTestingModule>[0]['providers'],
  });
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  return fixture;
}

/**
 * Hovers `element`, reads the text of the tooltip that pops up, then hovers away again.
 *
 * The events bubble because a real pointer enters and leaves the element's ancestors with it, and
 * `tn-icon-button` hosts its tooltip on a wrapper around its button.
 */
async function showTooltip(
  fixture: ComponentFixture<HostComponent>,
  element: HTMLElement,
): Promise<string | undefined> {
  element.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve));
  fixture.detectChanges();

  const text = document.querySelector('.tn-tooltip')?.textContent ?? undefined;

  element.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve));
  fixture.detectChanges();
  return text;
}

describe('TnCardComponent testId support', () => {
  it('applies testId from primaryAction to the rendered button', () => {
    const fixture = createHost();
    // The card forwards the action's testId into <tn-button>, which now owns
    // the `button-` element-type prefix — so the config carries the *semantic*
    // id ('smb-share-add') and the rendered DOM gets 'button-smb-share-add'.
    fixture.componentInstance.primary.set({
      label: 'Add',
      handler: () => {},
      testId: 'smb-share-add',
    });
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button');
    const addButton = Array.from(buttons).find(
      (b) => (b as HTMLElement).textContent?.trim() === 'Add',
    ) as HTMLElement | undefined;

    expect(addButton).toBeTruthy();
    expect(addButton?.getAttribute('data-testid')).toBe('button-smb-share-add');
  });

  it('applies testId from secondaryAction to the rendered button', () => {
    const fixture = createHost();
    fixture.componentInstance.secondary.set({
      label: 'Open',
      handler: () => {},
      testId: 'webshare-open', // semantic; <tn-button> adds the `button-` prefix
    });
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button');
    const openButton = Array.from(buttons).find(
      (b) => (b as HTMLElement).textContent?.trim() === 'Open',
    ) as HTMLElement | undefined;

    expect(openButton?.getAttribute('data-testid')).toBe('button-webshare-open');
  });

  it('applies testId from headerStatus to the status pill', () => {
    const fixture = createHost();
    fixture.componentInstance.status.set({
      label: 'Running',
      type: 'success',
      testId: 'button-service-status-cifs',
    });
    fixture.detectChanges();

    const pill = fixture.nativeElement.querySelector('.tn-card__status') as HTMLElement;
    expect(pill).toBeTruthy();
    expect(pill.getAttribute('data-testid')).toBe('button-service-status-cifs');
  });

  it('applies headerMenuTriggerTestId to the kebab trigger button', () => {
    const fixture = createHost();
    fixture.componentInstance.menu.set([
      { id: 'a', label: 'Action A' },
    ]);
    // kebab trigger renders via <tn-icon-button>, which owns the `button-`
    // prefix — config passes the semantic id, DOM gets 'button-4-actions-menu'.
    fixture.componentInstance.menuTriggerTestId.set('4-actions-menu');
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('.tn-card__menu button') as HTMLElement;
    expect(trigger).toBeTruthy();
    expect(trigger.getAttribute('data-testid')).toBe('button-4-actions-menu');
  });

  it('names the kebab trigger "Card menu" by default', () => {
    const fixture = createHost();
    fixture.componentInstance.menu.set([{ id: 'a', label: 'Action A' }]);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('.tn-card__menu button') as HTMLElement;
    expect(trigger.getAttribute('aria-label')).toBe('Card menu');
  });

  it('leaves the kebab trigger without a tooltip until one is asked for', async () => {
    const fixture = createHost();
    fixture.componentInstance.menu.set([{ id: 'a', label: 'Action A' }]);
    fixture.detectChanges();

    // The built-in name is deliberately not a tooltip fallback: existing consumers would all
    // gain a hover hint that only repeats the button's accessible name.
    const trigger = fixture.nativeElement.querySelector('.tn-card__menu button') as HTMLElement;
    expect(trigger.getAttribute('aria-describedby')).toBeNull();
    expect(await showTooltip(fixture, trigger)).toBeUndefined();
  });

  it('lets a consumer supply a translated accessible name for the kebab trigger', () => {
    const fixture = createHost();
    fixture.componentInstance.menu.set([{ id: 'a', label: 'Action A' }]);
    // A consumer with an i18n layer passes an already-translated string; the library cannot
    // translate its own default.
    fixture.componentInstance.menuAriaLabel.set('Weitere Aktionen');
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('.tn-card__menu button') as HTMLElement;
    expect(trigger.getAttribute('aria-label')).toBe('Weitere Aktionen');
  });

  it('falls back to headerMenuTriggerAriaLabel for the trigger tooltip, and prefers an explicit one', async () => {
    const fixture = createHost();
    fixture.componentInstance.menu.set([{ id: 'a', label: 'Action A' }]);
    fixture.componentInstance.menuAriaLabel.set('More Actions');
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('.tn-card__menu button') as HTMLElement;
    expect(await showTooltip(fixture, trigger)).toBe('More Actions');
    // No description while the tooltip only repeats the trigger's accessible name —
    // AriaDescriber skips it so a screen reader does not read the same string twice.
    expect(trigger.getAttribute('aria-describedby')).toBeNull();

    fixture.componentInstance.menuTooltip.set('Show more');
    fixture.detectChanges();
    expect(await showTooltip(fixture, trigger)).toBe('Show more');
    // A tooltip that says something the name does not is announced as the description.
    const describedBy = trigger.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!.split(/\s+/)[0])?.textContent).toBe('Show more');
  });

  it('honors TN_TEST_ATTR override for every slot', () => {
    const fixture = createHost([{ provide: TN_TEST_ATTR, useValue: 'data-test' }]);

    fixture.componentInstance.primary.set({ label: 'P', handler: () => {}, testId: 'p-id' });
    fixture.componentInstance.secondary.set({ label: 'S', handler: () => {}, testId: 's-id' });
    fixture.componentInstance.status.set({ label: 'OK', testId: 'st-id' });
    fixture.componentInstance.menu.set([{ id: 'a', label: 'A' }]);
    fixture.componentInstance.menuTriggerTestId.set('k-id');
    fixture.detectChanges();

    const allButtons = fixture.nativeElement.querySelectorAll('button');
    const primaryBtn = Array.from(allButtons).find(
      (b) => (b as HTMLElement).textContent?.trim() === 'P',
    ) as HTMLElement;
    const secondaryBtn = Array.from(allButtons).find(
      (b) => (b as HTMLElement).textContent?.trim() === 'S',
    ) as HTMLElement;
    const kebabBtn = fixture.nativeElement.querySelector('.tn-card__menu button') as HTMLElement;
    const pill = fixture.nativeElement.querySelector('.tn-card__status') as HTMLElement;

    // primary/secondary (<tn-button>) and the kebab trigger (<tn-icon-button>)
    // own the `button-` prefix; the status pill is a raw [tnTestId] (not typed
    // yet), so it stays verbatim.
    expect(primaryBtn.getAttribute('data-test')).toBe('button-p-id');
    expect(primaryBtn.getAttribute('data-testid')).toBeNull();

    expect(secondaryBtn.getAttribute('data-test')).toBe('button-s-id');
    expect(kebabBtn.getAttribute('data-test')).toBe('button-k-id');
    expect(pill.getAttribute('data-test')).toBe('st-id');
  });

  it('applies testId from footerLink to the rendered link button', () => {
    const fixture = createHost();
    fixture.componentInstance.footerLink.set({
      label: 'View details',
      handler: () => {},
      testId: 'view-details', // semantic; <button> footer link adds the `link-` prefix
    });
    fixture.detectChanges();

    const link = fixture.nativeElement.querySelector('.tn-card__footer-link') as HTMLElement;
    expect(link).toBeTruthy();
    expect(link.getAttribute('data-testid')).toBe('link-view-details');
  });

  it('renders the footer-left box only for a footerLink, so wrapped footer buttons have no blank row above them', () => {
    const fixture = createHost();
    fixture.componentInstance.primary.set({ label: 'Save', handler: () => {} });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.tn-card__footer-right')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.tn-card__footer-left')).toBeNull();

    fixture.componentInstance.footerLink.set({ label: 'View details', handler: () => {} });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.tn-card__footer-left .tn-card__footer-link')).toBeTruthy();
  });

  it('does not render data-testid when testId is omitted on actions / status / trigger', () => {
    const fixture = createHost();
    fixture.componentInstance.primary.set({ label: 'X', handler: () => {} });
    fixture.componentInstance.status.set({ label: 'Y' });
    fixture.componentInstance.menu.set([{ id: 'a', label: 'A' }]);
    // no menuTriggerTestId set
    fixture.detectChanges();

    const primaryBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ).find((b) => (b as HTMLElement).textContent?.trim() === 'X') as HTMLElement;
    const pill = fixture.nativeElement.querySelector('.tn-card__status') as HTMLElement;
    const kebabBtn = fixture.nativeElement.querySelector('.tn-card__menu button') as HTMLElement;

    expect(primaryBtn.hasAttribute('data-testid')).toBe(false);
    expect(pill.hasAttribute('data-testid')).toBe(false);
    expect(kebabBtn.hasAttribute('data-testid')).toBe(false);
  });
});

@Component({
  standalone: true,
  imports: [TnCardComponent, TnCardHeaderActionsDirective, TnCardFooterActionsDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<tn-card [primaryAction]="primary()">`
    + `@if (showHeaderAction()) {<ng-template tnCardHeaderActions><button type="button" class="projected-header-action">Toggle</button></ng-template>}`
    + `@if (showFooterAction()) {<ng-template tnCardFooterActions><button type="button" class="projected-footer-action">Add</button></ng-template>}`
    + `Content</tn-card>`,
})
class ProjectedActionsHostComponent {
  showHeaderAction = signal(false);
  showFooterAction = signal(false);
  primary = signal<TnCardAction | undefined>(undefined);
}

describe('TnCardComponent action tooltips', () => {
  it('keeps the tooltip directive wired on the button host when the action is disabled', () => {
    const fixture = createHost();
    fixture.componentInstance.secondary.set({
      label: 'Open WebShare',
      handler: () => {},
      disabled: true,
      tooltip: 'WebShare service is not running',
    });
    fixture.detectChanges();

    // This only verifies the wiring (directive on the host, message set, button disabled).
    // Whether hover actually reaches the host while the inner button is disabled depends
    // on browser hit-testing of its pointer-events: none rule, which jsdom cannot
    // exercise — the WithDisabledActionTooltip story documents that behaviour.
    const tnButton = fixture.debugElement.query(By.css('.tn-card__footer-right tn-button'));
    const tooltip = tnButton.injector.get(TnTooltipDirective);
    expect(tooltip.message()).toBe('WebShare service is not running');

    const innerButton = tnButton.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(innerButton.disabled).toBe(true);
  });

  // The card owns the only host these messages get, so the flag has to reach the directive from
  // here; a message with a link is the only kind it can be observed through.
  describe('tooltipSticky', () => {
    const LINK_MESSAGE = 'Read the <a href="#docs">docs</a>';

    it('forwards the card-level flag to the action tooltips', () => {
      const fixture = createHost();
      fixture.componentInstance.secondary.set({
        label: 'Open WebShare',
        handler: () => {},
        tooltip: LINK_MESSAGE,
      });
      fixture.detectChanges();

      const tnButton = fixture.debugElement.query(By.css('.tn-card__footer-right tn-button'));
      const tooltip = tnButton.injector.get(TnTooltipDirective);
      expect(tooltip.stickyEnabled()).toBe(true);

      fixture.componentInstance.tooltipSticky.set(false);
      fixture.detectChanges();
      expect(tooltip.stickyEnabled()).toBe(false);
    });

    // The one tooltip the card renders that the flag deliberately does not reach: the trigger's
    // click already opens the menu, so its tooltip stays on hover however the card is configured.
    it('never lets the flag reach the kebab-menu trigger', () => {
      const fixture = createHost();
      fixture.componentInstance.menu.set([{ label: 'Edit' }]);
      fixture.componentInstance.menuTooltip.set(LINK_MESSAGE);
      fixture.detectChanges();

      // The directive sits on the icon button's inner `<button>`, not on `<tn-icon-button>`.
      const trigger = fixture.debugElement.query(By.css('.tn-card__menu tn-icon-button'));
      const tooltip = trigger.query(By.directive(TnTooltipDirective)).injector.get(TnTooltipDirective);
      expect(tooltip.message()).toBe(LINK_MESSAGE);
      expect(tooltip.stickyEnabled()).toBe(false);

      fixture.componentInstance.tooltipSticky.set(true);
      fixture.detectChanges();
      expect(tooltip.stickyEnabled()).toBe(false);
    });
  });

  it('applies the tooltip to the primaryAction button as well', () => {
    const fixture = createHost();
    fixture.componentInstance.primary.set({
      label: 'Add',
      handler: () => {},
      tooltip: 'Create a new share',
    });
    fixture.detectChanges();

    const tnButton = fixture.debugElement.query(By.css('.tn-card__footer-right tn-button'));
    const tooltip = tnButton.injector.get(TnTooltipDirective);
    expect(tooltip.message()).toBe('Create a new share');
  });

  it('leaves the tooltip message empty (directive inert) when the action has no tooltip', () => {
    const fixture = createHost();
    fixture.componentInstance.secondary.set({
      label: 'Open',
      handler: () => {},
    });
    fixture.detectChanges();

    const tnButton = fixture.debugElement.query(By.css('.tn-card__footer-right tn-button'));
    const tooltip = tnButton.injector.get(TnTooltipDirective);
    // An empty message makes the directive a no-op: no overlay, no aria-describedby.
    expect(tooltip.message()).toBe('');

    const innerButton = tnButton.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(innerButton.getAttribute('aria-describedby')).toBeNull();
  });

  it('describes the inner button with the tooltip text so screen readers announce it', () => {
    const fixture = createHost();
    fixture.componentInstance.secondary.set({
      label: 'Open',
      handler: () => {},
      tooltip: 'WebShare service is not running',
    });
    fixture.detectChanges();

    // The directive host is the <tn-button> wrapper, which assistive tech never focuses —
    // the description must land on the real <button> to be announced. AriaDescriber keeps
    // the text in a persistent hidden element, so the reference resolves at focus time,
    // not only while the overlay tooltip is open.
    const innerButton = fixture.nativeElement.querySelector(
      '.tn-card__footer-right tn-button button',
    ) as HTMLButtonElement;
    const describedBy = innerButton.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();

    const description = document.getElementById(describedBy!.split(/\s+/)[0]);
    expect(description?.textContent).toContain('WebShare service is not running');
  });

  it('strips markup from the aria description while the visual tooltip keeps it', () => {
    const fixture = createHost();
    fixture.componentInstance.secondary.set({
      label: 'Open',
      handler: () => {},
      tooltip: 'Service <b>stopped</b> &amp; unreachable',
    });
    fixture.detectChanges();

    // The overlay tooltip renders the message as HTML; the persistent description is
    // plain text so screen readers never announce literal tags or entities.
    const innerButton = fixture.nativeElement.querySelector(
      '.tn-card__footer-right tn-button button',
    ) as HTMLButtonElement;
    const describedBy = innerButton.getAttribute('aria-describedby');
    const description = document.getElementById(describedBy!.split(/\s+/)[0]);
    expect(description?.textContent).toBe('Service stopped & unreachable');
  });

  it('preserves aria-describedby tokens the inner control already carries', () => {
    const fixture = createHost();
    fixture.componentInstance.secondary.set({
      label: 'Open',
      handler: () => {},
      tooltip: 'WebShare service is not running',
    });
    fixture.detectChanges();

    const innerButton = fixture.nativeElement.querySelector(
      '.tn-card__footer-right tn-button button',
    ) as HTMLButtonElement;
    const tooltipToken = innerButton.getAttribute('aria-describedby');
    expect(tooltipToken).toBeTruthy();

    // Simulate a description owned by someone else (a form hint / error id).
    innerButton.setAttribute('aria-describedby', `field-hint ${tooltipToken}`);

    // Dropping the tooltip must remove only its own token, not the pre-existing one.
    fixture.componentInstance.secondary.set({
      label: 'Open',
      handler: () => {},
    });
    fixture.detectChanges();

    expect(innerButton.getAttribute('aria-describedby')).toBe('field-hint');
  });

  it('shows the tooltip when the inner button receives keyboard focus (FocusMonitor watches descendants)', () => {
    jest.useFakeTimers();
    try {
      const fixture = createHost();
      fixture.componentInstance.secondary.set({
        label: 'Open',
        handler: () => {},
        tooltip: 'WebShare service is not running',
      });
      fixture.detectChanges();

      const innerButton = fixture.nativeElement.querySelector(
        '.tn-card__footer-right tn-button button',
      ) as HTMLButtonElement;
      // Assert on the overlay tooltip element specifically — AriaDescriber keeps the
      // message in a hidden description container at all times, so a body-text check
      // would pass whether or not the focus actually showed the tooltip.
      //
      // `.tn-tooltip` is what distinguishes the two, not `[role="tooltip"]`: the
      // overlay dropped that role in #203 precisely so it stops duplicating the
      // describer's node in the accessibility tree. The describer's container carries
      // CDK's own classes and never this one, so the selector is still exclusive.
      expect(document.querySelector('.tn-tooltip')).toBeNull();

      // The directive host is the <tn-button> wrapper; FocusMonitor monitors descendants,
      // so focusing the inner control still opens the tooltip — but only for keyboard focus.
      TestBed.inject(FocusMonitor).focusVia(innerButton, 'keyboard');
      jest.runAllTimers();
      fixture.detectChanges();

      const tooltip = document.querySelector('.tn-tooltip');
      // Asserted non-null first: `tooltip?.textContent` on a missing overlay is
      // `undefined`, which fails `toContain` as a matcher error rather than as
      // "the tooltip did not show" — the failure this test exists to report.
      expect(tooltip).not.toBeNull();
      expect(tooltip!.textContent).toContain('WebShare service is not running');
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('TnCardComponent disabled action click guard', () => {
  it('does not run a disabled action handler when the click lands on the button host', () => {
    const handler = jest.fn();
    const fixture = createHost();
    fixture.componentInstance.secondary.set({
      label: 'Open',
      handler,
      disabled: true,
    });
    fixture.detectChanges();

    // The disabled inner <button> has pointer-events: none, so a real click over it
    // hit-tests through to the <tn-button> host — simulate that retargeted click.
    // tn-button itself halts host clicks while disabled, so the card's plain
    // (click)="action.handler()" binding never fires.
    const tnButton = fixture.nativeElement.querySelector('.tn-card__footer-right tn-button') as HTMLElement;
    tnButton.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(handler).not.toHaveBeenCalled();
  });

  it('still runs the handler for an enabled action', () => {
    const handler = jest.fn();
    const fixture = createHost();
    fixture.componentInstance.primary.set({
      label: 'Add',
      handler,
    });
    fixture.detectChanges();

    const innerButton = fixture.nativeElement.querySelector(
      '.tn-card__footer-right tn-button button',
    ) as HTMLButtonElement;
    innerButton.click();

    expect(handler).toHaveBeenCalledTimes(1);
  });
});

describe('TnCardComponent projected action templates', () => {
  function createProjectedHost() {
    TestBed.configureTestingModule({ imports: [ProjectedActionsHostComponent] });
    const fixture = TestBed.createComponent(ProjectedActionsHostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('renders projected footer actions inside the footer, and shows the footer when only a projected action is present', () => {
    const fixture = createProjectedHost();
    expect(fixture.nativeElement.querySelector('.tn-card__footer')).toBeNull();

    fixture.componentInstance.showFooterAction.set(true);
    fixture.detectChanges();

    const footer = fixture.nativeElement.querySelector('.tn-card__footer') as HTMLElement;
    expect(footer).toBeTruthy();
    expect(footer.querySelector('.projected-footer-action')).toBeTruthy();
  });

  it('renders projected header actions inside the header-right, and shows the header when only a projected action is present', () => {
    const fixture = createProjectedHost();
    expect(fixture.nativeElement.querySelector('.tn-card__header')).toBeNull();

    fixture.componentInstance.showHeaderAction.set(true);
    fixture.detectChanges();

    const headerRight = fixture.nativeElement.querySelector('.tn-card__header-right') as HTMLElement;
    expect(headerRight).toBeTruthy();
    expect(headerRight.querySelector('.projected-header-action')).toBeTruthy();
  });

  it('renders the projected footer action as a direct child of the footer flex row, alongside a declarative primaryAction', () => {
    const fixture = createProjectedHost();
    fixture.componentInstance.primary.set({ label: 'Primary', handler: () => {} });
    fixture.componentInstance.showFooterAction.set(true);
    fixture.detectChanges();

    const footerRight = fixture.nativeElement.querySelector('.tn-card__footer-right') as HTMLElement;
    const projected = footerRight.querySelector('.projected-footer-action') as HTMLElement;
    // No wrapper element: the projected button sits directly in the flex row so it
    // aligns identically to the declarative <tn-button>.
    expect(projected).toBeTruthy();
    expect(projected.parentElement).toBe(footerRight);
    // Declarative action renders too — projected actions are additive, not a replacement.
    const primaryBtn = Array.from(footerRight.querySelectorAll('button')).find(
      (b) => (b as HTMLElement).textContent?.trim() === 'Primary',
    );
    expect(primaryBtn).toBeTruthy();
  });
});

@Component({
  standalone: true,
  imports: [TnCardComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<tn-card [title]="title()" [titleRouterLink]="routerLink()" [titleTooltip]="tooltip()" [titleTooltipAriaLabel]="tooltipAriaLabel()" [tooltipSticky]="sticky()">Content</tn-card>`,
})
class TitleHostComponent {
  title = signal<string | undefined>('Recent Orders');
  routerLink = signal<string | unknown[] | undefined>(undefined);
  tooltip = signal<string | undefined>(undefined);
  tooltipAriaLabel = signal<string | undefined>(undefined);
  sticky = signal(true);
}

describe('TnCardComponent title router link & tooltip', () => {
  function createTitleHost() {
    TestBed.configureTestingModule({
      imports: [TitleHostComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(TitleHostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('renders the title as a routerLink anchor with a trailing link icon when titleRouterLink is set', () => {
    const fixture = createTitleHost();
    fixture.componentInstance.routerLink.set(['/orders', 'recent']);
    fixture.detectChanges();

    const anchor = fixture.nativeElement.querySelector('.tn-card__title a') as HTMLAnchorElement | null;
    expect(anchor).toBeTruthy();
    // RouterLink resolves the commands array to a client-side href.
    expect(anchor?.getAttribute('href')).toBe('/orders/recent');
    expect(anchor?.textContent).toContain('Recent Orders');
    // The link carries a trailing icon so it reads visually as a link...
    const linkIcon = anchor?.querySelector('.tn-card__title-link-icon');
    expect(linkIcon).toBeTruthy();
    // ...but the icon is decorative: hidden from the a11y tree so it does not
    // pollute the link's accessible name (which stays just "Recent Orders").
    expect(linkIcon?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders a plain h3 with no link or link icon when titleRouterLink is absent', () => {
    const fixture = createTitleHost();

    const title = fixture.nativeElement.querySelector('.tn-card__title') as HTMLElement;
    expect(title.tagName.toLowerCase()).toBe('h3');
    expect(title.querySelector('a')).toBeNull();
    expect(title.querySelector('.tn-card__title-link-icon')).toBeNull();
  });

  it('renders titleTooltip as a separate help-icon button (not on the title text) only when set', () => {
    const fixture = createTitleHost();

    // No tooltip: no help affordance is rendered.
    expect(fixture.nativeElement.querySelector('.tn-card__title-tooltip')).toBeNull();

    fixture.componentInstance.tooltip.set('Open the full orders page');
    fixture.detectChanges();

    const tooltipButton = fixture.nativeElement.querySelector('.tn-card__title-tooltip') as HTMLElement | null;
    expect(tooltipButton).toBeTruthy();
    // The button's accessible name is generic; the tooltip text is exposed as the
    // description (aria-describedby) so a screen reader doesn't read it twice.
    expect(tooltipButton?.getAttribute('aria-label')).toBe('More information');
  });

  it('forwards tooltipSticky to the title help button', () => {
    const fixture = createTitleHost();
    // Only a message that holds something reachable is pinnable at all, so that is what the flag
    // is observable through.
    fixture.componentInstance.tooltip.set('Read the <a href="#docs">docs</a>');
    fixture.detectChanges();

    const help = fixture.debugElement.query(By.css('.tn-card__title-tooltip'));
    const tooltip = help.injector.get(TnTooltipDirective);
    expect(tooltip.stickyEnabled()).toBe(true);

    fixture.componentInstance.sticky.set(false);
    fixture.detectChanges();
    expect(tooltip.stickyEnabled()).toBe(false);
  });

  it('lets a consumer supply a translated accessible name for the title help button', () => {
    const fixture = createTitleHost();
    fixture.componentInstance.tooltip.set('Open the full orders page');
    // Same untranslatable-default problem as the kebab trigger: the library ships English, so
    // an app with an i18n layer has to be able to pass its own string.
    fixture.componentInstance.tooltipAriaLabel.set('Weitere Informationen');
    fixture.detectChanges();

    const tooltipButton = fixture.nativeElement.querySelector('.tn-card__title-tooltip') as HTMLElement | null;
    expect(tooltipButton?.getAttribute('aria-label')).toBe('Weitere Informationen');
  });
});

@Component({
  standalone: true,
  imports: [TnCardComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<tn-card [fillHeight]="fillHeight()">Content</tn-card>`,
})
class HeightHostComponent {
  fillHeight = signal(true);
}

describe('TnCardComponent fillHeight', () => {
  function createHeightHost() {
    TestBed.configureTestingModule({ imports: [HeightHostComponent] });
    const fixture = TestBed.createComponent(HeightHostComponent);
    fixture.detectChanges();
    return fixture;
  }

  // `.tn-card` sets `height: 100%`, which resolves against the host — so the opt-out lives on
  // the host and releases both from there (`:host(.tn-card-host--content-height) .tn-card`).
  it('fills its container by default, leaving the host unmarked', () => {
    const fixture = createHeightHost();

    const host = fixture.nativeElement.querySelector('tn-card') as HTMLElement;
    expect(host.classList.contains('tn-card-host--content-height')).toBe(false);
  });

  it('marks the host for content height when fillHeight is false', () => {
    const fixture = createHeightHost();
    fixture.componentInstance.fillHeight.set(false);
    fixture.detectChanges();

    const host = fixture.nativeElement.querySelector('tn-card') as HTMLElement;
    expect(host.classList.contains('tn-card-host--content-height')).toBe(true);
  });
});
