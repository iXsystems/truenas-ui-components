# Component Conventions

Naming rules, architecture decisions, and design patterns for TrueNAS UI Components.

## Naming Conventions

### Component Selector
- **Format:** `tn-[name]` (lowercase, hyphenated)
- **Prefix:** Always use `tn-` prefix
- **Examples:**
  - `tn-button`
  - `tn-card`
  - `tn-expansion-panel`
  - `tn-icon-button`

### Component Class Name
- **Format:** `Tn[Name]Component` (PascalCase)
- **Prefix:** `Tn`
- **Suffix:** `Component`
- **Examples:**
  - `TnButtonComponent`
  - `TnCardComponent`
  - `TnExpansionPanelComponent`
  - `TnIconButtonComponent`

### File Names

| File Type | Pattern | Example |
|-----------|---------|---------|
| Component | `[name].component.ts` | `button.component.ts` |
| Template | `[name].component.html` | `button.component.html` |
| Stylesheet | `[name].component.scss` | `button.component.scss` |
| Test | `[name].component.spec.ts` | `button.component.spec.ts` |
| Harness | `[name].harness.ts` | `button.harness.ts` |
| Interfaces | `[name].interfaces.ts` | `card.interfaces.ts` |
| Story | `[name].stories.ts` | `button.stories.ts` |

**Note:** The `tn-` prefix is used for component **selectors** (e.g., `tn-button`), not for file or directory names.

### CSS Class Names (BEM)

```scss
.tn-[component]                 // Block
.tn-[component]__[element]      // Element
.tn-[component]--[modifier]     // Modifier
```

**Examples:**
```scss
.tn-card                    // Block
.tn-card__header            // Element
.tn-card__title             // Element
.tn-card--elevated          // Modifier
.tn-card--primary           // Modifier
```

### Input/Output Signals (Modern Angular)

**Important:** Use signal-based `input()` and `output()` instead of `@Input()` and `@Output()` decorators.

**Input Signals:**
- Use descriptive, camelCase names
- Boolean inputs: descriptive adjective (e.g., `disabled`, `loading`, `hidden`)
- String inputs: noun (e.g., `label`, `title`, `variant`)
- Always specify type parameter
- Provide default value

**Output Signals:**
- Prefix with `on` (e.g., `onClick`, `onChange`, `onSelect`)
- Use `output<T>()` with specific type, not `any`
- No EventEmitter needed

**Examples:**
```typescript
import { Component, input, output } from '@angular/core';

export class TnComponent {
  // Input signals
  disabled = input<boolean>(false);
  variant = input<'default' | 'primary'>('default');
  label = input<string>('');

  // Output signals
  onClick = output<MouseEvent>();
  onChange = output<string>();
  onSelect = output<{id: string, value: any}>();
}
```

**Template Usage:**
```html
<!-- Reading input signals - must call as function -->
<div>{{ label() }}</div>
<button [disabled]="disabled()">Click</button>

<!-- Emitting output signals -->
<button (click)="onClick.emit($event)">Click</button>
```

**Two-Way Binding Pattern:**
```typescript
// Component
value = input<string>('');
valueChange = output<string>();

// Usage
<tn-component [(value)]="myValue" />
```

## Architecture Decisions

### 1. Standalone Components (Required)

**Decision:** All components MUST be standalone.

**Rationale:**
- Angular 21+ best practice
- Simpler imports for consumers
- No NgModule boilerplate
- Better tree-shaking
- Future-proof architecture

**Implementation:**
```typescript
@Component({
  selector: 'tn-[name]',
  standalone: true,  // Required!
  imports: [CommonModule, ...],
})
```

### 2. Change Detection Strategy

**Decision:** omit `changeDetection` on a new component. Angular 22 made
`OnPush` the default, so leaving it out is choosing it.

The two strategies are `OnPush` and **`Eager`** — the latter is what Angular 21
and earlier called `Default`, and it is checked on every traversal rather than
only when something marks it dirty.

