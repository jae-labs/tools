// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"enableJavaScriptEvaluation":false,"disableJavaScriptFileLoading":true,"enableCSSFileLoading":false,"enableImageFileLoading":false,"enableIframePageLoading":false}}
import { expect, it, vi } from 'vitest';
import type { NodeMetrics, SpeedTestController, SpeedTestSnapshot } from '../src/client/speedtest/engine.ts';
import { field, openTool, useOfflineWorkspace } from './support/offline-workspace.ts';

type PresentationCallbacks = Pick<
  Parameters<SpeedTestController['start']>[0], 'onUpdate' | 'onComplete'
>;

// Replace the producer completely: only canned results get sent to the presentation layer.
const fixture = vi.hoisted(() => ({
  running: false,
  callbacks: undefined as PresentationCallbacks | undefined,
  toggle: undefined as ((region: 'eu-central-1') => void) | undefined,
  dispose: vi.fn(),
  stop: vi.fn(),
}));
vi.mock('../src/client/speedtest/engine.ts', () => ({
  SpeedTestController: class {
    isRunning() { return fixture.running; }
    start(callbacks: PresentationCallbacks) {
      fixture.callbacks = callbacks;
      fixture.running = true;
    }
    stop() {
      fixture.running = false;
      fixture.stop();
    }
  },
}));
vi.mock('../src/client/scene/SpeedTopology3D.ts', () => ({
  SpeedTopology3D: class {
    constructor(_element: Element, _regions: unknown, actions: { onToggleRegion: typeof fixture.toggle }) {
      fixture.toggle = actions.onToggleRegion;
    }
    updateNodeState() {}
    dispose() { fixture.dispose(); }
  },
}));
vi.mock('../src/shared/regions.ts', async (importOriginal) => {
  const regions = await importOriginal<typeof import('../src/shared/regions.ts')>();
  return {
    ...regions,
    resolveRegionNodes: () => regions.REGION_DEFINITIONS.map((region) => ({
      ...region, url: '/unused-test-fixture', isCurrentHost: false,
    })),
  };
});

useOfflineWorkspace();

const result: NodeMetrics = {
  regionId: 'eu-central-1', label: 'Synthetic region', shortCode: 'TST',
  endpointUrl: '/unused-test-fixture', isLocalFallback: false, status: 'completed',
  latencyMinMs: 16, latencyAvgMs: 20, latencyMaxMs: 24,
  jitterMinMs: 1, jitterMs: 2, jitterMaxMs: 3,
  probesSent: 8, probesLost: 1, packetLossPct: 12.5,
  downloadCurrentMbps: 36.5, downloadMinMbps: 20, downloadAvgMbps: 30,
  downloadPeakMbps: 40, downloadBytes: 1200,
  uploadCurrentMbps: 12, uploadMinMbps: 5, uploadAvgMbps: 10,
  uploadPeakMbps: 15, uploadBytes: 848, errorMessage: null,
};

