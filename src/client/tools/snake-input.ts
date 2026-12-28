const DOUBLE_TAP_MS = 340;
const DOUBLE_TAP_DISTANCE_PX = 64;

export interface SnakeInputOptions {
  game: HTMLDialogElement;
  canvas: HTMLCanvasElement;
  stick: HTMLElement;
  knob: HTMLElement;
  leaveButton: HTMLButtonElement;
  isAlive: () => boolean;
  isGameOverVisible: () => boolean;
  onExit: () => void;
  onRespawn: () => void;
  onUserGesture: () => void;
}

export interface SnakeInput {
  getAngle(): number;
  setAngle(angle: number): void;
  isBoosting(): boolean;
  hasOrigin(): boolean;
  reset(): void;
  destroy(): void;
}

const KEY_VECTORS = new Map<string, [number, number]>([
  ['arrowup', [0, -1]],
  ['w', [0, -1]],
  ['arrowdown', [0, 1]],
  ['s', [0, 1]],
  ['arrowleft', [-1, 0]],
  ['a', [-1, 0]],
  ['arrowright', [1, 0]],
  ['d', [1, 0]],
]);

export function createSnakeInput(opts: SnakeInputOptions): SnakeInput {
  const { game, canvas, stick, knob, leaveButton } = opts;
  let angle = 0;
  let boosting = false;
  let keyBoosting = false;
  let mouseBoosting = false;
  let doubleTapBoostId: number | null = null;
  let lastTapTime = 0;
  let lastTapX = 0;
  let lastTapY = 0;
  const secondaryPointers = new Set<number>();
  const heldKeys = new Set<string>();
  let origin: { x: number; y: number; id: number } | undefined;

  const syncBoost = () => {
    boosting = keyBoosting || mouseBoosting || doubleTapBoostId !== null || secondaryPointers.size > 0;
    stick.classList.toggle('boosting', boosting);
  };

  const applyHeldDirection = () => {
    let dx = 0;
    let dy = 0;
    for (const key of heldKeys) {
      const vec = KEY_VECTORS.get(key);
      if (!vec) continue;
      dx += vec[0];
      dy += vec[1];
    }
    if (dx !== 0 || dy !== 0) {
      angle = Math.atan2(dy, dx);
    }
  };

  const reset = () => {
    keyBoosting = false;
    mouseBoosting = false;
    doubleTapBoostId = null;
    lastTapTime = 0;
    heldKeys.clear();
    secondaryPointers.clear();
    origin = undefined;
    stick.hidden = true;
    syncBoost();
  };

  const releasePointer = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') mouseBoosting = false;
    if (doubleTapBoostId === event.pointerId) doubleTapBoostId = null;
    secondaryPointers.delete(event.pointerId);
    if (origin?.id === event.pointerId) {
      origin = undefined;
      stick.hidden = true;
    }
    syncBoost();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      opts.onExit();
      return;
    }
    if (!opts.isAlive()) {
      if (opts.isGameOverVisible() && (event.key === 'Enter' || event.code === 'Space')) {
        event.preventDefault();
        opts.onUserGesture();
        opts.onRespawn();
      }
      return;
    }
    const lowerKey = event.key.toLowerCase();
    if (KEY_VECTORS.has(lowerKey)) {
      event.preventDefault();
      opts.onUserGesture();
      heldKeys.add(lowerKey);
      applyHeldDirection();
    }
    if (event.code === 'Space' && event.target !== leaveButton) {
      event.preventDefault();
      opts.onUserGesture();
      keyBoosting = true;
      syncBoost();
    }
  };

  const onKeyUp = (event: KeyboardEvent) => {
    const lowerKey = event.key.toLowerCase();
    if (KEY_VECTORS.has(lowerKey)) {
      heldKeys.delete(lowerKey);
      applyHeldDirection();
    }
    if (event.code === 'Space') {
      keyBoosting = false;
      syncBoost();
    }
  };

  const onPointerDown = (event: PointerEvent) => {
    opts.onUserGesture();
    canvas.setPointerCapture(event.pointerId);
    if (event.pointerType === 'mouse') {
      mouseBoosting = true;
      syncBoost();
      return;
    }
    if (!origin) {
      const now = performance.now();
      const closeEnough = Math.hypot(event.clientX - lastTapX, event.clientY - lastTapY) <= DOUBLE_TAP_DISTANCE_PX;
      if (now - lastTapTime <= DOUBLE_TAP_MS && closeEnough) {
        doubleTapBoostId = event.pointerId;
        lastTapTime = 0;
      } else {
        lastTapTime = now;
        lastTapX = event.clientX;
        lastTapY = event.clientY;
      }
      origin = { x: event.clientX, y: event.clientY, id: event.pointerId };
      stick.hidden = false;
      stick.style.left = origin.x + 'px';
      stick.style.top = origin.y - canvas.getBoundingClientRect().top + 'px';
      knob.style.transform = '';
      syncBoost();
      return;
    }
    if (origin.id !== event.pointerId) {
      secondaryPointers.add(event.pointerId);
      syncBoost();
    }
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' && origin?.id !== event.pointerId) return;
    const x = event.clientX - (origin?.x ?? canvas.clientWidth / 2);
    const y = event.clientY - (origin?.y ?? canvas.getBoundingClientRect().top + canvas.clientHeight / 2);
    const distance = Math.hypot(x, y);
    if (distance < 4) return;
    angle = Math.atan2(y, x);
    const scale = Math.min(1, 34 / distance);
    knob.style.transform = `translate(${x * scale}px, ${y * scale}px)`;
  };

  game.addEventListener('keydown', onKeyDown);
  game.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);
  canvas.addEventListener('lostpointercapture', releasePointer);
  window.addEventListener('blur', reset);

  return {
    getAngle: () => angle,
    setAngle(next: number) {
      angle = next;
    },
    isBoosting: () => boosting,
    hasOrigin: () => origin !== undefined,
    reset,
    destroy() {
      game.removeEventListener('keydown', onKeyDown);
      game.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', releasePointer);
      canvas.removeEventListener('pointercancel', releasePointer);
      canvas.removeEventListener('lostpointercapture', releasePointer);
      window.removeEventListener('blur', reset);
      reset();
    },
  };
}
