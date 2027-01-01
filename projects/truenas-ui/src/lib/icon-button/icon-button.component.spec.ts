import type { ComponentFixture} from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TnIconButtonComponent } from './icon-button.component';
import { accessibleName } from '../a11y/accessible-name-testing';
import { TnTooltipDirective } from '../tooltip/tooltip.directive';

describe('TnIconButtonComponent', () => {
  let component: TnIconButtonComponent;
  let fixture: ComponentFixture<TnIconButtonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TnIconButtonComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TnIconButtonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('testId (library owns the element-type prefix)', () => {
    it('prepends "button-" to the semantic base on the inner button', () => {
      fixture.componentRef.setInput('testId', 'first-page');
      fixture.detectChanges();
      const button = fixture.nativeElement.querySelector('button') as HTMLElement;
      expect(button.getAttribute('data-testid')).toBe('button-first-page');
    });

    it('emits NO test-id attribute when testId is unset', () => {
      const button = fixture.nativeElement.querySelector('button') as HTMLElement;
      expect(button.hasAttribute('data-testid')).toBe(false);
    });
  });

  describe('focus delegation', () => {
    it('forwards host.focus() to the inner native <button>', () => {
      // External triggers (MatMenuTrigger, CDK FocusMonitor, etc.) call .focus()
      // on the component's host element. The host custom element isn't
      // focusable on its own, so without delegation the call would silently
      // no-op — observable as "focus disappears" after a menu closes.
      const host = fixture.nativeElement as HTMLElement;
      const inner = host.querySelector('button') as HTMLButtonElement;

      host.focus();

      expect(document.activeElement).toBe(inner);
    });

    it('component.focus() focuses the inner native <button>', () => {
      const host = fixture.nativeElement as HTMLElement;
      const inner = host.querySelector('button') as HTMLButtonElement;

      component.focus();

      expect(document.activeElement).toBe(inner);
    });
  });

  it('should emit onClick event when clicked', () => {
    const clickSpy = jest.fn();
    component.onClick.subscribe(clickSpy);

    const button = fixture.nativeElement.querySelector('button');
    button.click();

    expect(clickSpy).toHaveBeenCalled();
  });

  it('should not emit onClick when disabled', () => {
    const clickSpy = jest.fn();
    component.onClick.subscribe(clickSpy);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button');
    button.click();

    expect(clickSpy).not.toHaveBeenCalled();
  });

  it('should render icon with correct properties', () => {
    fixture.componentRef.setInput('name', 'home');
    fixture.componentRef.setInput('ariaLabel', 'Home');
    fixture.componentRef.setInput('size', 'lg');
    fixture.componentRef.setInput('library', 'mdi');
    fixture.detectChanges();

    const icon = fixture.nativeElement.querySelector('tn-icon');
    expect(icon).toBeTruthy();

    // Check component properties directly instead of DOM attributes
    expect(component.name()).toBe('home');
    expect(component.size()).toBe('lg');
    expect(component.library()).toBe('mdi');
  });

  it('should use aria-label when provided', () => {
    fixture.componentRef.setInput('ariaLabel', 'Custom label');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Custom label');
  });

  // #411: the name is `ariaLabel || tooltip || name`, and the inner icon is
  // decorative so it adds nothing to it.
  describe('accessible name', () => {
    const button = () => fixture.nativeElement.querySelector('button') as HTMLElement;
    let warn: jest.SpyInstance;

    beforeEach(() => {
      warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    });
    afterEach(() => warn.mockRestore());

    it('is the ariaLabel when provided, over a tooltip', () => {
      fixture.componentRef.setInput('name', 'power');
      fixture.componentRef.setInput('tooltip', 'Power');
      fixture.componentRef.setInput('ariaLabel', 'Shut down');
      fixture.detectChanges();

      expect(accessibleName(button())).toBe('Shut down');
      expect(warn).not.toHaveBeenCalled();
    });

    it('is the tooltip when there is no ariaLabel', () => {
      fixture.componentRef.setInput('name', 'power');
      fixture.componentRef.setInput('tooltip', 'Power');
      fixture.detectChanges();

      expect(accessibleName(button())).toBe('Power');
      expect(warn).not.toHaveBeenCalled();
    });

    it('falls back to the icon name, warning once per name', () => {
      fixture.componentRef.setInput('name', 'spec-411-unnamed');
      fixture.detectChanges();

      expect(accessibleName(button())).toBe('spec-411-unnamed');
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain("'spec-411-unnamed'");

      const second = TestBed.createComponent(TnIconButtonComponent);
      second.componentRef.setInput('name', 'spec-411-unnamed');
      second.detectChanges();

      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('gives the inner icon no name of its own', () => {
      fixture.componentRef.setInput('name', 'power');
      fixture.componentRef.setInput('tooltip', 'Power');
      fixture.detectChanges();

      const icon = button().querySelector('.tn-icon') as HTMLElement;
      expect(icon.hasAttribute('aria-label')).toBe(false);
      expect(icon.getAttribute('aria-hidden')).toBe('true');
    });
  });

  it('wires the tooltip into the styled tnTooltip directive', () => {
    fixture.componentRef.setInput('tooltip', 'Click me');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button');
    // The styled tooltip is an overlay, not a native title attribute.
    expect(button.getAttribute('title')).toBeNull();

    const tooltip = fixture.debugElement.query(By.directive(TnTooltipDirective))
      .injector.get(TnTooltipDirective);
    expect(tooltip.message()).toBe('Click me');
  });

  // The flag is only worth re-exporting if it reaches the directive, and only observable through
  // a message that could be pinned in the first place - a plain label never is.
  describe('tooltipSticky', () => {
    const LINK_MESSAGE = 'Read the <a href="#docs">docs</a>';
    const button = () => fixture.nativeElement.querySelector('button') as HTMLElement;
    const panel = () => document.querySelector('.tn-tooltip');
    const closeButton = () => document.querySelector('.tn-tooltip__close');
    const hover = () => fixture.nativeElement.querySelector('.tn-icon-button-wrapper')
      .dispatchEvent(new MouseEvent('mouseenter'));

    function settle(): void {
      jest.advanceTimersByTime(1);
      fixture.detectChanges();
    }

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => {
      fixture.destroy();
      jest.useRealTimers();
    });

    it('pins on click by default, so the link can be reached', () => {
      fixture.componentRef.setInput('tooltip', LINK_MESSAGE);
      fixture.detectChanges();

      button().dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      settle();

      expect(panel()).not.toBeNull();
      expect(closeButton()).not.toBeNull();
    });

    it('forwards false, putting the same message back on hover', () => {
      fixture.componentRef.setInput('tooltip', LINK_MESSAGE);
      fixture.componentRef.setInput('tooltipSticky', false);
      fixture.detectChanges();

      button().dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      settle();
      expect(closeButton()).toBeNull();

      hover();
      settle();

      expect(panel()).not.toBeNull();
      expect(closeButton()).toBeNull();
    });
  });

  // A disabled button gets no pointer events, so a tooltip hosted on it never opens.
  it('hosts the tooltip outside the disabled button and still describes the button with it', () => {
    fixture.componentRef.setInput('ariaLabel', 'Delete');
    fixture.componentRef.setInput('tooltip', 'You do not have permission to delete this.');
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    const tooltipHost = fixture.debugElement.query(By.directive(TnTooltipDirective)).nativeElement as HTMLElement;

    expect(button.disabled).toBe(true);
    expect(tooltipHost).not.toBe(button);
    expect(tooltipHost.contains(button)).toBe(true);

    const description = document.getElementById(button.getAttribute('aria-describedby')!);
    expect(description?.textContent).toBe('You do not have permission to delete this.');
  });

  it('watches its subtree only while it has a tooltip', () => {
    const observe = jest.spyOn(MutationObserver.prototype, 'observe');
    const wrapper = fixture.nativeElement.querySelector('.tn-icon-button-wrapper');

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    expect(observe).not.toHaveBeenCalledWith(wrapper, expect.anything());

    fixture.componentRef.setInput('tooltip', 'Click me');
    fixture.detectChanges();
    expect(observe).toHaveBeenCalledWith(wrapper, expect.anything());

    observe.mockRestore();
  });

  it('only sets aria-describedby when a tooltip is present', () => {
    const button = fixture.nativeElement.querySelector('button');
    // No tooltip → no dangling reference to an unrendered tooltip element.
    expect(button.getAttribute('aria-describedby')).toBeNull();

    fixture.componentRef.setInput('ariaLabel', 'Settings');
    fixture.componentRef.setInput('tooltip', 'Click me');
    fixture.detectChanges();

    expect(button.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('does not repeat a tooltip that names the button as its description', () => {
    // CDK's AriaDescriber skips a description equal to the element's aria-label.
    fixture.componentRef.setInput('tooltip', 'Click me');
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Click me');
    expect(button.getAttribute('aria-describedby')).toBeNull();
  });

  it('applies the dense modifier class when dense', () => {
    const button = fixture.nativeElement.querySelector('button');
    expect(button.classList).not.toContain('tn-icon-button--dense');

    fixture.componentRef.setInput('dense', true);
    fixture.detectChanges();

    expect(button.classList).toContain('tn-icon-button--dense');
  });

  it('reflects aria-expanded onto the inner button', () => {
    const button = fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-expanded')).toBeNull();

    fixture.componentRef.setInput('ariaExpanded', true);
    fixture.detectChanges();

    expect(button.getAttribute('aria-expanded')).toBe('true');
  });
});
