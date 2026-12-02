# Component Styling Guide

CSS patterns, theme variables, and styling conventions for TrueNAS UI Components.

## CSS Custom Properties (Theme Variables)

All components MUST use CSS custom properties for theming. Never hardcode colors.

### Background Colors

```scss
var(--tn-bg1)       // Primary background (main canvas)
var(--tn-bg2)       // Secondary background (cards, panels)
var(--tn-alt-bg1)   // Alternate background (hover states, subtle contrast)
var(--tn-alt-bg2)   // Alternate background 2 (active states)
```

### Foreground Colors (Text)

```scss
var(--tn-fg1)       // Primary text color
var(--tn-fg2)       // Secondary text color (muted)
```

### Interactive Colors

```scss
var(--tn-primary)   // Primary action color (buttons, links)
var(--tn-accent)    // Accent color (highlights, focus)
var(--tn-lines)     // Border/divider lines
```

### Status Colors

```scss
var(--tn-red)       // Error, danger, destructive actions
var(--tn-green)     // Success, positive states
var(--tn-yellow)    // Warning, caution
var(--tn-orange)    // Alert, attention needed
var(--tn-blue)      // Info, neutral information
```

**`--tn-red` is tuned toward the 3:1 UI-component/border minimum (WCAG 1.4.11) in most themes but not all — `.tn-high-contrast`'s `--tn-red` measures 2.94:1 against `--tn-bg1` — and it is not tuned for the 4.5:1 text minimum (WCAG 1.4.3). The other status colors are not tuned toward either threshold.** In several themes `--tn-red` on `--tn-bg1` clears 3:1 but not 4.5:1. For text — validation messages, inline errors — use the text-safe counterpart instead:

```scss
var(--tn-error-text)  // Error/validation text, 4.5:1 against --tn-bg1 in every theme
```

Defined per theme in `themes.css`, alongside the status colors it pairs with. Where `--tn-green`/`--tn-yellow`/etc. get a text use, give them the same `-text` counterpart rather than reusing the raw status color for text.

### Icon Sizes

```scss
var(--tn-icon-xs)   // 12px - Very small icons
var(--tn-icon-sm)   // 16px - Small icons
var(--tn-icon-md)   // 20px - Medium icons (default)
var(--tn-icon-lg)   // 24px - Large icons
var(--tn-icon-xl)   // 32px - Extra large icons
```

### Font Sizes

```scss
var(--tn-font-size-xs, max(12px, 0.75rem))    // 12px at a 14px or 16px root; hints, errors, badges
var(--tn-font-size-sm, max(12px, 0.875rem))   // 14px at a 16px root, 12.25px at 14px
```

Declared in `:root`. **Component text must not go below `--tn-font-size-xs`.** A consumer may run a root smaller than 16px — the TrueNAS web UI runs 14px — where a bare `0.75rem` is 10.5px. Small text reads a token rather than a rem literal, with the token's own value as the fallback. `theme/font-size-floor.spec.ts` fails on a literal `font-size` below 12px at a 14px root; a glyph that is not read as text goes in its `GLYPH_SIZES` with the reason.

## BEM Naming Convention

Use BEM (Block Element Modifier) for CSS class names:

```scss
.tn-[component]                    // Block
.tn-[component]__[element]         // Element
.tn-[component]--[modifier]        // Modifier
```

### Examples

```scss
.tn-card                    // Block
.tn-card__header            // Element
.tn-card__title             // Element
.tn-card--elevated          // Modifier
.tn-card--primary           // Modifier
```

## Component Stylesheet Template

### Basic Pattern

```scss
.tn-[name] {
  // Layout
  display: block;
  padding: 8px 16px;

  // Appearance (use CSS variables!)
  background-color: var(--tn-bg1);
  color: var(--tn-fg1);
  border: 1px solid var(--tn-lines);
  border-radius: 4px;

  // Transitions
  transition: all 0.2s ease;

  // Hover state
  &:hover {
    background-color: var(--tn-alt-bg1);
  }

  // Disabled state
  &--disabled {
    opacity: 0.5;
    cursor: not-allowed;
    pointer-events: none;
  }
}
```

### With Size Variants

