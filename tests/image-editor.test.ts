import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountImageTool } from '../src/client/tools/image-tools.ts';

type EncoderOptions = { type: string; quality?: number; width: number; height: number };

function editor() {
  const elements = new Map<string, Control>();
  const nativeWindow = new EventTarget();
  const encoded = vi.fn<(options: EncoderOptions) => void>();
  const downloads = vi.fn<(filename: string, url: string) => void>();
  const pixels = {
    save: vi.fn(), restore: vi.fn(), clearRect: vi.fn(), translate: vi.fn(),
    rotate: vi.fn(), scale: vi.fn(), drawImage: vi.fn(), fillStyle: '',
    fillRect: vi.fn(() => pixels.fillStyle),
  };

  class Control extends EventTarget {
    textContent = '';
    value = '';
    checked = false;
    disabled = false;
    files: File[] = [];
    dataset: Record<string, string> = {};
    style = { setProperty: vi.fn() };
    width = 0;
    height = 0;
    private pointerCapture = new Set<number>();
    setPointerCapture(id: number) { this.pointerCapture.add(id); }
    releasePointerCapture(id: number) { this.pointerCapture.delete(id); }
    hasPointerCapture(id: number) { return this.pointerCapture.has(id); }
    getBoundingClientRect() { return { width: this.width / 2, height: this.height / 2 }; }
    getContext() { return pixels; }
    toBlob(callback: (blob: Blob) => void, type: string, quality?: number) {
      encoded({ type, quality, width: this.width, height: this.height });
      callback(new Blob(['synthetic encoder output'], { type }));
    }
    fire(type: string) { this.dispatchEvent(new Event(type)); }
  }

  let markup = '';
  const controls = {
    get innerHTML() { return markup; },
    set innerHTML(html: string) {
      markup = html;
      elements.clear();
      for (const [tag, id] of html.matchAll(/<[^<>]+\bid="([^"]+)"[^<>]*>/g)) {
        const node = new Control();
        node.value = tag.match(/\bvalue="([^"]*)"/)?.[1] ?? '';
        node.checked = /\bchecked\b/.test(tag);
        elements.set(id!, node);
      }
    },
    querySelectorAll(selector: string) {
      const attr = selector.slice(1, -1);
      const key = attr.slice(5).replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
      return [...markup.matchAll(new RegExp(attr + '="([^"]+)"', 'g'))].map(([, value]) => {
        const token = attr + '=' + value;
        const node = elements.get(token) ?? new Control();
        node.dataset[key] = value!;
        elements.set(token, node);
        return node;
      });
    },
  };
  const output = { innerHTML: '' };
  const revoke = vi.spyOn(URL, 'revokeObjectURL');

  vi.stubGlobal('window', nativeWindow);
  vi.stubGlobal('document', {
    getElementById: (id: string) => elements.get(id) ?? null,
    createElement(tag: string) {
      if (tag === 'canvas') return new Control();
      if (tag === 'a') return {
        href: '', download: '', remove() {},
        click() { downloads(this.download, this.href); },
      };
      throw new Error('Unexpected image editor element: ' + tag);
    },
    body: { appendChild() {} },
  });

  // Simulate the browser decoder and canvas, not the editor's decisions.
  let failDecode = false;
  vi.stubGlobal('Image', class {
    naturalWidth = 800;
    naturalHeight = 400;
    onload?: () => void;
    onerror?: () => void;
    set src(_url: string) { (failDecode ? this.onerror : this.onload)?.(); }
  });

  const cleanup = mountImageTool(controls as unknown as HTMLElement, output as HTMLElement);
  function field(id: string) {
    const node = elements.get('img-' + id);
    if (!node) throw new Error('Image control not present: ' + id);
    return node;
  }
  return {
    field, output, pixels, encoded, downloads, revoke, cleanup,
    select(value: string, attr: string) {
      const node = controls.querySelectorAll('[data-img-' + attr + ']')
        .find((button) => Object.values(button.dataset).includes(value));
      if (!node) throw new Error('Image option not present: ' + value);
      node.fire('click');
    },
    input(name: string, value: string) {
      const node = field(name);
      node.value = value;
      node.fire('input');
    },
    file(file: File, replace = false, decoderRejects = false) {
      failDecode = decoderRejects;
      const node = field(replace ? 'replace-input' : 'file-input');
      node.files = [file];
      node.fire('change');
    },
    pointer(type: string, clientX: number, clientY: number, handle?: string) {
      const node = field('crop-box');
      const event = Object.assign(new Event(type, { cancelable: true }), { clientX, clientY, pointerId: 1 });
      node.dataset.handle = handle ?? '';
      if (!handle) delete node.dataset.handle;
      node.dispatchEvent(event);
    },
    paste(file: File) {
      const paste = new Event('paste');
      Object.defineProperty(paste, 'clipboardData', { value: {
        items: [
          { type: 'text/plain', getAsFile: () => { throw new Error('Text is not image input'); } },
          { type: file.type, getAsFile: () => file },
        ],
      } });
      nativeWindow.dispatchEvent(paste);
    },
  };
}