**Use `Eager` only when** a component cannot report its own changes: it mutates
state outside Angular's knowledge, or reads a value that changes without a
signal or an input behind it.

**Components that predate the Angular 22 upgrade mostly carry an explicit
`changeDetection: ChangeDetectionStrategy.Eager`**, written there by the v22
migration to preserve the behaviour they had when `Default` was the default.
All 69 components under `src/lib/` now declare a strategy explicitly — 45
`Eager` and 24 that were already `OnPush` — so nothing the package ships
changed strategy silently. The migration only rewrote decorators at the
top level of a file, though, so a few dozen spec-local hosts declared inside a
`describe()` or `it()` body were left at the new default — they are all static
or signal-backed, which is why the suites pass unchanged.

The blanket `Eager` is not the house style for new work and it is not an
inconsistency to clean up — a component with no legacy behaviour to preserve
should be `OnPush`, which means writing nothing.

**Implementation** (only when you need the non-default strategy):
```typescript
import { ChangeDetectionStrategy } from '@angular/core';

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
})
```

### 3. View Encapsulation

**Decision:** Use default (Emulated) unless global styles needed.

**Use ViewEncapsulation.None only when:**
- Styling projected content
- Overriding Angular CDK/Material styles
- Creating global utility classes

**Default (Emulated):**
```typescript
@Component({
  // No encapsulation specified = Emulated (default)
})
```

**None (Global):**
```typescript
import { ViewEncapsulation } from '@angular/core';

@Component({
  encapsulation: ViewEncapsulation.None,  // Use sparingly!
})
```

### 4. Icon System

**Decision:** Component-level icon registration with automatic sprite generation.

**In Components (library code):**
```typescript
import { libIconMarker } from '../icon-marker';

libIconMarker('tn-icon-name');
```

**In Stories/Tests:**
```typescript
import { tnIconMarker } from '../lib/icon-marker';

tnIconMarker('close', 'mdi');
tnIconMarker('check', 'material');
```

**Available icon libraries:**
- `mdi` - Material Design Icons
- `material` - Material Icons
- `lucide` - Lucide Icons
- `custom` - TrueNAS custom icons

### 5. Distribution Strategy

**Decision:** Commit `dist/` to repository.

**Rationale:**
- GitHub-based distribution (no npm publish)
- Consumers install directly from GitHub
- Pre-commit hook builds automatically

**Implementation:**
- Pre-commit hook runs tests and builds
- `dist/` is committed with each change
- Consumers use: `npm install github:truenas/ui-components`

### 6. Testing Strategy

**Decision:** Jest for unit tests, Storybook for interaction tests.

**Rationale:**
- Jest is faster than Karma
- Better developer experience
- Compatible with modern tooling

**Implementation:**
- Unit tests: `.spec.ts` files with Jest
- Interaction tests: Story `play` functions
- Coverage goals: 80% statements/functions

## Component Composition Patterns

### Content Projection (ng-content)

Use for flexible, composable components:

```html
<!-- Single slot -->
<ng-content></ng-content>

<!-- Named slots -->
<ng-content select="[header]"></ng-content>
<ng-content select="[footer]"></ng-content>
```

**When to use:**
- Flexible layouts
- Wrapper components
- Container components

### Child Components (imports)

Use for structured, type-safe composition:

```typescript
@Component({
  imports: [TnButtonComponent, TnIconComponent],
})
```

**When to use:**
- Specific child components needed
- Type safety required
- Controlled composition

### Directives

Use for behavior, not presentation:

```typescript
@Directive({
  selector: '[tnMenuTrigger]',
  standalone: true,
})
export class TnMenuTriggerDirective {
  // Adds behavior to host element
}
```

**When to use:**
- Adding behavior to existing elements
- Reusable DOM manipulation
- Event handling across components

## State Management

### Internal State
Use writable signals for internal state:

