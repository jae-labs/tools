import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SpeedTestController,
  type SpeedTargetNode,
  type SpeedTestReport,
  type SpeedTestSnapshot,
} from '../src/client/speedtest/engine.ts';

const target: SpeedTargetNode = {
  regionId: 'us-east-1',
  label: 'East',
  shortCode: 'EAST',
  endpointUrl: 'https://east.example.test',
  isLocalFallback: false,
};

function setupUpload() {
  vi.useFakeTimers({
    toFake: ['Date', 'performance', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'],
  });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null)));
  const requests: FakeUploadRequest[] = [];

  class FakeUploadRequest {
    upload = { onprogress: null as ((event: { loaded: number }) => void) | null };
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    onabort: (() => void) | null = null;
    status = 0;
    bytes = 0;
    requestHeaders = new Headers();
    open = vi.fn();
    send = (payload: Uint8Array) => {
      this.bytes = payload.byteLength;
      requests.push(this);
    };
    setRequestHeader = (name: string, value: string) => this.requestHeaders.set(name, value);
    abort = vi.fn(() => this.onabort?.());

    complete(status: number) {
      this.status = status;
      this.onload?.();
    }
  }

  vi.stubGlobal('XMLHttpRequest', FakeUploadRequest);
  const controller = new SpeedTestController();
  const updates: SpeedTestSnapshot[] = [];
  const onComplete = vi.fn<(report: SpeedTestReport) => void>();
  controller.start({
    targets: [target],
    durationSec: 2,
    mode: 'upload',
    onUpdate: (snapshot) => updates.push(snapshot),
    onComplete,
  });

  return { requests, updates, onComplete };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('speed test uploads', () => {
  it('counts cumulative progress once and aborts unfinished transfers at the time limit', async () => {
    const { requests, updates, onComplete } = setupUpload();
    await vi.advanceTimersByTimeAsync(1);

    const sent = [...requests];
    expect(sent.length).toBeGreaterThan(0);
    for (const request of sent) {
      expect(request.open).toHaveBeenCalledWith(
        'POST', expect.stringMatching(/^https:\/\/east[.]example[.]test\/api\/upload[?]/), true,
      );
      expect(request.requestHeaders.get('Content-Type')).toBe('text/plain');
      const partial = request.bytes / 2;
      request.upload.onprogress?.({ loaded: partial });
      request.upload.onprogress?.({ loaded: partial });
    }
    await vi.advanceTimersByTimeAsync(199);
    expect(updates.at(-1)?.nodes[0]).toMatchObject({
      status: 'uploading',
      uploadBytes: sent.reduce((sum, request) => sum + request.bytes / 2, 0),
    });
    expect(updates.at(-1)?.aggregate.uploadCurrentMbps).toBeGreaterThan(0);

    for (const request of sent) request.complete(200);
    await vi.advanceTimersByTimeAsync(1);
    const unfinished = requests.slice(sent.length);
    expect(unfinished).toHaveLength(sent.length);

    await vi.advanceTimersByTimeAsync(1799);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].nodes).toMatchObject([{
      status: 'completed',
      uploadBytes: sent.reduce((sum, request) => sum + request.bytes, 0),
      downloadBytes: 0,
    }]);
    expect(updates.at(-1)?.aggregate.uploadCurrentMbps).toBe(0);
    for (const request of unfinished) expect(request.abort).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['HTTP rejection', 'HTTP 503 on upload'],
    ['transport error', 'Upload stream failed'],
  ])('reports %s without counting an incomplete upload', async (failure, message) => {
    const { requests, onComplete } = setupUpload();
    await vi.advanceTimersByTimeAsync(1);

    expect(requests.length).toBeGreaterThan(0);
    for (const request of [...requests]) {
      if (failure === 'HTTP rejection') request.complete(503);
      else request.onerror?.();
    }
    await vi.advanceTimersByTimeAsync(1);

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].nodes).toMatchObject([{
      status: 'error',
      errorMessage: message,
      uploadBytes: 0,
    }]);
  });
});
