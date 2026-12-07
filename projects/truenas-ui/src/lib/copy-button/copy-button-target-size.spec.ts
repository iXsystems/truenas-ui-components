import { readFileSync } from 'fs';
import { join } from 'path';
import { scssRules } from '../a11y/scss-testing';
import type { IconSize } from '../icon/icon.component';

/**
 * The copy button's target is the inner `tn-icon-button`: its icon plus that
 * button's padding on each side. jsdom does no layout, so this reads the two
 * numbers it is made of from the stylesheets and checks the sum is at least
 * 24 by 24 CSS pixels (WCAG 2.2 target size, minimum) at every size offered.
 */
const ICON_BUTTON_SCSS = join(__dirname, '../icon-button/icon-button.component.scss');
const THEMES_CSS = join(__dirname, '../../styles/themes.css');
const SIZES: IconSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];
const MINIMUM_PX = 24;

function pixels(value: string | undefined, what: string): number {
  const match = /^(\d+(?:\.\d+)?)px$/.exec(value?.trim() ?? '');
  if (!match) {
    throw new Error(`${what} is ${String(value)}, not a single px length`);
  }
  return Number(match[1]);
}

describe('tn-copy-button target size', () => {
  const button = scssRules(readFileSync(ICON_BUTTON_SCSS, 'utf8'), ICON_BUTTON_SCSS)
    .find((rule) => rule.selector === '.tn-icon-button');
  const padding = pixels(button?.declarations.get('padding'), '.tn-icon-button padding');
  const themes = readFileSync(THEMES_CSS, 'utf8');

  it.each(SIZES)('is at least 24 by 24 CSS pixels at size %s', (size) => {
    const declared = new RegExp(`--tn-icon-${size}:\\s*([^;]+);`).exec(themes)?.[1];
    const icon = pixels(declared, `--tn-icon-${size}`);

    expect(icon + 2 * padding).toBeGreaterThanOrEqual(MINIMUM_PX);
  });
});
