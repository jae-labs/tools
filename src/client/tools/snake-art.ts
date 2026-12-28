import type { Suit } from '../../shared/snake-styles.ts';

const ink = '#11132f';
const white = '#fffaff';
const paths = new Map<string, Path2D>();
function path(d: string) {
  if (!paths.has(d)) paths.set(d, new Path2D(d));
  return paths.get(d)!;
}

// Local axes follow the spine. All ornaments are cosmetic.
export function segment(ctx: CanvasRenderingContext2D, suit: Suit, wave: number, shield: boolean) {
  const { pattern, accent, colour } = suit;
  const light = shield ? white : accent;
  function paint(d: string, c = light) {
    ctx.fillStyle = c;
    ctx.fill(path(d));
  }
  ctx.globalAlpha = .72 + .28 * wave;
  switch (pattern) {
    case 'orbit':
      paint('M-7 0A7 7 0 1 0 7 0A7 7 0 1 0-7 0', ink);
      paint('M-4 0A4 4 0 1 0 4 0A4 4 0 1 0-4 0M-9 4L9 -5L6 -2Z');
      break;
    case 'scale': paint('M-9 -12Q6 0 -9 12Q18 0 -9 -12', ink); paint('M-6 -9Q8 0 -6 9Q13 0 -6 -9'); break;
    case 'band': paint('M-7 -12Q1 0 -7 12H3Q10 0 3 -12Z', ink); paint('M-3 -12Q5 0 -3 12H1Q9 0 1 -12Z'); break;
    case 'plate': paint('M-8 -11H3L8 0L3 11H-8L-4 0Z', ink); paint('M-4 -9H1L5 0L1 9H-4L0 0Z'); break;
    case 'bolt': paint('M-9 -3L3 -10L0 -3H9L-4 10L-1 1H-9Z'); break;
    case 'pearl': paint('M-12 0A12 12 0 1 0 12 0A12 12 0 1 0-12 0', shield ? '#ebffff66' : colour); paint('M-9 -3Q-6 -12 3 -8Q-4 -6 -9 -3M-4 6A4 4 0 1 0 4 6A4 4 0 1 0-4 6'); break;
    case 'star': paint('M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z'); break;
    case 'leaf': paint('M5 0Q-10 -1 -12 -15Q3 -13 5 0M5 0Q-10 1 -12 15Q3 13 5 0'); break;
    case 'diamond': paint('M-10 0L0 -10L10 0L0 10Z', ink); paint('M-6 0L0 -7L6 0L0 7Z'); break;
    case 'spike': paint('M-8 -8L-11 -18L5 -8M-8 8L-11 18L5 8M-6 -7L6 0L-6 7Z'); break;
    case 'coil': paint('M-10 -12Q0 0 1 12H8Q8 0 -3 -12Z'); break;
    case 'fin': paint('M7 -6Q0 -17 -15 -19L-7 -6M7 6Q0 17 -15 19L-7 6M-6 -5L7 0L-6 5Z'); break;
  }
}