const sample = new File([new Uint8Array(2048)], 'garden.fixture.png', { type: 'image/png' });

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('image editor canvas contract', () => {
  it('exports the chosen crop, dimensions, format, quality and matte together', async () => {
    vi.useFakeTimers();
    const ui = editor();
    try {
      ui.file(sample);
      expect(ui.field('crop-readout').textContent).toBe('Crop: 800×400 @ (0, 0)');

      ui.select('1:1', 'aspect');
      expect(ui.field('crop-readout').textContent).toBe('Crop: 400×400 @ (200, 0)');
      ui.input('out-w', '150');
      expect(ui.field('out-h').value).toBe('150');
      ui.field('lock-aspect').checked = false;
      ui.field('lock-aspect').fire('change');
      ui.input('out-h', '120');
      expect(ui.field('out-w').value).toBe('150');

      ui.select('image/jpeg', 'format');
      ui.input('quality-slider', '74');
      ui.input('jpeg-bg', '#454545');
      await vi.advanceTimersByTimeAsync(100);

      expect(ui.field('quality-label').textContent).toBe('74%');
      expect(ui.pixels.fillRect).toHaveBeenLastCalledWith(0, 0, 150, 120);
      expect(ui.pixels.fillRect).toHaveLastReturnedWith('#454545');
      expect(ui.pixels.drawImage).toHaveBeenLastCalledWith(expect.anything(), 200, 0, 400, 400, 0, 0, 150, 120);
      expect(ui.encoded).toHaveBeenCalledExactlyOnceWith({ type: 'image/jpeg', quality: 0.74, width: 150, height: 120 });
      expect(ui.field('out-size').textContent).toBe('24 B');

      ui.field('download-btn').fire('click');
      expect(ui.downloads).toHaveBeenCalledExactlyOnceWith('garden.fixture-150x120.jpg', expect.stringMatching(/^blob:/));
      const [, url] = ui.downloads.mock.calls[0]!;
      await vi.advanceTimersByTimeAsync(1000);
      expect(ui.revoke).toHaveBeenCalledWith(url);
    } finally { ui.cleanup(); }
  });

  it('rotates and flips a pasted image, scales it, then restores its original export shape', async () => {
    vi.useFakeTimers();
    const ui = editor();
    try {
      ui.paste(sample);
      ui.field('rot-btn').fire('click');
      expect(ui.field('crop-readout').textContent).toBe('Crop: 400×800 @ (0, 0)');
      ui.field('fliph-btn').fire('click');
      ui.field('flipv-btn').fire('click');
      expect(ui.pixels.rotate).toHaveBeenLastCalledWith(Math.PI / 2);
      expect(ui.pixels.scale).toHaveBeenLastCalledWith(-1, -1);
      ui.select('50', 'scale');
      await vi.advanceTimersByTimeAsync(100);
      expect(ui.encoded).toHaveBeenLastCalledWith({ type: 'image/webp', quality: 0.85, width: 200, height: 400 });

      ui.field('reset-btn').fire('click');
      await vi.advanceTimersByTimeAsync(100);
      expect(ui.pixels.rotate).toHaveBeenLastCalledWith(0);
      expect(ui.pixels.scale).toHaveBeenLastCalledWith(1, 1);
      expect(ui.encoded).toHaveBeenLastCalledWith({ type: 'image/webp', quality: 0.85, width: 800, height: 400 });
    } finally { ui.cleanup(); }
  });

  it('moves a resized crop inside the image and sends lossless PNG without a quality setting', async () => {
    vi.useFakeTimers();
    const ui = editor();
    try {
      ui.file(sample);
      // The preview is displayed at half the image's native dimensions.
      ui.pointer('pointerdown', 400, 200, 'se');
      ui.pointer('pointermove', 300, 150);
      ui.pointer('pointerup', 300, 150);
      expect(ui.field('crop-readout').textContent).toBe('Crop: 600×300 @ (0, 0)');

      ui.pointer('pointerdown', 0, 0);
      ui.pointer('pointermove', 200, 150);
      ui.pointer('pointercancel', 200, 150);
      ui.pointer('pointermove', -40, -40);
      expect(ui.field('crop-readout').textContent).toBe('Crop: 600×300 @ (200, 100)');
      expect(ui.field('crop-box').hasPointerCapture(1)).toBe(false);

      ui.select('image/png', 'format');
      await vi.advanceTimersByTimeAsync(100);
      expect(ui.encoded).toHaveBeenLastCalledWith({
        type: 'image/png', quality: undefined, width: 600, height: 300,
      });
      expect(ui.pixels.drawImage).toHaveBeenLastCalledWith(expect.anything(), 200, 100, 600, 300, 0, 0, 600, 300);
      expect(ui.pixels.fillRect).not.toHaveBeenCalled();
    } finally { ui.cleanup(); }
  });

  it('rejects invalid files and decoder failures, and stops listening when unmounted', async () => {
    vi.useFakeTimers();
    const ui = editor();
    try {
      ui.file(new File(['not an image'], 'sample.txt', { type: 'text/plain' }));
      expect(ui.output.innerHTML).toContain('Please select a valid image file');
      expect(ui.revoke).not.toHaveBeenCalled();

      ui.file(sample, false, true);
      expect(ui.output.innerHTML).toContain('Failed to decode the selected image');
      expect(ui.revoke).toHaveBeenCalledTimes(1);

      ui.file(sample);
      expect(ui.output.innerHTML).toBe('');
      ui.file(sample, true, true);
      expect(ui.output.innerHTML).toContain('Failed to decode the selected image');
      expect(ui.revoke).toHaveBeenCalledTimes(3);
    } finally { ui.cleanup(); }

    ui.paste(sample);
    await vi.advanceTimersByTimeAsync(100);
    expect(ui.revoke).toHaveBeenCalledTimes(3);
    expect(ui.encoded).not.toHaveBeenCalled();
  });
});
