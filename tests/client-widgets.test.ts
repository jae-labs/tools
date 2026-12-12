import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderThroughputChart } from '../src/client/lib/chart.ts';
import {
  formatBytes, formatDuration, formatMbpsNumber, formatMbpsTriple, formatMsTriple,
} from '../src/client/lib/speed-format.ts';
import { mountPaintTool } from '../src/client/tools/calc-tools.ts';
import { apiGet, copyText, mountTabbedTool, showError, showLoading } from '../src/client/tools/ui-helpers.ts';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function panel(): HTMLElement {
  return { innerHTML: '', textContent: '' } as HTMLElement;
}

function control(dataset: Record<string, string> = {}) {
  const listeners = new Map<string, (event: { currentTarget: unknown }) => void>();
  const field: {
    dataset: Record<string, string>;
    value: string;
    checked: boolean;
    addEventListener(type: string, listener: (event: { currentTarget: unknown }) => void): void;
    fire(type: string, value?: string): void;
  } = {
    dataset,
    value: '',
    checked: false,
    addEventListener(type: string, listener: (event: { currentTarget: unknown }) => void) {
      // The widget replaces its DOM on re-render; only the current field is interactive.
      listeners.set(type, listener);
    },
    fire(type: string, value = field.value) {
      field.value = value;
      listeners.get(type)?.({ currentTarget: field });
    },
  };
  return field;
}

describe('speed result formatting', () => {
  it('distinguishes an empty measurement from a rounded measured speed or latency', () => {
    expect(formatMbpsNumber(undefined)).toBe('0.00');
    expect(formatMbpsNumber(Infinity)).toBe('0.00');
    expect(formatMbpsTriple(0, 0, 0)).toBe('-- / -- / -- Mbps');
    expect(formatMbpsTriple(0.125, 9.5, 6)).toBe('0.13 / 9.50 / 6.00 Mbps');
    expect(formatMsTriple(1, null, 2)).toBe('-- / -- / -- ms');
    expect(formatMsTriple(2.25, 4, 3.125)).toBe('2.3 / 4.0 / 3.1 ms');
  });

  it('formats binary sizes and truncates elapsed fractional seconds', () => {
    expect(formatBytes(-1)).toBe('0 B');
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1536)).toBe('1.50 KB');
    expect(formatBytes(2.5 * 1024 ** 3)).toBe('2.50 GB');
    expect(formatDuration(-5)).toBe('00:00');
    expect(formatDuration(75.9)).toBe('01:15');
  });
});

describe('throughput chart', () => {
  function chart(dpr: number, width: number, height: number) {
    const gradient = { addColorStop: vi.fn() };
    const ctx = {
      save: vi.fn(), restore: vi.fn(), scale: vi.fn(), clearRect: vi.fn(),
      measureText: vi.fn(() => ({ width: 40 })),
      beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
      fillText: vi.fn(), createLinearGradient: vi.fn(() => gradient), closePath: vi.fn(), fill: vi.fn(),
    };
    vi.stubGlobal('window', { devicePixelRatio: dpr });
    const canvas = {
      width: 0, height: 0, clientWidth: width, clientHeight: height, getContext: vi.fn(() => ctx),
    };
    return { canvas: canvas as unknown as HTMLCanvasElement, ctx, gradient };
  }

  it('does nothing when a 2D context is unavailable', () => {
    const getContext = vi.fn(() => null);
    renderThroughputChart({ getContext } as unknown as HTMLCanvasElement, []);
    expect(getContext).toHaveBeenCalledWith('2d');
  });

  it('shows a grid but no series before two samples are available', () => {
    const { canvas, ctx } = chart(0, 0, 0);
    renderThroughputChart(canvas, [{ tSec: 1, downloadMbps: 0, uploadMbps: 0 }]);
    expect([canvas.width, canvas.height]).toEqual([600, 160]);
    expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual([
      '0.00', '5.00', '10.00', '15.00', '20.00',
    ]);
    expect(ctx.fill).not.toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalledOnce();
  });

  it('renders two series and time labels using a bounded pixel ratio', () => {
    const { canvas, ctx, gradient } = chart(3, 300, 100);
    renderThroughputChart(canvas, [
      { tSec: 1, downloadMbps: 20, uploadMbps: 10 },
      { tSec: 9, downloadMbps: 30, uploadMbps: 45 },
    ]);
    expect([canvas.width, canvas.height]).toEqual([600, 200]);
    expect(ctx.scale).toHaveBeenCalledWith(2, 2);
    expect(ctx.clearRect).toHaveBeenCalledWith(0, 0, 300, 100);
    expect(ctx.fillText.mock.calls.map(([label]) => label)).toEqual([
      '0.00', '15.00', '30.00', '45.00', '60.00', '1s', '3s', '5s', '7s', '9s',
    ]);
    expect(ctx.fill).toHaveBeenCalledTimes(2);
    expect(gradient.addColorStop).toHaveBeenCalledTimes(4);
    expect(ctx.restore).toHaveBeenCalledOnce();
  });
});

