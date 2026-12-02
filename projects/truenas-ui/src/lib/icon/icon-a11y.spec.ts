import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TnIconTesting } from './icon-testing';
import { TnIconComponent } from './icon.component';
import { accessibleName } from '../a11y/accessible-name-testing';

/**
 * Guards #411: a `tn-icon` without `ariaLabel` used to render `role="img"`
 * named after its icon ID, so a link holding an icon beside its text was
 * announced as "mdi-view-dashboard Dashboard". An icon is decorative unless the
 * consumer names it.
 *
 * The decorative state is on the inner element, never the host: consumers put
 * `role="button"` or `role="img"` plus `aria-label` on the `<tn-icon>` host, and
 * a host-level `aria-hidden` would hide those.
 */

@Component({
  selector: 'tn-test-host',
  standalone: true,
  imports: [TnIconComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  // eslint-disable-next-line @angular-eslint/component-max-inline-declarations
  template: `
    <a id="link" href="/dashboard">
      <tn-icon name="mdi-view-dashboard" size="lg" [ariaLabel]="ariaLabel()" />
      <span>Dashboard</span>
    </a>
    <tn-icon
      id="host-named"
      name="close"
      role="button"
      aria-label="Remove from recent searches" />
  `,
})
class IconHostComponent {
  ariaLabel = signal<string | undefined>(undefined);
}

describe('tn-icon accessible naming (#411)', () => {
  let host: IconHostComponent;
  let fixture: ComponentFixture<IconHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IconHostComponent],
      providers: [TnIconTesting.jest.providers()],
    }).compileComponents();

    fixture = TestBed.createComponent(IconHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  const query = (selector: string) => (fixture.nativeElement as HTMLElement).querySelector(selector) as HTMLElement;
  const inner = () => query('#link .tn-icon');

  it('hides an icon without ariaLabel on its inner element', () => {
    expect(inner().getAttribute('aria-hidden')).toBe('true');
    expect(inner().hasAttribute('role')).toBe(false);
    expect(inner().hasAttribute('aria-label')).toBe(false);
  });

  it('exposes an icon with ariaLabel as an image named by it', () => {
    host.ariaLabel.set('Overview');
    fixture.detectChanges();

    expect(inner().getAttribute('role')).toBe('img');
    expect(inner().getAttribute('aria-label')).toBe('Overview');
    expect(inner().hasAttribute('aria-hidden')).toBe(false);
  });

  it('names a link holding a decorative icon by its text alone', () => {
    expect(accessibleName(query('#link'))).toBe('Dashboard');
  });

  it('includes a named icon in the link name', () => {
    host.ariaLabel.set('Overview');
    fixture.detectChanges();

    expect(accessibleName(query('#link'))).toBe('Overview Dashboard');
  });

  it('leaves the host free of aria-hidden, so a host-level role and name stay exposed', () => {
    const named = query('#host-named');

    expect(named.hasAttribute('aria-hidden')).toBe(false);
    expect(named.getAttribute('role')).toBe('button');
    expect(accessibleName(named)).toBe('Remove from recent searches');
  });
});
