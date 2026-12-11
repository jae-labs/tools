// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { beforeEach, expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();
beforeEach(() => openTool('#ascii'));

it('works without an eyedropper and recovers from incomplete CSS input', () => {
  openTool('#color');
  expect(document.querySelector('#color-eyedropper-btn')).toBeNull();

  edit('#tool-primary-input', 'hsl(240 100% 50% / 25%)');
  expect(field('#color-out-hex').textContent).toBe('#0000FF40');
  expect(field('#color-out-rgb').textContent).toBe('rgba(0, 0, 255, 0.25)');

  edit('#tool-primary-input', 'hsl(240');
  expect(field('#color-out-hex').textContent).toBe('#0000FF40');

  edit('#tool-primary-input', '#777777');
  expect(field('#color-out-rgb').textContent).toBe('rgb(119, 119, 119)');
  expect(field('#color-hue-val').textContent).toBe('240°');
  expect(field('#color-contrast-white').textContent).toBe('Aa #FFF · 4.48:1 AA+');
  expect(field('#color-contrast-black').textContent).toBe('Aa #000 · 4.69:1 AA');
});

it('offers a local random alternative and lets users select its generated complement', () => {
  openTool('#color');
  edit('#color-alpha-slider', '25');

  // Use deterministic synthetic RGB rather than any platform entropy.
  const random = vi.spyOn(crypto, 'getRandomValues').mockImplementationOnce(
    <T extends ArrayBufferView | null>(buffer: T): T => {
      if (!(buffer instanceof Uint8Array)) throw new Error('Expected RGB output bytes');
      buffer.set([0, 255, 255]);
      return buffer;
    },
  );
  try {
    field('#color-random-btn').click();
    expect(field('#color-out-hex').textContent).toBe('#00FFFF');
    expect(field('#color-alpha-val').textContent).toBe('100%');

    const complement = field<HTMLButtonElement>('#color-harmonies button[title^="Complement"]');
    expect(complement.dataset.swatchHex).toBe('#FF0000');
    complement.click();

    expect(field<HTMLInputElement>('#tool-primary-input').value).toBe('#FF0000');
    expect(field('#color-out-rgb').textContent).toBe('rgb(255, 0, 0)');
    expect(field('#color-out-css').textContent).toContain('--color-primary: #ff0000;');
    expect(field<HTMLButtonElement>('#color-harmonies button[title^="Complement"]').dataset.swatchHex).toBe('#00FFFF');
  } finally { random.mockRestore(); }
});
