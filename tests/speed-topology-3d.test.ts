import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Vector2 } from 'three';
import type { Camera, Color, Object3D } from 'three';
import { SpeedTopology3D } from '../src/client/scene/SpeedTopology3D.js';
import type { RegionNode } from '../src/shared/regions.js';

class Element extends EventTarget {
  readonly children: Element[] = [];
  readonly style: Record<string, string> = {};
  clientWidth = 960;
  clientHeight = 480;
  textContent = '';
  className = '';
  type = '';
  constructor(readonly tag: string, readonly ownerDocument: EventTarget) { super(); }
  appendChild(child: Element) { this.children.push(child); return child; }
  append(...children: Element[]) { children.forEach((child) => this.appendChild(child)); }
  get text(): string { return this.textContent + this.children.map((child) => child.text).join(' '); }
}

let doc: EventTarget;
const releaseGPU = vi.fn();
const drawWires = vi.fn<(colors: number[]) => void>();

// Keep Three's scene, geometry, projection, controls and passes real. Only
// replace the GPU boundary, which cannot allocate buffers in the Node runner.
vi.mock('three', async () => {
  const three = await vi.importActual<typeof import('three')>('three');
  class Renderer {
    readonly domElement = new Element('canvas', doc);
    readonly clearColor = new three.Color();
    outputColorSpace = three.SRGBColorSpace;
    autoClear = true;
    private width = 1;
    private height = 1;
    private pixelRatio = 1;
    private alpha = 1;
    private target: unknown = null;
    setPixelRatio(value: number) { this.pixelRatio = value; }
    getPixelRatio() { return this.pixelRatio; }
    setSize(width: number, height: number) {
      this.width = width;
      this.height = height;
    }
    getSize(size: Vector2) { return size.set(this.width, this.height); }
    setClearColor(color: Color | number, alpha = 1) {
      this.clearColor.set(color);
      this.alpha = alpha;
    }
    getClearColor(color: Color) { return color.copy(this.clearColor); }
    setClearAlpha(alpha: number) { this.alpha = alpha; }
    getClearAlpha() { return this.alpha; }
    setRenderTarget(target: unknown) { this.target = target; }
    getRenderTarget() { return this.target; }
    clear() {}
    render(object: Object3D, camera: Camera) {
      object.updateMatrixWorld();
      camera.updateMatrixWorld();
      const colors: number[] = [];
      object.traverse((child) => {
        if (child instanceof three.Mesh && child.geometry instanceof three.TubeGeometry
          && child.material instanceof three.MeshBasicMaterial) {
          colors.push(child.material.color.getHex());
        }
      });
      if (colors.length) drawWires(colors);
    }
    dispose() { releaseGPU(); }
  }
  return { ...three, WebGLRenderer: Renderer };
});

const nodes: RegionNode[] = ([
  { id: 'us-west-1', shortCode: 'LEFT', url: null },
  { id: 'ap-southeast-1', shortCode: 'RIGHT', url: 'https://test.invalid' },
] as const).map((region) => ({
  ...region,
  appName: 'synthetic', label: region.shortCode, city: 'Example', country: 'Example',
  countryCode: 'XX', continent: 'NA', latitude: 0, longitude: 0, accent: '#000000',
  isCurrentHost: false,
}));

let container: Element;
let topology: SpeedTopology3D;
let resize: () => void;
let frame: FrameRequestCallback;
let elapsed: number;
let frameId: number;
const toggle = vi.fn();
const stopFrame = vi.fn();
const stopResize = vi.fn();
const observed = vi.fn();

function drawNextFrame() {
  elapsed += 16;
  frame(elapsed);
}

function mountedBadges() {
  return container.children[0].children.filter((child) => child.tag === 'button');
}

function assertLeftToRight() {
  const [left, right] = mountedBadges();
  for (const badge of [left, right]) {
    expect(badge.style.display).toBe('block');
    expect(parseFloat(badge.style.left)).toBeGreaterThan(0);
    expect(parseFloat(badge.style.left)).toBeLessThan(container.clientWidth);
    expect(parseFloat(badge.style.top)).toBeGreaterThan(0);
    expect(parseFloat(badge.style.top)).toBeLessThan(container.clientHeight);
  }
  expect(parseFloat(left.style.left)).toBeLessThan(parseFloat(right.style.left));
}

