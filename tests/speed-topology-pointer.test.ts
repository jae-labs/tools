// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type { Camera, Scene, Vector2 } from 'three';
import { SpeedTopology3D } from '../src/client/scene/SpeedTopology3D.ts';
import type { RegionNode } from '../src/shared/regions.ts';

vi.mock('three', async () => {
  const three = await vi.importActual<typeof import('three')>('three');
  class Renderer {
    readonly domElement = document.createElement('canvas');
    readonly outputColorSpace = three.SRGBColorSpace;
    private size = new three.Vector2();
    private pixelRatio = 1;
    private color = new three.Color();
    private alpha = 1;
    private target: unknown = null;
    setPixelRatio(value: number) { this.pixelRatio = value; }
    getPixelRatio() { return this.pixelRatio; }
    setSize(width: number, height: number) { this.size.set(width, height); }
    getSize(size: Vector2) { return size.copy(this.size); }
    setClearColor(color: number, alpha = 1) { this.color.set(color); this.alpha = alpha; }
    getClearColor(color: typeof this.color) { return color.copy(this.color); }
    getClearAlpha() { return this.alpha; }
    setRenderTarget(target: unknown) { this.target = target; }
    getRenderTarget() { return this.target; }
    render(scene: Scene, camera: Camera) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
    }
    clear() {}
    dispose() {}
  }
  return { ...three, WebGLRenderer: Renderer };
});

const region: RegionNode = {
  id: 'eu-central-1', appName: 'synthetic', label: 'Synthetic region', shortCode: 'TEST',
  city: 'Example', country: 'Example', countryCode: 'XX', continent: 'EU',
  latitude: 0, longitude: 0, accent: '#000000', url: null, isCurrentHost: false,
};

let topology: SpeedTopology3D | undefined;
afterEach(() => {
  topology?.dispose();
  topology = undefined;
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

it('selects a scene badge hit but not blank space or an orbit drag', () => {
  const viewport = document.createElement('div');
  document.body.append(viewport);
  Object.defineProperties(viewport, { clientWidth: { value: 840 }, clientHeight: { value: 480 } });
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  const toggle = vi.fn();
  topology = new SpeedTopology3D(viewport, [region], { onToggleRegion: toggle });

  const canvas = viewport.querySelector('canvas')!;
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, 50, 840, 480));
  const badge = viewport.querySelector('button')!;
  const x = 30 + parseFloat(badge.style.left);
  const y = 50 + parseFloat(badge.style.top);
  const pointer = (kind: string, clientX: number, clientY: number) => {
    canvas.dispatchEvent(new PointerEvent(kind, { clientX, clientY, pointerType: 'mouse', pointerId: 1, bubbles: true }));
  };

  pointer('pointermove', x, y);
  expect(canvas.style.cursor).toBe('pointer');
  pointer('pointerdown', x, y);
  pointer('pointerup', x, y);
  expect(toggle).toHaveBeenCalledExactlyOnceWith(region.id);

  pointer('pointerdown', x + 20, y);
  pointer('pointerup', x, y);
  expect(toggle).toHaveBeenCalledTimes(1);

  pointer('pointermove', 31, 51);
  expect(canvas.style.cursor).toBe('grab');
  pointer('pointerdown', 31, 51);
  pointer('pointerup', 31, 51);
  expect(toggle).toHaveBeenCalledTimes(1);
});
