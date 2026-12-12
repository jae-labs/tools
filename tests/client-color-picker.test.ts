// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { beforeEach, expect, it, vi } from 'vitest';
import { edit, field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

useOfflineWorkspace();
beforeEach(() => openTool('#ascii'));

it('uses a bounded color-pad drag and stops changing the selection on cancel', () => {
  openTool('#color');
  edit('#tool-primary-input', '#FF0000');
  const pad = field('#color-sv-pad');
  const bounds = vi.spyOn(pad, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 20, 100, 100));
  const pointer = (type: string, clientX: number, clientY: number) => {
    pad.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX, clientY }));
  };

  pointer('pointerdown', 60, 70);
  expect(field('#color-out-hex').textContent).toBe('#804040');
  expect(field('#color-sv-thumb').style.left).toBe('50%');

  pointer('pointermove', 200, 220);
  expect(field('#color-out-hex').textContent).toBe('#000000');
  expect(field('#color-sv-thumb').style.top).toBe('100%');

  pointer('pointercancel', 200, 220);
  pointer('pointermove', 110, 20);
  expect(field('#color-out-hex').textContent).toBe('#000000');

  pointer('pointerdown', 110, 20);
  pointer('pointerup', 110, 20);
  pointer('pointermove', 10, 20);
  expect(field('#color-out-hex').textContent).toBe('#FF0000');
  bounds.mockRestore();
});

it('does not show a large-text pass when black-on-gray contrast only rounds up to 3', () => {
  openTool('#color');
  edit('#tool-primary-input', '#595959');
  expect(field('#color-contrast-black').textContent).toBe('Aa #000 · 2.99:1 Fail');

  edit('#tool-primary-input', '#5A5A5A');
  expect(field('#color-contrast-black').textContent).toBe('Aa #000 · 3.04:1 AA+');
});

it('preserves transparency when the native picker changes only RGB', () => {
  openTool('#color');
  edit('#color-alpha-slider', '40');
  edit('#color-native-input', '#112233');

  expect(field('#color-out-hex').textContent).toBe('#11223366');
  expect(field('#color-out-rgb').textContent).toBe('rgba(17, 34, 51, 0.4)');
  expect(field<HTMLInputElement>('#color-in-a').value).toBe('40');
  expect(field('#color-alpha-val').textContent).toBe('40%');
});

it('updates the chosen color from the eyedropper and leaves it intact when the next pick is canceled', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(window, 'EyeDropper');
  const pick = vi.fn<() => Promise<{ sRGBHex: string }>>()
    .mockResolvedValueOnce({ sRGBHex: '#663399' })
    .mockRejectedValueOnce(new DOMException('Selection canceled', 'AbortError'));
  Object.defineProperty(window, 'EyeDropper', {
    configurable: true,
    value: class { open = pick; },
  });
  try {
    openTool('#color');
    field('#color-eyedropper-btn').click();
    await Promise.resolve();
    expect(field('#color-out-hex').textContent).toBe('#663399');
    expect(field('#color-out-rgb').textContent).toBe('rgb(102, 51, 153)');

    field('#color-eyedropper-btn').click();
    await Promise.resolve();
    expect(pick).toHaveBeenCalledTimes(2);
    expect(field('#color-out-hex').textContent).toBe('#663399');
  } finally {
    if (descriptor) Object.defineProperty(window, 'EyeDropper', descriptor);
    else Reflect.deleteProperty(window, 'EyeDropper');
  }
});