```scss
.tn-[name] {
  display: inline-block;
  padding: 8px 16px;
  font-size: 14px;
  border-radius: 4px;

  &--small {
    padding: 4px 8px;
    font-size: 12px;
  }

  &--medium {
    padding: 8px 16px;
    font-size: 14px;
  }

  &--large {
    padding: 12px 24px;
    font-size: 1rem;
  }
}
```

### With Color Variants

```scss
.tn-[name] {
  padding: 8px 16px;
  border-radius: 4px;
  border: none;
  cursor: pointer;

  &--default {
    background-color: var(--tn-bg2);
    color: var(--tn-fg1);
    border: 1px solid var(--tn-lines);
  }

  &--primary {
    background-color: var(--tn-primary);
    color: var(--tn-bg1);
  }

  &--warn {
    background-color: var(--tn-red);
    color: var(--tn-bg1);
  }

  &--success {
    background-color: var(--tn-green);
    color: var(--tn-bg1);
  }
}
```

### With Child Elements

```scss
.tn-card {
  background-color: var(--tn-bg2);
  border-radius: 8px;
  padding: 16px;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--tn-lines);
  }

  &__title {
    font-size: 18px;
    font-weight: 600;
    color: var(--tn-fg1);
  }

  &__content {
    padding: 16px 0;
    color: var(--tn-fg2);
  }

  &__footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--tn-lines);
  }
}
```

## Common Patterns

### Interactive Elements (Buttons, Links)

```scss
.tn-button {
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.2s ease, transform 0.1s ease;

  &:hover {
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: 2px solid var(--tn-accent);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    pointer-events: none;
  }
}
```

### Cards/Containers

```scss
.tn-card {
  background-color: var(--tn-bg2);
  border: 1px solid var(--tn-lines);
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);

  &--elevated {
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  }

  &--flat {
    box-shadow: none;
  }
}
```

### Form Controls

```scss
.tn-input {
  width: 100%;
  padding: 8px 12px;
  font-size: 14px;
  font-family: inherit;
  color: var(--tn-fg1);
  background-color: var(--tn-bg1);
  border: 1px solid var(--tn-lines);
  border-radius: 4px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:focus {
    outline: none;
    border-color: var(--tn-primary);
    box-shadow: 0 0 0 3px rgba(var(--tn-primary-rgb), 0.1);
  }

  &:disabled {
    background-color: var(--tn-bg2);
    cursor: not-allowed;
    opacity: 0.6;
  }

  &--error {
    border-color: var(--tn-red);

    &:focus {
      box-shadow: 0 0 0 3px rgba(var(--tn-red-rgb), 0.1);
    }
  }
}
```

### Icons

```scss
.tn-icon {
  display: inline-block;
  width: var(--tn-icon-md);
  height: var(--tn-icon-md);
  color: currentColor;

  &--xs { width: var(--tn-icon-xs); height: var(--tn-icon-xs); }
  &--sm { width: var(--tn-icon-sm); height: var(--tn-icon-sm); }
  &--md { width: var(--tn-icon-md); height: var(--tn-icon-md); }
  &--lg { width: var(--tn-icon-lg); height: var(--tn-icon-lg); }
  &--xl { width: var(--tn-icon-xl); height: var(--tn-icon-xl); }
}
```

## Spacing Scale

Use consistent spacing throughout components:

```scss
$spacing-xs: 4px;
$spacing-sm: 8px;
$spacing-md: 16px;
$spacing-lg: 24px;
$spacing-xl: 32px;
```

## Typography

Small text uses the font-size tokens above, never a size below `--tn-font-size-xs`.

```scss
// Font sizes
$font-xs: 12px;
$font-sm: 14px;
$font-md: 16px;
$font-lg: 18px;
$font-xl: 24px;

// Font weights
$font-normal: 400;
$font-medium: 500;
$font-semibold: 600;
$font-bold: 700;

// Line heights
$line-height-tight: 1.25;
$line-height-normal: 1.5;
$line-height-relaxed: 1.75;
```

## View Encapsulation

### Default (Emulated)
Most components should use default encapsulation:

```typescript
@Component({
  selector: 'tn-[name]',
  // No encapsulation specified = Emulated (default)
})
```

### None (Global Styles)
Only use when component needs to style projected content or global elements:

```typescript
import { ViewEncapsulation } from '@angular/core';

@Component({
  selector: 'tn-[name]',
  encapsulation: ViewEncapsulation.None,
})
```

