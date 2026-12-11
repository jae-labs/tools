// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountImageTool } from '../src/client/tools/image-tools.ts';

function mountEditor() {
  vi.useFakeTimers();
  const controls = document.createElement('main');
  const output = document.createElement('section');
  document.body.append(controls, output);

  const drawImage = vi.fn<(...args: unknown[]) => void>();
  const pixels = {
    save() {}, restore() {}, clearRect() {}, translate() {}, rotate() {}, scale() {}, drawImage,
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(pixels as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 400, 200));
  const encode = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
    callback(new Blob(['synthetic encoder output'], { type: 'image/webp' }));
  });
  const clickDownload = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

  vi.stubGlobal('Image', class {
    naturalWidth = 800;
    naturalHeight = 400;
    onload?: () => void;
    set src(_url: string) { this.onload?.(); }
  });

  const removeListeners = mountImageTool(controls, output);

  function field<T extends HTMLElement = HTMLElement>(selector: string) {
    const node = controls.querySelector<T>(selector);
    if (!node) throw new Error('Missing editor control: ' + selector);
    return node;
  }

  return {
    controls, field, encode, drawImage, clickDownload,
    drop(file: File) {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      const zone = field('#img-dropzone');
      const dragOver = new Event('dragover', { cancelable: true });
      zone.dispatchEvent(dragOver);
      expect(dragOver.defaultPrevented).toBe(true);
      expect(zone.classList.contains('border-[#f3eb2c]')).toBe(true);
      const drop = Object.assign(new Event('drop', { cancelable: true }), { dataTransfer: transfer });
      zone.dispatchEvent(drop);
      expect(drop.defaultPrevented).toBe(true);
      expect(zone.classList.contains('border-[#f3eb2c]')).toBe(false);
    },
    cleanup() { removeListeners(); controls.remove(); output.remove(); },
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('image editor input and crop boundaries', () => {
  it('uses the dropped file name and displays its source size in MiB', async () => {
    const ui = mountEditor();
    try {
      ui.drop(new File([new Uint8Array(1572864)], 'synthetic drop.png', { type: 'image/png' }));
      expect(ui.controls.textContent).toContain('synthetic drop.png (800×400, 1.50 MiB)');
      expect(ui.field('#img-crop-readout').textContent).toBe('Crop: 800×400 @ (0, 0)');
      await vi.advanceTimersByTimeAsync(100);
      expect(ui.encode).toHaveBeenCalledTimes(1);
    } finally { ui.cleanup(); }
  });

  it.each([
    { handle: 'sw', dx: 50, x: 300, y: 0 },
    { handle: 'ne', dx: -50, x: 200, y: 100 },
    { handle: 'nw', dx: 50, x: 300, y: 100 },
  ])('anchors the opposite corner when resizing a square from $handle', async ({ handle, dx, x, y }) => {
    const ui = mountEditor();
    try {
      ui.drop(new File(['fixture'], 'synthetic crop.png', { type: 'image/png' }));
      ui.field('[data-img-aspect="1:1"]').click();
      const crop = ui.field('#img-crop-box');
      const corner = ui.field(`[data-handle="${handle}"]`);
      const pointer = (kind: string, clientX: number) =>
        new PointerEvent(kind, { bubbles: true, clientX, clientY: 0, pointerId: 1 });
      corner.dispatchEvent(pointer('pointerdown', 100));
      crop.dispatchEvent(pointer('pointermove', 100 + dx));
      crop.dispatchEvent(pointer('pointerup', 100 + dx));

      expect(ui.field('#img-crop-readout').textContent).toBe(`Crop: 300×300 @ (${x}, ${y})`);
      expect(ui.field<HTMLInputElement>('#img-out-w').value).toBe('300');
      expect(ui.field<HTMLInputElement>('#img-out-h').value).toBe('300');
      await vi.advanceTimersByTimeAsync(100);
      expect(ui.drawImage).toHaveBeenLastCalledWith(expect.anything(), x, y, 300, 300, 0, 0, 300, 300);
    } finally { ui.cleanup(); }
  });

  it('does not present a download when the encoder cannot produce a file', async () => {
    const ui = mountEditor();
    try {
      ui.encode.mockImplementation((callback) => callback(null));
      ui.drop(new File(['fixture'], 'synthetic crop.png', { type: 'image/png' }));
      await vi.advanceTimersByTimeAsync(100);
      ui.field('#img-download-btn').click();
      await vi.advanceTimersByTimeAsync(1000);

      expect(ui.encode).toHaveBeenCalledTimes(2);
      expect(ui.clickDownload).not.toHaveBeenCalled();
      expect(ui.field('#img-out-size').textContent).toBe('Calculating...');
    } finally { ui.cleanup(); }
  });
});