```typescript
import { signal } from '@angular/core';

export class TnComponentComponent {
  // Writable signals for internal state
  private _value = signal('');
  isOpen = signal(false);
  selectedIndex = signal(0);

  // Update signals
  toggleOpen() {
    this.isOpen.set(!this.isOpen());
  }
}
```

### Input/Output Pattern
Use signal-based inputs/outputs for parent-child communication:

```typescript
import { input, output } from '@angular/core';

export class TnComponentComponent {
  // Input signal (read-only from parent)
  value = input<string>('');

  // Output signal (emit to parent)
  valueChange = output<string>();

  updateValue(newValue: string) {
    this.valueChange.emit(newValue);
  }
}
```

### Two-Way Binding
Support with matching input/output signals:

```typescript
import { input, output } from '@angular/core';

// Component
checked = input<boolean>(false);
checkedChange = output<boolean>();

// Usage: <tn-checkbox [(checked)]="myValue"></tn-checkbox>
```

## Form Integration

### ControlValueAccessor
Implement for form controls:

```typescript
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { forwardRef } from '@angular/core';

@Component({
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => TnInputComponent),
    multi: true,
  }],
})
export class TnInputComponent implements ControlValueAccessor {
  value: any;
  onChange: (value: any) => void = () => {};
  onTouched: () => void = () => {};

  writeValue(value: any): void {
    this.value = value;
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled = disabled;
  }
}
```

**When to implement:**
- Form input components
- Need reactive/template forms support
- Want ngModel compatibility

## Accessibility Requirements

### Semantic HTML
Use appropriate HTML elements:

```html
<!-- Good -->
<button type="button">Click me</button>
<nav>...</nav>
<header>...</header>

<!-- Bad -->
<div (click)="...">Click me</div>
```

### ARIA Attributes
Add when semantic HTML is insufficient:

```html
<button
  type="button"
  [attr.aria-label]="ariaLabel"
  [attr.aria-disabled]="disabled"
  [attr.aria-pressed]="pressed"
>
  {{ label }}
</button>
```

### Roles That Depend on the Container

**A container role can forbid its children's roles.** `role="list"` owns only
`listitem`, so a `role="heading"` subheader or a `role="separator"` divider
between two rows invalidates the whole list — `aria-required-children`, and the
defect fixed in #237. The same shape recurs: `listbox` owns `option` and `group`,
`tablist` owns `tab`, `row` owns the cell roles.

**Neither side can be fixed by deleting a role.** The subheader and the divider
are correct on their own; it is the pairing that is not. So a component whose
role is only valid in some containers takes `ariaOwner()` from
`lib/a11y/aria-owner.ts` and binds a `computed`:

```ts
@Component({ host: { '[attr.role]': 'role()' } })
export class TnDividerComponent implements DoCheck {
  private readonly owner = ariaOwner();
  protected readonly role = computed(
    () => prescribesItsChildren(this.owner.role()) ? 'presentation' : 'separator'
  );
  ngDoCheck(): void { this.owner.check(); }
}
```

Its docblock has the reasoning. The three things it is easy to get wrong, each
measured rather than argued:

- **The owner is the nearest ancestor with a role, not the nearest list.** A
  divider inside a `tn-list-item` is owned by the row, where a separator is
  legal. "Is there a list above me" demotes it for nothing. `presentation` and
  `none` are transparent, like no role at all.
- **An element injector walks the template that *declared* the element**, which
  content projection makes diverge from where it renders, while the
  accessibility tree is built from the DOM. `inject(TnListComponent, { optional: true })`
  therefore gets `<some-panel><tn-divider /></some-panel>` wrong.
- **The answer cannot be taken once, in `ngOnInit`.** An `<ng-content>` inside
  an `@if` projects during the panel's own view refresh, which is after the
  hooks of the content it projects — so an element can be initialised outside
  its owner and end up inside it. `ariaOwner()` re-reads after every render as
  well as from `ngDoCheck`, because `ngDoCheck` does not run for an `OnPush`
  view that nothing dirtied, which is exactly the case: the projection dirties
  another view, not this one. Reading the DOM in the binding instead throws
  `ExpressionChangedAfterItHasBeenChecked` on markup that is correct.