beforeEach(() => {
  vi.clearAllMocks();
  doc = new EventTarget();
  container = new Element('div', doc);
  elapsed = 0;
  frameId = 0;
  vi.stubGlobal('document', { createElement: (tag: string) => new Element(tag, doc) });
  vi.stubGlobal('window', { devicePixelRatio: 1 });
  vi.stubGlobal('performance', { now: () => elapsed });
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frame = callback; return ++frameId; });
  vi.stubGlobal('cancelAnimationFrame', stopFrame);
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) { resize = callback; }
    observe(element: Element) { observed(element); }
    disconnect() { stopResize(); }
  });
  topology = new SpeedTopology3D(container as unknown as HTMLElement, nodes, { onToggleRegion: toggle });
});

afterEach(() => {
  if (!releaseGPU.mock.calls.length) topology?.dispose();
  vi.unstubAllGlobals();
});

describe('speed topology visualization', () => {
  it('keeps projected region badges in view when changing to a narrow container', () => {
    drawNextFrame();
    expect(mountedBadges().map((badge) => badge.text)).toEqual([
      'LEFT us-west-1 -- ms ', 'RIGHT ap-southeast-1 -- ms ',
    ]);
    assertLeftToRight();

    container.clientWidth = 360;
    container.clientHeight = 600;
    resize();
    drawNextFrame();

    assertLeftToRight();
    mountedBadges()[1].dispatchEvent(new Event('click'));
    expect(toggle).toHaveBeenCalledExactlyOnceWith('ap-southeast-1');
  });

  it('updates measurements, direction and unavailable regions without changing unaffected badges', () => {
    const [left, right] = mountedBadges();
    topology.updateNodeState('us-west-1', { reachable: false });
    expect(left.text).toContain('UNDEPLOYED');
    expect(right.text).toContain('-- ms');

    topology.updateNodeState('us-west-1', { isLocalFallback: true });
    expect(left.text).toContain('OFFLINE');
    topology.updateNodeState('ap-southeast-1', {
      status: 'downloading', reachable: true, downloadMbps: 125.127, latencyMs: 21.24,
    });
    drawNextFrame();
    expect(right.text).toContain('21.2 ms');
    expect(right.text).toContain('↓ 125.13 Mbps');

    topology.updateNodeState('ap-southeast-1', { status: 'uploading', uploadMbps: 40 });
    drawNextFrame();
    expect(right.text).toContain('↑ 40.00 Mbps');
    expect(right.text).toContain('21.2 ms');
    topology.updateNodeState('ap-southeast-1', { status: 'probing', latencyMs: null });
    drawNextFrame();
    expect(right.text).toContain('PROBING...');
    expect(right.text).not.toContain('21.2 ms');
    expect(left.text).toContain('OFFLINE');
  });

  it('distinguishes an errored region from selection and restores its selected view on recovery', () => {
    const [, right] = mountedBadges();
    drawNextFrame();
    const idleWires = drawWires.mock.lastCall?.[0];
    expect(idleWires).toBeDefined();

    topology.updateNodeState('ap-southeast-1', { selected: true });
    drawNextFrame();
    expect(right.className).toContain('border-[#f3eb2c]/80');
    const selectedWires = drawWires.mock.lastCall?.[0];
    expect(selectedWires).toContain(0xf3eb2c);

    topology.updateNodeState('ap-southeast-1', { status: 'error', reachable: false });
    drawNextFrame();
    expect(right.text).toContain('OFFLINE');
    expect(drawWires.mock.lastCall?.[0]).toContain(0xff3b5c);

    topology.updateNodeState('ap-southeast-1', { status: 'idle', reachable: true, latencyMs: 21 });
    drawNextFrame();
    expect(right.text).toContain('21.0 ms');
    expect(right.text).not.toContain('OFFLINE');
    expect(drawWires.mock.lastCall?.[0]).toEqual(selectedWires);

    topology.updateNodeState('ap-southeast-1', { selected: false });
    drawNextFrame();
    expect(right.className).not.toContain('border-[#f3eb2c]/80');
    expect(drawWires.mock.lastCall?.[0]).toEqual(idleWires);
  });

  it('disconnects the viewport and stops scheduling frames when disposed', () => {
    drawNextFrame();
    expect(observed).toHaveBeenCalledExactlyOnceWith(container);
    topology.dispose();
    expect(stopResize).toHaveBeenCalledTimes(1);
    const lastScheduled = frameId;
    expect(stopFrame).toHaveBeenCalledExactlyOnceWith(lastScheduled);
    expect(releaseGPU).toHaveBeenCalledTimes(1);

    const previousPosition = mountedBadges()[0].style.left;
    container.clientWidth = 300;
    resize();
    drawNextFrame();
    expect(mountedBadges()[0].style.left).toBe(previousPosition);
    expect(frameId).toBe(lastScheduled);
  });
});