// In face space the snout points down and the hat sits over the neck.
export function face(ctx: CanvasRenderingContext2D, suit: Suit, now: number, shield: boolean) {
  const { gear, accent: a } = suit;
  const c = shield ? '#b9dbf8' : suit.colour;
  function paint(d: string, fill: string, edge = ink) {
    const p = path(d);
    ctx.fillStyle = fill; ctx.fill(p);
    if (edge) { ctx.lineWidth = 1.3; ctx.strokeStyle = edge; ctx.stroke(p); }
  }
  function dot(x: number, y: number, r: number, fill: string) {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const cap = 'M-14 -6Q-13 -21 0 -21Q13 -21 14 -6Z';
  const brim = 'M-17 -9Q0 -6 17 -9L15 -5H-15Z';
  const jewel = 'M0 -18L4 -14L0 -10L-4 -14Z';
  // The open rear edge blends into the trail instead of outlining a separate disc.
  const skin = ctx.createLinearGradient(-14,0,14,0);
  skin.addColorStop(0,ink); skin.addColorStop(.15,c); skin.addColorStop(.5,shield ? white : c);
  skin.addColorStop(.85,c); skin.addColorStop(1,ink);
  ctx.fillStyle = skin;
  ctx.fill(path('M-12 -9C-15 0 -16 14 0 14C16 14 15 0 12 -9Z'));
  paint('M-10 -5Q0 -10 10 -5Q0 -7 -10 -5','#ffffff99','');
  paint('M-12 2Q0 16 12 2Q1 23 -12 2','#17143538','');
  switch (gear) {
    case 'space': case 'dive': case 'race':
      dot(0,0,16,ink); dot(0,0,15,gear === 'space' ? white : c);
      dot(-14,0,4,a); dot(14,0,4,a);
      paint('M-12 -4Q0 -15 12 -4L12 5Q0 15 -12 5Z', '#17204a');
      paint('M-10 -3Q0 -12 10 -3Q0 -7 -10 -3',a,'');
      if (gear === 'dive') paint('M-5 8H5V15H-5ZM-2 -14V-20H2V-14Z',a);
      if (gear === 'race') paint('M-4 -15H4L2 -10H-2Z',a);
      break;
    case 'horn': case 'samurai': case 'dragon':
      paint(cap, gear === 'horn' ? '#7385aa' : c);
      paint('M-9 -11Q-24 -12 -20 -27Q-17 -18 -7 -18ZM9 -11Q24 -12 20 -27Q17 -18 7 -18Z',a);
      paint(brim,a); paint(jewel,c); break;
    case 'west': case 'ranger':
      paint('M-13 -8L-9 -22Q-5 -23 0 -19Q6 -23 9 -21L13 -8Z','#ae582e');
      paint('M-21 -14Q0 -5 21 -14Q20 -3 0 -5Q-20 -3 -21 -14Z','#ed9651');
      paint(jewel,a); break;
    case 'fire': case 'mine': case 'medic':
      paint(cap,c); paint(brim,a);
      if (gear === 'medic') paint('M-2 -20H2V-16H6V-12H2V-8H-2V-12H-6V-16H-2Z',a);
      else if (gear === 'mine') { dot(0,-14,6,ink); dot(0,-14,4,a); }
      else paint('M-6 -19L0 -22L6 -19V-13L0 -8L-6 -13Z',a);
      break;
    case 'aviator': case 'captain':
      paint('M-12 -9L-17 -16L0 -23L17 -16L12 -9Z',gear === 'captain' ? white : '#364976');
      paint(brim,ink); paint('M-12 -16L0 -14L12 -16L7 -12L0 -10L-7 -12Z',a); break;
    case 'cup': paint('M-8 -12L-14 -27L-10 -28L-4 -14Z',c); paint('M-15 -8V-14H15V-8Z',a); break;
    case 'crown': paint('M-12 -6L-16 -22L-7 -15L0 -26L7 -15L16 -22L12 -6Z',a); paint(jewel,c); break;
    case 'shark': case 'rex': case 'punk': case 'sun':
      paint(gear === 'shark' ? 'M-11 -9L-15 -26Q4 -22 9 -9Z' : 'M-13 -6L-18 -20L-8 -15L-6 -26L1 -17L9 -25L10 -15L17 -17L12 -6Z',a); break;
    case 'witch': case 'wizard':
      paint('M-13 -9Q-9 -29 10 -27L6 -23L13 -9Z','#513589'); paint(brim,a); paint(jewel,a); break;
    case 'pirate': paint('M-13 -6L-19 -18Q-13 -14 -8 -19Q0 -28 8 -19Q13 -14 19 -18L13 -6Z',ink,a); dot(0,-14,4,white); dot(-2,-14,1,ink); dot(2,-14,1,ink); break;
    case 'chef': paint('M-11 -7V-14C-24 -18 -13 -28 -6 -23Q0 -31 6 -23C13 -28 24 -18 11 -14V-7Z',white); paint(brim,a); break;
    case 'bee': case 'snake': case 'frog':
      for (const x of [-9,9]) {
        dot(x,-13,6,c); dot(x,-14,4,white); dot(x,-14,2,ink);
        if (gear === 'bee') dot(x*1.35,-20,4,a);
      } break;
    case 'rabbit': case 'cat': case 'fox': case 'owl':
      for (let i=0;i<2;i++) {
        ctx.scale(-1,1);
        paint(gear === 'rabbit' ? 'M3 -10C0 -33 17 -34 12 -7Z' : 'M1 -10L15 -22L12 -5Z',c);
        paint('M6 -11L12 -18L10 -9Z',a,'');
      } break;
    case 'knight': paint(cap,'#94aacc'); paint('M-4 -18Q0 -30 16 -24L5 -21L2 -14Z',a); paint(brim,c); break;
    case 'berry': case 'flower': case 'pumpkin':
      paint('M0 -9Q-17 -5 -18 -18L-5 -15Q-7 -22 0 -25Q7 -22 5 -15L18 -18Q17 -5 0 -9Z',a); dot(0,-13,4,c); break;
    case 'beanie': paint(cap,c); dot(0,-22,5,a); paint(brim,a); break;
    case 'top': paint('M-10 -9L-12 -25H12L10 -9Z',ink,c); paint(brim,a); break;
    case 'ghost': paint('M-14 -5Q0 -29 14 -5L7 -9L0 -5L-7 -9Z',white); break;
    case 'ninja': paint('M-10 -9L-24 -18L-22 -10L-25 -5Z',a); paint(brim,a); break;
    case 'cream': paint('M-13 -7Q-17 -14 -9 -16Q-10 -22 2 -25Q2 -20 9 -16Q17 -14 13 -7Z',a); dot(0,-24,4,'#ff4960'); break;
    case 'dj': paint('M-16 0C-16 -25 16 -25 16 0H13C13 -19 -13 -19 -13 0Z',a); dot(-13,1,5,a); dot(13,1,5,a); break;
  }
  const blink = Math.max(.1, Math.min(1, Math.abs(now % 3600 - 3300) / 85));
  ctx.save();
  ctx.scale(1,blink);
  for (const x of [-5.5,5.5]) {
    dot(x,0,5.3,ink); dot(x,0,4.6,white);
    dot(x*.92,1,3.2,ink); dot(x*.92-1,.1,1.3,white);
  }
  ctx.restore();
  for (const x of [-9,9]) dot(x,6,1.7,'#ff7388');
  paint('M-5 6Q0 8 5 6C4 14 -4 14 -5 6Z',ink,'');
  paint('M-2.7 10Q0 7 2.7 10Q0 13 -2.7 10','#ff7388','');
}
