import type { ElementRef } from '@angular/core';
import { Component, input, computed, effect, signal, ChangeDetectionStrategy, ViewEncapsulation, inject, viewChild, isDevMode } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { TnTestIdDirective, type TnTestIdValue } from '../test-id';
import { TnIconRegistryService } from './icon-registry.service';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type IconSource = 'svg' | 'css' | 'unicode' | 'text' | 'sprite';
export type IconLibraryType = 'material' | 'mdi' | 'custom' | 'lucide';

export interface IconResult {
  source: IconSource;
  content: string | SafeHtml;
  spriteUrl?: string; // For sprite-based icons
}

@Component({
  selector: 'tn-icon',
  standalone: true,
  imports: [TnTestIdDirective],
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[attr.name]': 'name()',
    '[attr.library]': 'library()',
    '[attr.size]': 'size()',
    '[attr.color]': 'color()',
    '[attr.full-size]': 'fullSize() || null',
    '[attr.custom-size]': 'customSize() || null',
    '[style.width]': 'hostDimension()',
    '[style.height]': 'hostDimension()',
    '[style.min-width]': 'hostMinDimension()',
    '[style.min-height]': 'hostMinDimension()',
    '[style.font-size]': 'hostFontSize()',
    '[style.color]': 'color() || null',
  }
})
export class TnIconComponent {
  private static warnedIcons = new Set<string>();

  name = input<string>('');
  size = input<IconSize>('md');
  color = input<string | undefined>(undefined);
  tooltip = input<string | undefined>(undefined);
  ariaLabel = input<string | undefined>(undefined);
  library = input<IconLibraryType | undefined>(undefined);

  /**
   * Semantic test-id base for the icon. The library prepends the element type
   * (`icon`) and renders the result under whichever attribute name is configured
   * via `TN_TEST_ATTR` (default `data-testid`) — e.g. `testId="close"` →
   * `icon-close`. Accepts an array of segments to scope the id (e.g.
   * `['tooltip', header()]`). Unset emits no attribute.
   */
  testId = input<TnTestIdValue>(undefined);

  /**
   * When true, the icon will expand to fill its container (100% width and height)
   * instead of using the fixed size from the `size` input.
   */
  fullSize = input(false);

  /**
   * Custom size for the icon. Accepts any valid CSS size value (e.g., '64px', '2rem', '3em').
   * When set, this overrides both the `size` preset and `fullSize` inputs.
   */
  customSize = input<string | undefined>(undefined);

  svgContainer = viewChild<ElementRef<HTMLDivElement>>('svgContainer');

  iconResult = signal<IconResult>({ source: 'text', content: '?' });

  private iconRegistry = inject(TnIconRegistryService);
  private sanitizer = inject(DomSanitizer);

  constructor() {
    // Effect 1: Resolve icons when name or library changes
    effect(() => {
      const name = this.name();
      const library = this.library();
      const result = this.resolveIcon(name, library);
      this.iconResult.set(result);
    });

    // Effect 2: Update SVG DOM when container is available and content changes
    effect(() => {
      const container = this.svgContainer();
      const content = this.sanitizedContent();
      const result = this.iconResult();

      if (result.source === 'svg' && container && typeof content === 'string') {
        // Bypass Angular's sanitization by setting innerHTML directly
        container.nativeElement.innerHTML = content;
      }
    });
  }

  hostDimension = computed(() => {
    const custom = this.customSize();
    if (custom) {return custom;}
    if (this.fullSize()) {return '100%';}
    return null;
  });

  /**
   * Inline min-width/min-height override for the custom/full-size paths.
   * - customSize: pin the minimum to the custom value so flex layouts can't
   *   squish it (mirrors the preset min-* rules in the stylesheet).
   * - fullSize: relax the minimum to 0 so the icon can shrink with its
   *   container instead of being clamped by the `size` attribute's preset min.
   */
  hostMinDimension = computed(() => {
    const custom = this.customSize();
    if (custom) {return custom;}
    if (this.fullSize()) {return '0';}
    return null;
  });

