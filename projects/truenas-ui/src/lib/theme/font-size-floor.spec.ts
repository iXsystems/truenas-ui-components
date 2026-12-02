import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';
import { THEME_STYLESHEET } from '../a11y/palette-contrast-testing';
import type { ScssRule } from '../a11y/scss-testing';
import { flattenSelector, scssRules, tokenOf } from '../a11y/scss-testing';

/**
 * No component text below 12px, at the root size a consumer actually runs (#410).
 *
 * rem values are designed against a 16px root, which is what Storybook renders
 * at. The TrueNAS web UI sets `html { font-size: 87.5% }`, a 14px root, so every
 * rem in this library renders 12.5% smaller there: `0.75rem` is 10.5px and
 * `0.625rem` is 8.75px. A size that reads fine in Storybook can be below the
 * common 12px floor for UI text in the app that ships it.
 *
 * So the floor is measured at a 14px root: a literal `font-size` fails when it is
 * a rem below 0.857, a px below 12, or a keyword that shrinks text. Small text
 * reads `--tn-font-size-xs`, whose `max(12px, 0.75rem)` holds 12px at any root
 * smaller than 16px and still grows with a larger one.
 *
 * WHAT IS NOT JUDGED. `var()` without a fallback, `calc()`, `em` and `%` are
 * relative to something this file cannot see, so they are skipped rather than
 * guessed. A `var()` fallback is judged as the literal it is: it is what renders
 * for a consumer that loads no theme. Custom properties named `*-font-size` are
 * read like `font-size`, since components use them to hand a size to a child.
 */

const LIB_DIR = join(__dirname, '..');
const FLOOR_PX = 12;
const CONSUMER_ROOT_PX = 14;
const KEYWORDS_BELOW_FLOOR = ['xxx-small', 'xx-small', 'x-small', 'smaller'];

/**
 * Sizes allowed below the floor because they are glyphs, not text: nothing
 * reads them as words, and the floor is about reading. Each entry must still
 * match a declaration below the floor, so one cannot outlive its reason.
 */
const GLYPH_SIZES: { file: string; selector: string; reason: string }[] = [
  {
    file: 'menu/menu.component.scss',
    selector: '.tn-menu-item-arrow',
    reason: 'the ▶ caret marking a submenu; a glyph sized to its 10px column, not text',
  },
];

/** The declarations #410 moved onto the token. */
const ON_THE_TOKEN: { file: string; selector: string }[] = [
  { file: 'form-field/form-field.component.scss', selector: '.tn-form-field-subscript' },
  { file: 'form-errors/form-errors.component.scss', selector: '.tn-form-errors' },
  { file: 'select/select.component.scss', selector: '.tn-select-group-label' },
  { file: 'select/select.component.scss', selector: '.tn-select-error' },
  { file: 'card/card.component.scss', selector: '.tn-card__status' },
  { file: 'file-picker/file-picker-popup.component.scss', selector: '.zfs-badge' },
];

interface SizeDeclaration {
  file: string;
  selector: string;
  property: string;
  value: string;
}

function scssFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      return scssFiles(path);
    }
    return path.endsWith('.scss') ? [path] : [];
  });
}

function sizeDeclarations(file: string, rules: ScssRule[]): SizeDeclaration[] {
  return rules.flatMap((rule) =>
    [...rule.declarations]
      .filter(([property]) => property === 'font-size' || property.endsWith('-font-size'))
      .map(([property, value]) => ({ file, selector: flattenSelector(rule), property, value })));
}

function libraryDeclarations(): SizeDeclaration[] {
  return scssFiles(LIB_DIR).flatMap((path) => {
    const file = relative(LIB_DIR, path);
    return sizeDeclarations(file, scssRules(readFileSync(path, 'utf8'), file));
  });
}

/** Splits a function's arguments on the commas at its own depth. */
function argumentsOf(inner: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let current = '';
  for (const character of inner) {
    if (character === ',' && depth === 0) {
      args.push(current.trim());
      current = '';
      continue;
    }
    depth += character === '(' ? 1 : character === ')' ? -1 : 0;
    current += character;
  }
  args.push(current.trim());
  return args;
}