**Warning:** Use `ViewEncapsulation.None` sparingly. It makes styles global and can cause conflicts.

## Responsive Design

Use standard breakpoints:

```scss
// Mobile first approach
.tn-component {
  padding: 8px;

  // Tablet
  @media (min-width: 768px) {
    padding: 16px;
  }

  // Desktop
  @media (min-width: 1024px) {
    padding: 24px;
  }
}
```

## Accessibility Styling

### Focus States
Always provide visible focus indicators:

```scss
.tn-button {
  &:focus-visible {
    outline: 2px solid var(--tn-accent);
    outline-offset: 2px;
  }
}
```

### Color Contrast
Ensure WCAG AA compliance:
- Normal text: 4.5:1 contrast ratio
- Large text (18px+): 3:1 contrast ratio
- UI components: 3:1 contrast ratio

### High Contrast Mode
Test components in high contrast mode:

```scss
@media (prefers-contrast: high) {
  .tn-component {
    border: 2px solid currentColor;
  }
}
```

## Themes

Components automatically work with all themes via CSS variables:

- `tn-dark` - Dark theme (TrueNAS default)
- `tn-blue` - Blue theme
- `tn-dracula` - Dracula theme
- `tn-nord` - Nord theme
- `tn-paper` - Paper (light) theme
- `tn-solarized-dark` - Solarized Dark theme
- `tn-midnight` - Midnight theme
- `tn-high-contrast` - High contrast theme

**No theme-specific code needed in components.** Just use CSS variables.

### Storybook docs pages are NOT themed by these variables

A docs page has two parts and they are themed by different mechanisms:

| Part | Themed by | Follows the theme switcher? |
|---|---|---|
| The story canvas — the box a component renders in | `--tn-*`, via a canvas rule in `themes-storybook.css` | **Yes** |
| Everything else on the page — headings, prose, tables, code samples, the argstable | `parameters.docs.theme` in `.storybook/preview.ts` | **No** |

Docs-page chrome is Storybook's own UI, so it takes the `truenasTheme` object
that `manager.ts` also gives the manager, and it looks the same whichever
palette the switcher is on. The switcher themes the **component**.

**If a docs page renders unreadable text, do not add a tag to
`themes-storybook.css`.** That file used to be a list of selectors forcing
individual elements back to a dark colour, and the list is what #293 removed:
`parameters.docs.theme` had never been set, so `ensure(undefined)` handed every
docs page Storybook's *light* theme, and `code`, `h5` and the syntax
highlighter's spans were simply never noticed. 442 failing text nodes on one
page, the worst at 1.16:1.

A `color:` set from a `--tn-*` token on anything but the canvas is the same bug
with the colours swapped — three shipped palettes are light, so `--tn-fg2` is a
dark ink, and the chrome behind it is always `#282828`.

The header of `projects/truenas-ui/src/styles/themes-storybook.css` lists the
handful of roles no docs theme can reach, with what each measures and why it
does or does not have a rule. `docs-theme-contrast.spec.ts` measures the theme
keys Storybook draws as docs text and the literal colours that file ships, and
fails if a new selector starts painting chrome.

## Animation & Transitions

Use subtle, performant animations:

```scss
.tn-component {
  // Fast transitions for small changes
  transition: color 0.15s ease, background-color 0.15s ease;

  // Medium transitions for most UI changes
  transition: all 0.2s ease;

  // Slow transitions for large movements
  transition: transform 0.3s ease;
}

// Respect user preferences
@media (prefers-reduced-motion: reduce) {
  .tn-component {
    transition: none;
    animation: none;
  }
}
```

## Best Practices

✅ **Do:**
- Use CSS custom properties for all colors
- Follow BEM naming convention
- Use consistent spacing scale
- Add focus indicators for keyboard navigation
- Test in multiple themes
- Respect `prefers-reduced-motion`
- Use `rem` for font sizes, `px` for borders/shadows

❌ **Don't:**
- Hardcode colors (#fff, rgb(255,255,255))
- Use inline styles in templates
- Use `!important` (except for utility classes)
- Style global elements without ViewEncapsulation.None
- Use deep selectors (`::ng-deep`)

## Examples from Existing Components

See these components for reference:
- **tn-button** - Simple component with variants
- **tn-card** - Complex component with child elements
- **tn-chip** - Small component with minimal styling
- **tn-input** - Form control with states
