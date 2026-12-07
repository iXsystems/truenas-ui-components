import { Clipboard } from '@angular/cdk/clipboard';
import { applicationConfig } from '@storybook/angular';
import type { Meta, StoryObj } from '@storybook/angular';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { loadHarnessDoc } from '../../.storybook/harness-docs-loader';
import { TnCopyButtonComponent } from '../lib/copy-button/copy-button.component';
import { tnIconMarker } from '../lib/icon/icon-marker';

tnIconMarker('content-copy', 'mdi');
tnIconMarker('check', 'mdi');

const harnessDoc = loadHarnessDoc('copy-button');

/** A clipboard whose result is fixed, so a story's play function does not depend on the browser's. */
function clipboardThatReturns(result: boolean) {
  return applicationConfig({ providers: [{ provide: Clipboard, useValue: { copy: () => result } }] });
}

const meta: Meta<TnCopyButtonComponent> = {
  title: 'Components/Copy Button',
  component: TnCopyButtonComponent,
  tags: ['autodocs'],
  argTypes: {
    text: {
      control: 'text',
      description: 'The text a click copies',
    },
    ariaLabel: {
      control: 'text',
      description: 'Accessible name of the button; say what it copies',
    },
    size: {
      control: 'select',
      options: ['xs', 'sm', 'md', 'lg', 'xl'],
      description: 'Icon size. Every size keeps the target at least 24 by 24 CSS pixels',
    },
    testId: {
      control: 'text',
      description: 'Test-id base; the button renders `button-<testId>`',
    },
    copied: {
      action: 'copied',
      description: 'Emits `true` or `false` for each copy attempt. The component announces nothing itself',
    },
  },
  args: {
    copied: fn(),
  },
};

export default meta;
type Story = StoryObj<TnCopyButtonComponent>;

export const Default: Story = {
  args: {
    text: '2027-03-14',
    ariaLabel: 'Copy expiration date',
    testId: 'copy-expiration',
  },
  render: (args) => ({
    props: args,
    template: `
      <span style="display: inline-flex; align-items: center; gap: 4px;">
        Expires {{ text }}
        <tn-copy-button [text]="text" [ariaLabel]="ariaLabel" [testId]="testId" [size]="size" (copied)="copied($event)" />
      </span>
    `,
  }),
};

export const SuccessfulCopy: Story = {
  decorators: [clipboardThatReturns(true)],
  args: {
    text: '2027-03-14',
    ariaLabel: 'Copy expiration date',
  },
  parameters: {
    docs: {
      description: {
        story: 'After a successful copy the icon is a check for about two seconds, then the copy icon again.',
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Copy expiration date' }));

    await expect(args.copied).toHaveBeenCalledWith(true);
    await expect(canvasElement.querySelector('tn-icon')?.getAttribute('name')).toBe('mdi-check');
    await waitFor(
      () => expect(canvasElement.querySelector('tn-icon')?.getAttribute('name')).toBe('mdi-content-copy'),
      { timeout: 3000 },
    );
  },
};

export const FailedCopy: Story = {
  decorators: [clipboardThatReturns(false)],
  args: {
    text: '2027-03-14',
    ariaLabel: 'Copy expiration date',
  },
  parameters: {
    docs: {
      description: {
        story: 'A failed copy leaves the copy icon in place and emits `false`; the app says so in its own words.',
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Copy expiration date' }));

    await expect(args.copied).toHaveBeenCalledWith(false);
    await expect(canvasElement.querySelector('tn-icon')?.getAttribute('name')).toBe('mdi-content-copy');
  },
};

export const Sizes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 16px; align-items: center;">
        <tn-copy-button text="xs" size="xs" ariaLabel="Copy extra small" />
        <tn-copy-button text="sm" size="sm" ariaLabel="Copy small" />
        <tn-copy-button text="md" size="md" ariaLabel="Copy medium" />
        <tn-copy-button text="lg" size="lg" ariaLabel="Copy large" />
        <tn-copy-button text="xl" size="xl" ariaLabel="Copy extra large" />
      </div>
    `,
  }),
};

export const ComponentHarness: Story = {
  tags: ['!dev'],
  parameters: {
    docs: {
      canvas: {
        hidden: true,
        sourceState: 'none'
      },
      description: {
        story: harnessDoc || ''
      }
    },
    controls: { disable: true },
    layout: 'fullscreen'
  },
  render: () => ({ template: '' })
};