/** The size `value` renders at under a root of `rootPx`, or undefined when it cannot be known here. */
function computedPx(value: string, rootPx: number): number | undefined {
  const trimmed = value.trim();
  const literal = /^(\d*\.?\d+)(px|rem)$/.exec(trimmed);
  if (literal) {
    return Number(literal[1]) * (literal[2] === 'rem' ? rootPx : 1);
  }
  const call = /^(max|var)\(([\s\S]*)\)$/.exec(trimmed);
  if (!call) {
    return undefined;
  }
  const args = argumentsOf(call[2]);
  if (call[1] === 'var') {
    return args.length > 1 ? computedPx(args.slice(1).join(', '), rootPx) : undefined;
  }
  const sizes = args.map((arg) => computedPx(arg, rootPx));
  return sizes.every((size) => size !== undefined) ? Math.max(...(sizes as number[])) : undefined;
}

function belowFloor(value: string): boolean {
  if (KEYWORDS_BELOW_FLOOR.includes(value.trim())) {
    return true;
  }
  const px = computedPx(value, CONSUMER_ROOT_PX);
  return px !== undefined && px < FLOOR_PX - 1e-9;
}

function isGlyph(declaration: SizeDeclaration): boolean {
  return GLYPH_SIZES.some((glyph) =>
    glyph.file === declaration.file && glyph.selector === declaration.selector);
}

function rootDeclarations(): Map<string, string> {
  const roots = scssRules(readFileSync(THEME_STYLESHEET, 'utf8'), 'themes.css')
    .filter((rule) => rule.selector === ':root' && rule.parent === null);
  return new Map(roots.flatMap((rule) => [...rule.declarations]));
}

function rootToken(token: string): string {
  const value = rootDeclarations().get(token);
  if (value === undefined) {
    throw new Error(`themes.css: top-level :root declares no ${token}`);
  }
  return value;
}

describe('the font-size floor (#410)', () => {
  const declarations = libraryDeclarations();

  it('reads font sizes out of the library stylesheets', () => {
    expect(declarations.length).toBeGreaterThan(50);
  });

  it(`no font-size in src/lib renders below ${FLOOR_PX}px at a ${CONSUMER_ROOT_PX}px root`, () => {
    const offenders = declarations
      .filter((declaration) => belowFloor(declaration.value) && !isGlyph(declaration))
      .map(({ file, selector, property, value }) => `${file} ${selector} { ${property}: ${value} }`);
    expect(offenders).toEqual([]);
  });

  it.each(GLYPH_SIZES)('the glyph entry for $selector still names a size below the floor', (glyph) => {
    const matching = declarations.filter((declaration) =>
      isGlyph(declaration) && declaration.selector === glyph.selector && belowFloor(declaration.value));
    expect(matching).not.toEqual([]);
  });

  it.each([
    [14, 12],
    [16, 12],
    [20, 15],
  ])('--tn-font-size-xs, declared in :root, computes to %dpx -> %dpx', (rootPx, expectedPx) => {
    expect(computedPx(rootToken('--tn-font-size-xs'), rootPx)).toBe(expectedPx);
  });

  it('no --tn-font-size-* token renders below the floor at a 14px root', () => {
    const tokens = [...rootDeclarations()].filter(([token]) => token.startsWith('--tn-font-size-'));
    expect(tokens.map(([token]) => token)).toContain('--tn-font-size-xs');
    expect(tokens.filter(([, value]) => belowFloor(value) || computedPx(value, CONSUMER_ROOT_PX) === undefined))
      .toEqual([]);
  });

  it.each(ON_THE_TOKEN)('$file $selector reads --tn-font-size-xs', ({ file, selector }) => {
    const sizes = declarations
      .filter((declaration) =>
        declaration.file === file && declaration.selector === selector && declaration.property === 'font-size')
      .map((declaration) => tokenOf(declaration.value));
    expect(sizes).toEqual(['--tn-font-size-xs']);
  });
});