describe('tool UI helpers', () => {
  it.each([true, false])('restores the clipboard button label after success=%s', async (success) => {
    vi.useFakeTimers();
    const writeText = vi.fn();
    if (success) writeText.mockResolvedValue(undefined);
    else writeText.mockRejectedValue(new Error('Clipboard unavailable'));
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const button = panel();
    await copyText('sample text', button, 'Copy');
    expect(writeText).toHaveBeenCalledWith('sample text');
    expect(button.textContent).toBe(success ? 'COPIED' : 'FAILED');
    vi.advanceTimersByTime(1500);
    expect(button.textContent).toBe('Copy');
  });

  it('renders user-facing messages as text', () => {
    const output = panel();
    showLoading(output, 'Paint & primer');
    expect(output.innerHTML).toContain('Paint &amp; primer');
    showError(output, 'Paint & primer');
    expect(output.innerHTML).toContain('[ERROR]');
    expect(output.innerHTML).toContain('Paint &amp; primer');
  });

  it('forwards cancellation and surfaces server and fallback messages without network traffic', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(Response.json({ value: 7 }))
      .mockResolvedValueOnce(Response.json({ error: 'Invalid input' }, { status: 400 }))
      .mockResolvedValueOnce(Response.json({}, { status: 503 }));
    vi.stubGlobal('fetch', fetch);
    const signal = new AbortController().signal;
    expect(await apiGet('/api/example', signal)).toEqual({ value: 7 });
    expect(fetch).toHaveBeenNthCalledWith(1, '/api/example', {
      signal, headers: { Accept: 'application/json' },
    });
    await expect(apiGet('/api/example')).rejects.toThrow('Invalid input');
    await expect(apiGet('/api/example')).rejects.toThrow('Request failed (503)');
  });

  it('marks the active tab and only cleans up when switching to another tab', () => {
    const first = control({ mergedTab: 'first' });
    const second = control({ mergedTab: 'second' });
    const tabBar = Object.assign(panel(), { querySelectorAll: () => [first, second] });
    const subControls = panel();
    const controls = Object.assign(panel(), {
      querySelector: (selector: string) => selector === '#merged-tab-bar' ? tabBar : subControls,
    });
    const output = panel();
    const cleanup = vi.fn();
    const mountFirst = vi.fn();
    const mountSecond = vi.fn();
    mountTabbedTool(controls, output, [
      { id: 'first', label: 'Paint & primer', mount: mountFirst },
      { id: 'second', label: 'Second tab', mount: mountSecond },
    ], 'unknown', cleanup);
    expect(tabBar.innerHTML).toContain('Paint &amp; primer');
    expect(tabBar.innerHTML).toMatch(/data-merged-tab="first"\s+aria-selected="true"/);
    expect(mountFirst).toHaveBeenCalledWith(subControls, output);
    first.fire('click');
    expect(cleanup).not.toHaveBeenCalled();
    output.innerHTML = 'Previous result';
    second.fire('click');
    expect(cleanup).toHaveBeenCalledOnce();
    expect(mountSecond).toHaveBeenCalledWith(subControls, output);
    expect(output.innerHTML).toBe('');
    expect(tabBar.innerHTML).toMatch(/data-merged-tab="second"\s+aria-selected="true"/);
  });
});

describe('paint calculator UI', () => {
  it('updates results after editing the finish, coats, dimensions, and room preset', () => {
    const modes = ['room', 'wall'].map(paintMode => control({ paintMode }));
    const presets = ['0', '3'].map(paintPreset => control({ paintPreset }));
    const fields = Object.fromEntries([
      'length', 'width', 'height', 'doors', 'windows', 'custom-cov', 'price',
      'unit', 'finish', 'coats', 'buffer', 'ceiling',
    ].map(key => ['paint-' + key, control()]));
    const controls = Object.assign(panel(), {
      querySelectorAll: (selector: string) => selector === '[data-paint-mode]' ? modes : presets,
    });
    vi.stubGlobal('document', {
      getElementById: (id: string) => controls.innerHTML.includes('id="' + id + '"') ? fields[id] : null,
    });
    const output = panel();
    mountPaintTool(controls, output);
    expect(controls.innerHTML).toContain('Room Width');
    expect(output.innerHTML).toContain('35.5 m²');
    expect(output.innerHTML).toContain('71.1 m² across 2 coats');
    fields['paint-price'].fire('input', '10');
    expect(output.innerHTML).toContain('€70.00');

    const ceiling = fields['paint-ceiling'];
    ceiling.checked = true;
    ceiling.fire('change');
    expect(output.innerHTML).toContain('Ceiling:');
    fields['paint-finish'].fire('change', 'custom');
    expect(controls.innerHTML).toContain('Coverage (m²/L)');
    expect(controls.innerHTML).toContain('id="paint-price"');
    fields['paint-custom-cov'].fire('input', '6');
    expect(output.innerHTML).toContain('Coverage: 6 m²/L');

    modes[1].fire('click');
    expect(controls.innerHTML).toContain('Wall Width');
    expect(controls.innerHTML).not.toContain('Room Width');
    expect(output.innerHTML).not.toContain('Ceiling:');
    presets[1].fire('click');
    fields['paint-coats'].fire('change', '1');
    fields['paint-buffer'].fire('change', '0');
    expect(output.innerHTML).toContain('9.6 m² across 1 coat');
    expect(output.innerHTML).toContain('1.60 L');
    fields['paint-unit'].fire('change', 'cm');
    expect(output.innerHTML).toContain('0.0 m² across 1 coat');
    fields['paint-length'].fire('input', '0');
    expect(output.innerHTML).toContain('0 L');
  });
});
