import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SpeedTestController,
  type SpeedTargetNode,
  type SpeedTestSnapshot,
  type StartTestOptions,
} from '../src/client/speedtest/engine.ts';

const target: SpeedTargetNode = {
  regionId: 'us-east-1',
  label: 'East',
  shortCode: 'EAST',
  endpointUrl: 'https://east.example.test',
  isLocalFallback: false,
};

function start(controller: SpeedTestController, options: Partial<StartTestOptions> = {}) {
  const updates: SpeedTestSnapshot[] = [];
  const onComplete = vi.fn<StartTestOptions['onComplete']>();
  controller.start({
    targets: [target],
    durationSec: 2,
    mode: 'download',
    onUpdate: (snapshot) => updates.push(snapshot),
    onComplete,
    ...options,
  });
  return { onComplete, updates };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('speed test controller', () => {
  it('reports a partial probe loss and counts streamed bytes until the download budget ends', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'performance', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    vi.stubGlobal('fetch', vi.fn(async (input: string, init?: RequestInit) => {
      const url = new URL(input);
      if (url.pathname === '/api/ping') {
        const sequence = url.searchParams.get('seq');
        await new Promise((resolve) => setTimeout(resolve, sequence === '0' ? 20 : 10));
        return new Response(null, { status: sequence === '1' ? 503 : 200 });
      }
      expect(url.pathname).toBe('/api/download');
      return new Response(new ReadableStream<Uint8Array>({
        start(stream) {
          stream.enqueue(new Uint8Array(100_000));
          init?.signal?.addEventListener('abort', () => stream.close(), { once: true });
        },
      }));
    }));
    const controller = new SpeedTestController();
    const { updates, onComplete } = start(controller);

    expect(controller.isRunning()).toBe(true);
    await vi.advanceTimersByTimeAsync(2000);

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].nodes).toMatchObject([{
      status: 'completed',
      probesSent: 8,
      probesLost: 1,
      packetLossPct: 12.5,
      latencyMinMs: 10,
      latencyMaxMs: 20,
      downloadBytes: 400_000,
      uploadBytes: 0,
    }]);
    expect(updates.at(-1)).toMatchObject({
      running: false,
      phase: 'completed',
      aggregate: { packetLossPct: 12.5, downloadAvgMbps: 1.68 },
    });
    expect(updates.at(-1)?.timeline.some((point) => point.downloadMbps > 0)).toBe(true);
    expect(updates[0].nodes[0].status).toBe('probing');
    expect(controller.isRunning()).toBe(false);
  });

  it('marks a node unreachable without starting transfers when all probes fail', async () => {
    const fetch = vi.fn(async () => new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', fetch);
    const { updates, onComplete } = start(new SpeedTestController(), { mode: 'auto' });

    await vi.waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));

    expect(fetch).toHaveBeenCalledTimes(9);
    expect(onComplete.mock.calls[0][0].nodes).toMatchObject([{
      status: 'error',
      errorMessage: 'Endpoint unreachable',
      probesSent: 8,
      probesLost: 8,
      latencyAvgMs: null,
    }]);
    expect(updates.at(-1)?.aggregate).toMatchObject({ avgLatencyMs: null, packetLossPct: 100 });
  });

  it('aborts an in-flight probe when stopped and reports the run stopped once', async () => {
    const fetch = vi.fn((_input: string, options: RequestInit) => (
      new Promise<Response>((_resolve, reject) => {
        options.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      })
    ));
    vi.stubGlobal('fetch', fetch);
    const controller = new SpeedTestController();
    const { updates, onComplete } = start(controller);

    controller.stop();
    controller.stop();
    await vi.waitFor(() => expect(onComplete).toHaveBeenCalledTimes(1));

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][1].signal?.aborted).toBe(true);
    expect(onComplete.mock.calls[0][0].nodes).toMatchObject([{ status: 'stopped', probesSent: 0 }]);
    expect(updates.at(-1)).toMatchObject({ running: false, phase: 'stopped' });
  });
});