it('renders completed and failed measurements, preserves live values, and clears the old report on retry', () => {
  class DisallowedTransport {
    constructor() { throw new Error('No transport is permitted in a presentation test'); }
  }
  vi.stubGlobal('WebSocket', DisallowedTransport);
  vi.stubGlobal('XMLHttpRequest', DisallowedTransport);
  openTool('#bandwidth');
  const start = field<HTMLButtonElement>('#sp-start-btn');
  const stop = field<HTMLButtonElement>('#sp-stop-btn');
  const report = field('#sp-report-section');
  expect(start.disabled).toBe(false);
  expect(stop.disabled).toBe(true);
  expect(report.classList.contains('hidden')).toBe(true);
  fixture.toggle?.('eu-central-1');
  expect(start.disabled).toBe(true);
  field('#sp-select-all').click();
  expect(start.disabled).toBe(false);
  expect(field('#sp-select-all').textContent).toBe('ONLY FRA');
  field('#sp-select-all').click();

  field('[data-speed-mode="download"]').click();
  field('[data-speed-dur="10"]').click();
  start.click();
  const callbacks = fixture.callbacks;
  expect(callbacks).toBeDefined();
  if (!callbacks) throw new Error('Offline provider callbacks were not registered');
  expect(start.disabled).toBe(true);
  expect(stop.disabled).toBe(false);

  const snap: SpeedTestSnapshot = {
    running: true, phase: 'downloading', elapsedSec: 4, configuredDurationSec: 10,
    nodes: [result],
    aggregate: {
      avgLatencyMs: 20, jitterMs: 2, packetLossPct: 12.5,
      downloadCurrentMbps: 36.5, downloadAvgMbps: 30,
      uploadCurrentMbps: 12, uploadAvgMbps: 10,
    },
    timeline: [],
  };
  callbacks.onUpdate(snap);
  expect(field('#sp-timer').textContent).toBe('00:04 / 00:10');
  expect(Number.parseFloat(field('#sp-progress').style.width)).toBe(40);
  expect(field('#sp-dl').textContent).toBe('36.50 Mbps');
  expect(field('#sp-ul').textContent).toBe('10.00 Mbps');
  expect(field('#sp-loss').textContent).toBe('12.5%');
  expect(field('#sp-phase').textContent).toBe('DOWNLOADING');

  const failed: NodeMetrics = {
    ...result,
    regionId: 'eu-west-3', shortCode: 'ERR', status: 'error',
    latencyMinMs: null, latencyAvgMs: null, latencyMaxMs: null,
    jitterMinMs: null, jitterMs: null, jitterMaxMs: null,
    probesSent: 8, probesLost: 8, packetLossPct: 100,
    downloadCurrentMbps: 0, downloadMinMbps: 0, downloadAvgMbps: 0, downloadPeakMbps: 0, downloadBytes: 0,
    uploadCurrentMbps: 0, uploadMinMbps: 0, uploadAvgMbps: 0, uploadPeakMbps: 0, uploadBytes: 0,
    errorMessage: 'Measurement unavailable',
  };
  fixture.running = false;
  callbacks.onUpdate({ ...snap, running: false, phase: 'completed', elapsedSec: 10, nodes: [result, failed] });
  callbacks.onComplete({ nodes: [result, failed] });
  expect(field('#sp-phase').textContent).toBe('COMPLETED');
  expect(field('#sp-dl').textContent).toBe('30.00 Mbps');
  expect(Number.parseFloat(field('#sp-progress').style.width)).toBe(100);
  expect(report.classList.contains('hidden')).toBe(false);
  const rows = [...report.querySelectorAll('tbody tr')].map((row) =>
    [...row.children].map((cell) => cell.textContent),
  );
  expect(rows[0]).toEqual([
    'TST eu-central-1', '16.0 / 24.0 / 20.0 ms', '1.0 / 3.0 / 2.0 ms',
    '12.5% (1/8)', '20.00 / 40.00 / 30.00 Mbps', '5.00 / 15.00 / 10.00 Mbps', '2.00 KB', 'completed',
  ]);
  expect(rows[1]).toEqual([
    'ERR eu-west-3', '-- / -- / -- ms', '-- / -- / -- ms', '100.0% (8/8)',
    '-- / -- / -- Mbps', '-- / -- / -- Mbps', '0 B', 'Measurement unavailable',
  ]);

  field('[data-speed-dur="infinite"]').click();
  expect(field('#sp-timer').textContent).toBe('00:00 / ∞');
  start.click();
  expect(report.classList.contains('hidden')).toBe(true);
  const retry = fixture.callbacks;
  if (!retry) throw new Error('Offline retry callbacks were not registered');
  retry.onUpdate({ ...snap, phase: 'uploading', configuredDurationSec: null, nodes: [] });
  expect(field('#sp-timer').textContent).toBe('00:04 / ∞');
  expect(field('#sp-ul').textContent).toBe('12.00 Mbps');
  stop.click();
  expect(fixture.stop).toHaveBeenCalledTimes(1);
  retry.onUpdate({ ...snap, running: false, phase: 'stopped', configuredDurationSec: null });
  retry.onComplete({ nodes: [] });
  expect(field('#sp-phase').textContent).toBe('STOPPED');
  expect(start.disabled).toBe(false);
  expect(report.querySelectorAll('tbody tr')).toHaveLength(0);

  field('#tool-picker-back').click();
  expect(fixture.dispose).toHaveBeenCalledTimes(1);
});