  hostFontSize = computed(() => {
    const custom = this.customSize();
    if (custom) {return custom;}
    return null;
  });

  /**
   * The icon's accessible name, or `null` when it is decorative (#411). An
   * icon is an image only when the consumer names it; otherwise its inner
   * element is `aria-hidden`, so text beside it is the whole name of the
   * control it sits in. The host is left alone, so a consumer's own `role` and
   * `aria-label` on `<tn-icon>` stay exposed.
   */
  informativeLabel = computed(() => this.ariaLabel()?.trim() || null);

  sanitizedContent = computed(() => {
    const content = this.iconResult().content;

    // Handle mock SafeHtml objects from Storybook
    if (content && typeof content === 'object' && (content as { changingThisBreaksApplicationSecurity?: string }).changingThisBreaksApplicationSecurity) {
      return (content as { changingThisBreaksApplicationSecurity: string }).changingThisBreaksApplicationSecurity;
    }

    return content;
  });

  private resolveIcon(name: string, library?: IconLibraryType): IconResult {
    if (!name) {
      return { source: 'text', content: '?' };
    }

    // Construct the effective icon name based on library attribute
    let effectiveIconName = name;
    if (library === 'mdi' && !name.startsWith('mdi-')) {
      effectiveIconName = `mdi-${name}`;
    } else if (library === 'material' && !name.startsWith('mat-')) {
      // Material icons get mat- prefix in sprite
      effectiveIconName = `mat-${name}`;
    } else if (library === 'lucide' && !name.includes(':')) {
      // Convert to registry format for Lucide icons
      effectiveIconName = `lucide:${name}`;
    } else if (library === 'custom' && !name.startsWith('app-')) {
      effectiveIconName = `app-${name}`;
    }

    // 1. Try icon registry (libraries and custom icons)
    const iconOptions = {
      size: this.size(),
      color: this.color()
    };
    let registryResult = this.iconRegistry.resolveIcon(effectiveIconName, iconOptions);

    // Fallback to global registry for Storybook/demos (when DI doesn't work)
    if (!registryResult && typeof window !== 'undefined' && (window as { __storybookIconRegistry?: TnIconRegistryService }).__storybookIconRegistry) {
      const globalRegistry = (window as unknown as { __storybookIconRegistry: TnIconRegistryService }).__storybookIconRegistry;
      if (globalRegistry) {
        registryResult = globalRegistry.resolveIcon(effectiveIconName, iconOptions);
      }
    }

    if (registryResult) {
      return registryResult;
    }

    // Warn in dev mode when a sprite-prefixed icon is missing from the sprite
    this.warnMissingSpriteIcon(effectiveIconName, name, library);

    // 2. Try built-in third-party patterns (deprecated - use registry instead)
    const thirdPartyResult = this.tryThirdPartyIcon(effectiveIconName);
    if (thirdPartyResult) {
      return thirdPartyResult;
    }

    // 3. Try CSS class (Font Awesome, Material Icons, etc.)
    const cssResult = this.tryCssIcon(effectiveIconName);
    if (cssResult) {
      return cssResult;
    }

    // 4. Try Unicode mapping
    const unicodeResult = this.tryUnicodeIcon(effectiveIconName);
    if (unicodeResult) {
      return unicodeResult;
    }

    // 5. Fallback to text abbreviation
    return {
      source: 'text',
      content: this.generateTextAbbreviation(effectiveIconName)
    };
  }