**Move a required role rather than dropping it.** Inside a list the subheader's
host becomes the `listitem` the list requires and the heading moves to the
element around the text — `<li><h3>` in plain HTML. Dropping to
`role="presentation"` would have satisfied axe by removing the section heading
from the accessibility tree, which is a silent regression a passing rule cannot
show you.

**Where it cannot be moved, keep the text as an accessible name.** The same
subheader inside a `listbox` has nowhere to move the heading to (#259).
`listitem` is not an allowed child there either, and — measured, and asserted as
a control in `list/list-a11y.spec.ts` — **axe reads THROUGH a `group` when it
collects what a listbox owns**, so wrapping the heading in the one container the
listbox does allow reports the identical violation with the heading named
instead. So the host becomes the `group` and takes the section's own text as its
accessible name, via `aria-labelledby` to the unmarked span around it. The text
is still in the accessibility tree and still announced; what it is announced as
changes, from a heading to a named section.

That the answer differs per container is the point of asking who owns you: there
is no one substitute role, and `presentation` is never it.

**A decorative element needs no substitute at all** — it carries no role and the
stylesheet still draws it. `tn-divider` resolves to `presentation` because its
host is shared with the standalone case; the two rules in
`select.component.html`, written directly inside that component's own listbox,
simply have no `role` attribute. Where an element sits is only a question worth
asking with `ariaOwner()` when the same component renders in both places.

### Icons

**A `tn-icon` is decorative unless it is given an `ariaLabel`** (#411). Without
one, its inner `.tn-icon` element is `aria-hidden="true"` and has no role, so an
icon beside text adds nothing to the name of the link, button or menu item it
sits in. With one, the inner element is `role="img"` named by it. The icon's own
`tooltip` stays a `title` only and does not make it informative. A new
component need not hide its icons by hand; the `aria-hidden` some templates
still put on a `tn-icon` (button, card, table) is now redundant. Do not move the
decorative state to the host: consumers put their own `role` and `aria-label`
on `<tn-icon>`.

**`tn-icon-button` is named `ariaLabel`, else `tooltip`, else the icon name**,
and its inner icon is decorative. The last fallback is an icon ID, so it warns
once per name in dev mode; every icon button inside this library passes an
`ariaLabel`.

### Live Regions

**Declare politeness exactly once.** A live-region role implies one — `alert` is
assertive, `status` is polite — and an explicit `aria-live` on the same element
*overrides* it. Setting both is not redundant, it is a contradiction, and it is
the defect fixed in banner, radio, checkbox and toast (#190, #194). Prefer the
role and leave `aria-live` off; there is then no second attribute to disagree.
`table.component.html` still sets both. There they agree — `status` and `polite`
say the same thing — so it is redundancy rather than a defect, and it has not
been cleaned up.

**A component whose politeness follows a severity takes it from
`lib/a11y/live-region.ts`.** `tnLiveRegionRole(severity)` is the single place
deciding which severities interrupt — banner and toast disagreed about `warning`
until it existed. Do not restate the mapping in a `computed`.

**Assert the RESOLVED politeness, not an attribute.** A spec naming one source
passes just as happily on markup that reintroduces the other. Use `liveSources()`
and `politeness()` from `lib/a11y/live-region-testing.ts`; see
`banner-a11y.spec.ts` for the shape.

### Scrolling Regions

**An element that scrolls has to be reachable from a keyboard.** axe's
`scrollable-region-focusable` reports any element that scrolls, is not in the
tab order, and contains nothing that is — because content below its fold is
content a keyboard cannot get to. Five elements in this library are scroll
containers and every one of them can be handed content with no control in it.

**Take the measurement from `lib/a11y/scrollable-region.ts`. Do not write it
again.** `tnScrollableRegion(() => element)` returns the signal a component
binds its `tabindex` (and, where the element is not already named, its `role`
and `aria-label`) to. What it is not is one comparison:

- **axe's own 13px buffer**, `getScroll(node, 13)`. Measuring with a bare `>`
  marks regions the rule considers fine, because `scrollHeight` and
  `clientHeight` are integers rounded from fractional layout.
- **The computed `overflow` on the overflowing axis.** Content wider than a
  `overflow-x: visible` box does not scroll; it spills out and is on screen, and
  axe does not report it.
- **A `ResizeObserver` on the region AND on its direct children**, plus a
  `MutationObserver`. The children are the half that catches growth no DOM
  mutation announces — an image loading, a webfont swapping.
- **A focus latch.** Removing `tabindex` from an element that HAS focus blurs it
  to `<body>`, so a region that stops overflowing while someone is reading it
  keeps its tab stop until focus leaves. Focus *retains* a stop; it does not
  grant one — `tn-drawer` focuses its own panel on open, and the earlier
  `overflowing || focused` reading made every modal drawer a tab stop.

**The component still decides what to put on the element**, because that is what
legitimately differs: `tn-drawer`'s panel is already a named `role="dialog"` and
takes only the tab stop, while `tn-side-panel`'s bare `<section>` takes
`role="group"` and a name as well. A directive owning those attributes through
host bindings would clobber the template bindings the drawer already has.

**A scrolling region that takes a tab stop is named.** A focusable element with
no accessible name is announced as a bare "group". Prefer a name the component
already has — `tn-tab-panel` uses its own `label`, which is what its tab says —
and expose an input for it where there is none.

**Test it with `lib/a11y/scrollable-region-testing.ts`.** jsdom has no layout
engine, so nothing in this library can overflow under jest by itself:
`scrollingTo(el, scrollSize, clientSize, axis)` stubs the two readings and sets
the matching `overflow` inline, which is what both axe and the helper read.
Stubbing only the sizes gives a rule that never matches and a spec that is green
for nothing. `staticScroller()` is the positive control every such spec needs
beside it.

#### A combobox popup is the exception, and does NOT take a tab stop

**Do not reach for `tnScrollableRegion` when the scrolling thing is a dropdown.**
axe exempts a combobox popup from `scrollable-region-focusable` outright — its
options are reached with the arrow keys through the input's
`aria-activedescendant` and are `tabindex="-1"` on purpose, so giving the panel a
tab stop would add a stop the ARIA pattern says should not be there.

**The exemption tests the SCROLL CONTAINER'S OWN ROLE.** `isComboboxPopup` reads
the node's role first and returns false for anything that is not `listbox`,
`menu`, `tree`, `grid` or `dialog` — then resolves the combobox by
`aria-controls`/`aria-owns` pointing at the node's id. So a role-less wrapper
carrying the `overflow`, whether inside the listbox or around it, is reported
even though the panel it belongs to is exempt. `tn-select` and `tn-autocomplete`
both missed the exemption that way (#292).

**So the `overflow` goes on the `role="listbox"` element itself** — the shape
`tn-chip-input`, `tn-select` and `tn-autocomplete` now share. Two consequences
worth knowing before moving one: a `scroll` handler has to move with it, because
a `scroll` event fires on the element that scrolls and does not bubble; and
anything ARIA does not allow inside a listbox (a `role="status"` row for loading
or no-results) is a SIBLING, so it ends up outside the scrolling area.

**The panel's `max-height` follows the overflow only where the panel IS the
listbox**, which is `tn-chip-input` and `tn-select`. A panel with a sibling row
keeps its own cap: `tn-autocomplete` declares the max-height on the wrapper,
which is a flex column, and the listbox scrolls inside whatever is left
(`min-height: 0`, or a flex item floors at its content height and pushes the
status row past the cap). A cap on the listbox alone would bound the options and
let the panel grow past the number a caller asked for.

**A spec for one asserts `evaluated` does NOT contain the rule.** "Excluded" and
"passed" are different verdicts and only the first says the exemption applied —
a pass would mean axe found something tabbable in the panel. Pair it with a
control that takes the `aria-controls` away and gets the violation back; see
`select-scrollable-dropdown.spec.ts`.

### Running axe in a spec

**Use `lib/a11y/axe-testing.ts`. Do not write another axe wrapper.** Three specs
each grew a private near-copy and two of them were wrong in the direction that
makes a test pass (#196); four cycles in one day then wrote the same throwaway
probe from scratch (#252). The correct version is subtle enough that writing it
again from memory is how the lenient copy gets made.

**It exports two, and the choice is not a matter of taste.** `axeScan(fixture)`
is the probe — it names no rule and no element, and reports everything axe found,
which is what you want when you do not yet know what is wrong. `axeResult()` is
the guard, and it is what belongs in a spec long-term: the rest of this section is
about it. `docs/component_testing.md` has the worked example of the probe; a
finding it turns up gets pinned down with `axeResult()` before it is committed as
a regression test.

**Never assert on `violations` alone.** An empty `violations` is also what axe
returns when it evaluated nothing at all — a detached tree, an upgrade that
narrows which nodes a rule selects. Pair it with `evaluated`. (A rule that is
renamed or removed is the one case that stays loud: axe rejects with "Could not
find configured rule" rather than returning nothing.)

**A rule axe could not decide on is an error, not a pass.** `axeResult()` throws
on an `incomplete` result attributed to a target, because counted the obvious way
it satisfies the "axe really ran" half of a guard while contributing nothing to
the "and found nothing" half — green from both halves at once.

**`evaluated` only means something when it is attributed to the element under
test.** A rule lands in `passes` if it matched *any* node in the scanned tree, so
a tree-wide check is satisfied by a descendant the spec is not about — `tn-icon`
renders `aria-label` and `aria-hidden`, and that alone made toast's
`aria-allowed-attr` guard green while the rule never looked at the toast.
`axeResult()` takes the target elements for exactly this reason. Pass more than
one when a fix has more than one shape of regression: the chip names both its
wrapper and its body, because `nested-interactive` reports on whichever of them
carries the widget role.

**A guard that cannot be attributed to the element under test is deleted, not
left green**, with a comment recording what was measured. `nested-interactive` is
the worked example: it is evaluated on the slide toggle's `<input>` and never on
the label text the fix was about, and it *passed* the pre-fix markup anyway.

**Prove the rule can still fail, with a positive control.** Rebuild the pre-fix
markup in the spec and require axe to object to it — see the pre-#188 structure
in `chip-a11y.spec.ts`, and the unlabelled checkbox in
`slide-toggle-a11y.spec.ts`. It is the only assertion that shows axe failing
rather than passing, and it doubles as the control for `axeResult()` itself.

### Asserting an accessible name in a spec

**An axe naming rule is a PRESENCE check and is not enough on its own.** `label`,
`aria-input-field-name` and their siblings ask whether the element is named, not
whether it is named *correctly* — `aria-label="_"` satisfies every one of them.
So a fix that wires a control to the wrong label, or to a label that has not
rendered, passes the whole suite (#235).

**Pair the rule with `accessibleName()` from `lib/a11y/accessible-name-testing.ts`**,
which resolves the string a screen reader would announce, and assert on that
string. `slider-a11y.spec.ts` and `selection-list-name.spec.ts` are the worked
examples: each asserts the name, that it follows the label when the label
changes, and that the axe rule stays quiet.

It implements the first three steps of the ARIA name calculation —
`aria-labelledby`, `aria-label`, a native `<label>` — and deliberately no more.
Add a step when a spec needs it, with the spec; a second unexercised
implementation of a subtle algorithm is the failure the axe section above is
about.

**A dangling `aria-labelledby` comes back `null`, not `''`.** It is the case axe
cannot report — a reference to a missing id lands in `incomplete`, never in
`violations` — so this is the only assertion in a spec that catches it.

### Measuring colour contrast in a spec

**Use `lib/a11y/contrast-testing.ts`. Do not write the formula again.** Three
cycles working one `tn-radio` contrast bug wrote seven throwaway implementations
of it in a day, in two languages (#197). Nothing about the computation varies per
ticket, and each hand-roll is another chance to get a step wrong in the direction
that makes a failing colour look passing.

**`themePalettes(css)` reads the tokens; `contrast()` measures one against the
surface it renders on.** That pairing — a token and the background behind it — is
the form every one of those scripts actually needed. The module takes CSS text
rather than reading the file, so the resolution rules can be covered against a
fixture that no theme retune breaks — and so nothing in it depends on Node. A
spec measuring the shipped palette does not call it with a path of its own; see
the next section.

**`declares()` and `color()` answer different questions.** `color()` resolves the
way the browser does, following `var()` chains and inheriting from `:root`;
`declares()` says whether *this* block sets the token. A token tuned per theme —
`--tn-error-text` is, since it exists to clear 4.5:1 against that theme's own
background — is a defect when a theme inherits `:root`'s value, and only
`declares()` sees it.

**Never compare a rounded ratio.** `4.4999` formats as `"4.50"`, and a check
built on the formatted value clears AA on a colour that fails it. `meetsAa()`
takes the unrounded ratio; `formatRatio()` is for titles and messages only.

**A translucent foreground is composited before it is measured.** Half the
palette's foreground tokens are `rgba()` — `--tn-fg2` is
`rgba(255,255,255,0.85)`. Measuring one as if it were opaque reports 16.67:1
where it renders at 12.30:1. A translucent *background* throws instead: what is
behind it decides the answer, and only the caller knows what that is.

**This is not axe's `color-contrast` rule, and cannot be.** That rule needs a
layout engine to find what is actually painted behind an element; under jsdom it
reports `incomplete`, which `axeResult()` treats as an error. What these
assertions measure is the palette as shipped, against the surface the spec names.
See `theme/error-text-contrast.spec.ts` for the shape.

### Measuring the shipped palette in every theme

**Use `lib/a11y/palette-contrast-testing.ts`. Do not read `themes.css` yourself
and do not write the loop again.** #197 shared the arithmetic and the duplication
moved up one level: nine specs each read the stylesheet, cross-checked what they
found against the theme registry, dropped the palettes missing a token, and then
looped palette × token × surface. Review counted the copies twice unprompted, on
PR #264 and again on PR #281 (#295).

**Three calls, in this order.** They declare cases as well as returning data, so
call them in the `describe` body:

```ts
const measured = itDeclares(itMeasuresEveryRegisteredPalette(), REQUIRED_TOKENS);
testEachPalette(measured, PAIRINGS, AA_MINIMUM.normal);
```

- `itMeasuresEveryRegisteredPalette()` loads the stylesheet and holds what it
  finds to `TN_THEME_DEFINITIONS`. Getting the palettes and being held to the
  registry is deliberately one call: a theme that stops being recognised — a
  renamed class, a block that drops `--tn-bg1` — otherwise goes unmeasured while
  every remaining case still passes.
- `itDeclares(palettes, tokens)` asserts each palette declares them **itself**,
  and returns the ones that do. One list, asserted and filtered on, so a palette
  dropping out of the cases below always leaves something red.
- `testEachPalette(palettes, pairings, minimum)` measures each
  `{ token, surface, where? }` on each palette, one case and one message format
  apiece. `minimum` is a ratio, not a text size: pass `AA_MINIMUM.normal` for body
  text and the 3:1 SC 1.4.11 floor for a fill, a border or an icon.

**`THEME_STYLESHEET` is the one place that decides which copy is measured.**
`.storybook/public/themes.css` is a tracked copy that Storybook serves, and
`theme/themes-css-copy.spec.ts` is what keeps the two byte-identical. A spec
holding its own path is how one comes to measure the copy the library does not
render from.

**A spec whose exclusions are per palette calls `paletteContrastCases` and
declares its own cases** — `theme/text-token-surface-contrast.spec.ts` excuses
individual (palette, token, surface) triples through `KNOWN_GAPS`, which a
per-pairing list cannot express. That gets the same palette × pairing walk
without the case `testEachPalette` would declare, so the loop is still written
once.

### Reading a stylesheet back in a spec

**Use `lib/a11y/scss-testing.ts`. Do not write another brace walk.** A contrast
spec is a hardcoded table of pairs, and a table is exactly as current as the last
person to edit it — a new variant, or a `color:` moved to another token, leaves
every case green while measuring markup that no longer exists. The half of such a
spec that stops it rotting reads the `.scss` back, and that half is identical
whichever component it is pointed at. It was written inside
`chip/chip-contrast.spec.ts` and moved here when
`pipes/label-markup/inline-code-contrast.spec.ts` became its second caller (#262).

**`scssRules(scss, source)` returns every rule with its `parent`, and the nesting
is the point.** `color` and `background-color` are rarely declared together:
`&--secondary:hover` repaints the background and inherits its label colour from
`&--secondary`, one level up and on the same element. Collecting the two
properties independently gives the right two *sets* of tokens and says nothing
about which goes with which, so re-pairing an existing foreground with an
existing surface passes.

**`inheritedValue(rule, 'color')` walks that chain; `flattenSelector(rule)`
resolves `&` outward.** Use the flattened form whenever a guard enumerates the
rules that paint something — `&__close` finds the one rule written inside
`.tn-chip` and misses every theme-scoped override of it, which is exactly where
an unmeasured colour comes back.

**It reads nesting and declarations, not Sass.** `@include`, `@if` and
interpolation are invisible to it. A spec that needs to know which rule includes
a mixin can rewrite the include into a marker declaration before parsing — see
`inline-code-contrast.spec.ts` — and a spec that needs the *compiled* output has
to compile it.

### Keyboard Navigation
Support standard keys:
- **Tab** - Focus navigation
- **Enter/Space** - Activate buttons
- **Escape** - Close dialogs/menus
- **Arrow keys** - Navigate lists/menus

### Focus Management
Provide visible focus indicators:

```scss
.tn-component {
  &:focus-visible {
    outline: 2px solid var(--tn-accent);
    outline-offset: 2px;
  }
}
```

## Performance Considerations

### OnPush Change Detection
It is Angular 22's default, so a component gets it by writing nothing. Reach for
`ChangeDetectionStrategy.Eager` only for the cases in
[Change Detection Strategy](#2-change-detection-strategy) above.

### Track Expression for @for
Optimize list rendering with the built-in `track` expression:

```html
@for (item of items(); track item.id) {
  <div>{{ item.name }}</div>
}
```

### Lazy Loading
Defer loading of heavy components when possible.

## Best Practices Summary

✅ **Do:**
- Make components standalone
- Use CSS custom properties
- Follow BEM naming for CSS
- Prefix components with `tn-`
- Implement accessibility features
- Write comprehensive tests
- Use semantic HTML
- Support keyboard navigation

❌ **Don't:**
- Use NgModule
- Hardcode colors
- Skip accessibility attributes
- Forget component prefix
- Use `::ng-deep`
- Commit code without tests
- Break naming conventions

## File Organization

```
projects/truenas-ui/src/
├── lib/
│   ├── button/
│   │   ├── button.component.ts
│   │   ├── button.component.html
│   │   ├── button.component.scss
│   │   ├── button.component.spec.ts
│   │   ├── button.harness.ts
│   │   └── index.ts (optional)
│   └── card/
│       ├── card.component.ts
│       ├── card.component.html
│       ├── card.component.scss
│       ├── card.interfaces.ts
│       └── index.ts
├── stories/
│   ├── button.stories.ts
│   └── card.stories.ts
└── public-api.ts
```

## Examples

For real-world examples, examine:
- **button/** - Simple component pattern
- **card/** - Complex component with interfaces
- **menu/** - Component with directives
- **checkbox/** - Form control integration