  private tryThirdPartyIcon(name: string): IconResult | null {
    // This method is deprecated in favor of the icon registry
    // Keeping for backward compatibility only
    
    // Legacy support for old custom: prefix before registry was available
    if (name.startsWith('custom:')) {
      console.warn('Using deprecated custom: prefix. Please use the icon registry instead.');
      const iconName = name.replace('custom:', '');
      const legacyIcons: Record<string, string> = {
        'heart': `<svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>`,
        'rocket': `<svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M2.81 14.7l1.68-1.68L7.66 16.2 6.93 17.78 2.81 14.7zm16.55-11.45c-.78-.78-2.05-.78-2.83 0l-1.72 1.72c-.78.78-.78 2.05 0 2.83.78.78 2.05.78 2.83 0l1.72-1.72c.78-.78.78-2.05 0-2.83z"/>
        </svg>`
      };
      
      if (legacyIcons[iconName]) {
        return {
          source: 'svg',
          content: this.sanitizer.bypassSecurityTrustHtml(legacyIcons[iconName])
        };
      }
    }

    return null;
  }

  private tryCssIcon(name: string): IconResult | null {
    // Font Awesome pattern
    if (name.startsWith('fa-') || name.startsWith('fas-') || name.startsWith('far-')) {
      return {
        source: 'css',
        content: name.startsWith('fa-') ? name : name.replace('-', ' fa-')
      };
    }

    // Material Icons pattern
    if (name.startsWith('mat-') || name.includes('material')) {
      const materialName = name.replace('mat-', '').replace('material-', '');
      return {
        source: 'css',
        content: `material-icons material-icons-${materialName}`
      };
    }

    return null;
  }

  private tryUnicodeIcon(name: string): IconResult | null {
    const unicodeMap: Record<string, string> = {
      'home': '⌂',
      'star': '★',
      'check': '✓',
      'close': '✕',
      'warning': '⚠',
      'info': 'ⓘ',
      'arrow-left': '←',
      'arrow-right': '→',
      'arrow-up': '↑',
      'arrow-down': '↓',
      'menu': '☰',
      'settings': '⚙',
      'user': '👤',
      'search': '🔍',
      'heart': '♥',
      'plus': '+',
      'minus': '−',
    };

    const unicode = unicodeMap[name.toLowerCase()];
    return unicode ? { source: 'unicode', content: unicode } : null;
  }

  private generateTextAbbreviation(name: string): string {
    if (!name) {return '?';}

    // Handle hyphenated names (e.g., 'arrow-left' -> 'AL')
    if (name.includes('-')) {
      const parts = name.split('-');
      return parts
        .map(part => part.charAt(0).toUpperCase())
        .slice(0, 2)
        .join('');
    }

    // Default to first 2 characters
    return name.substring(0, 2).toUpperCase();
  }

  /**
   * Warns once per icon name in dev mode when a sprite-prefixed icon is not
   * found in the sprite. Only fires when the sprite is loaded and the icon
   * name has a prefix indicating it should be a sprite icon.
   */
  private warnMissingSpriteIcon(effectiveIconName: string, originalName: string, library?: IconLibraryType): void {
    if (!isDevMode()) {
      return;
    }

    // Only warn for icons that look like they should be in the sprite
    const isSpriteIcon = /^(mdi-|mat-|tn-|app-)/.test(effectiveIconName);
    if (!isSpriteIcon) {
      return;
    }

    // Don't warn if sprite hasn't loaded yet (would be a false positive)
    if (!this.iconRegistry.getSpriteLoader().isSpriteLoaded()) {
      return;
    }

    // Deduplicate: warn once per icon name per session
    if (TnIconComponent.warnedIcons.has(effectiveIconName)) {
      return;
    }
    TnIconComponent.warnedIcons.add(effectiveIconName);

    const lib = library || (effectiveIconName.startsWith('mdi-') ? 'mdi' : effectiveIconName.startsWith('mat-') ? 'material' : undefined);

    // Build the marker example without a literal tnIconMarker() call,
    // so the grep-based sprite scanner doesn't pick this up as an actual icon.
    const markerFn = 'tnIcon' + 'Marker';
    const markerExample = lib
      ? `${markerFn}('${originalName}', '${lib}')`
      : `${markerFn}('${originalName}')`;

    console.warn(
      `[TrueNAS UI] Icon '${effectiveIconName}' not found in sprite. ` +
      `To include it, add ${markerExample} to your source and run 'npx truenas-icons generate'.`
    );
  }
}
