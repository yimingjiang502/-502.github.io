const squeezeButton = document.querySelector('.squeeze-grab');
const squeezeAvatar = squeezeButton.querySelector('.squeeze-avatar');
const squeezeReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const squeezeSvgNS = 'http://www.w3.org/2000/svg';
const squeezeShape = document.createElementNS(squeezeSvgNS, 'svg');
squeezeShape.setAttribute('viewBox', '0 0 225.31 248.53');
squeezeShape.classList.add('squeeze-shape');
const squeezeOutline = document.createElementNS(squeezeSvgNS, 'path');
const originalOutline = document.querySelector('#skin-guide path').getAttribute('d');
const treeOutline = 'M112 16 L179 68 L164 81 L207 129 L187 143 L224 216 Q224 237 171 247 H54 Q5 240 2 216 L39 143 L19 129 L61 81 L45 68 Z';
squeezeOutline.setAttribute('d', originalOutline);
squeezeShape.append(squeezeOutline);
squeezeAvatar.prepend(squeezeShape);
squeezeAvatar.classList.add('has-jelly-shape');
for (const outfit of document.querySelectorAll('#avatar-button .avatar > :is(.santa-outfit, .tree-outfit)')) {
  squeezeAvatar.append(outfit.cloneNode(true));
}
const squeezeOutfits = [
  { id: 'none', name: '原样', face: 'playful' },
  { id: 'santa', name: '圣诞装', face: 'wide-eyed' },
  { id: 'fortune', name: '财神装', face: 'silly' },
  { id: 'tree', name: '圣诞树', face: 'smirk' }
];
const nextOutfitButton = document.getElementById('squeeze-next-outfit');
let squeezeOutfitIndex = 0;
let switchingSqueezeOutfit = false;

let outlinePoints;
const grips = new Map();
let jellyFrame = 0;
let lastJellyTime;

nextOutfitButton.addEventListener('click', async () => {
  if (switchingSqueezeOutfit) return;
  switchingSqueezeOutfit = true;
  cancelAnimationFrame(jellyFrame);
  jellyFrame = 0;
  lastJellyTime = undefined;
  grips.clear();
  drawJelly();
  const outsideX = document.documentElement.clientWidth / 2 + squeezeAvatar.offsetWidth / 2;
  const board = squeezeButton.parentElement;
  const edgeX = board.clientWidth * .48;
  const drop = board.clientHeight * .38;
  const motion = !squeezeReducedMotion.matches;
  try {
    if (motion) {
      await squeezeAvatar.animate([
        { transform: 'translateX(0)' },
        { transform: `translate(${edgeX}px, ${drop * .24}px)`, offset: .58 },
        { transform: `translate(${(edgeX + outsideX) / 2}px, ${drop * .55}px)`, offset: .79 },
        { transform: `translate(${outsideX}px, ${drop}px)` }
      ], { duration: 850, easing: 'ease-in-out' }).finished;
    }
    squeezeOutfitIndex = (squeezeOutfitIndex + 1) % squeezeOutfits.length;
    const outfit = squeezeOutfits[squeezeOutfitIndex];
    squeezeAvatar.dataset.outfit = outfit.id;
    squeezeAvatar.querySelector('.paper-face use').setAttribute('href', '#face-' + outfit.face);
    squeezeButton.setAttribute('aria-label', '捏一下小人，当前装扮：' + outfit.name);
    squeezeOutline.setAttribute('d', outfit.id === 'tree' ? treeOutline : originalOutline);
    outlinePoints = undefined;
    if (motion) {
      await squeezeAvatar.animate([
        { transform: `translate(${-outsideX}px, ${drop}px)` },
        { transform: `translate(${-(edgeX + outsideX) / 2}px, ${drop * .55}px)`, offset: .21 },
        { transform: `translate(${-edgeX}px, ${drop * .24}px)`, offset: .42 },
        { transform: 'translateX(0)' }
      ], { duration: 950, easing: 'ease-in-out' }).finished;
    }
  } finally {
    switchingSqueezeOutfit = false;
  }
});

function jellyPoint(event) {
  const matrix = squeezeShape.getScreenCTM();
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
}

function drawJelly() {
  if (!outlinePoints) {
    const length = squeezeOutline.getTotalLength();
    outlinePoints = Array.from({ length: 250 }, (_, index) =>
      squeezeOutline.getPointAtLength(length * index / 250));
  }
  let pullX = 0;
  let pullY = 0;
  for (const grip of grips.values()) {
    pullX += grip.dx;
    pullY += grip.dy;
  }
  const followX = Math.max(-6, Math.min(6, pullX * .1));
  const followY = Math.max(-6, Math.min(6, pullY * .1));
  const deform = (point) => {
    let x = point.x + followX * (.55 + point.y / 248.53 * .45);
    let y = point.y + followY * (.55 + point.x / 225.31 * .45);
    for (const grip of grips.values()) {
      const distance = Math.hypot(point.x - grip.x, point.y - grip.y);
      const weight = Math.max(0, 1 - (distance / 92) ** 2) ** 2;
      x += grip.dx * weight;
      y += grip.dy * weight;
    }
    return x.toFixed(2) + ' ' + y.toFixed(2);
  };
  squeezeOutline.setAttribute('d', 'M' + outlinePoints.map(deform).join('L') + 'Z');
  squeezeAvatar.querySelector('.paper-face').style.translate =
    followX / 225.31 * squeezeAvatar.clientWidth + 'px ' +
    followY / 248.53 * squeezeAvatar.clientHeight + 'px';
  squeezeAvatar.style.setProperty('--outfit-pull-x', followX * .19 + '%');
  squeezeAvatar.style.setProperty('--outfit-pull-y', followY * .19 + '%');
  squeezeAvatar.style.setProperty('--outfit-sway', followX * .48 + 'deg');
  if (!squeezeReducedMotion.matches) {
    const board = squeezeButton.parentElement;
    board.style.setProperty('--board-sway', followX * .075 + 'deg');
    board.style.setProperty('--tableware-x', followX * .38 + 'px');
    board.style.setProperty('--tableware-y', followY * .32 + 'px');
    board.style.setProperty('--tableware-sway', -followX * .12 + 'deg');
  }
}

function stepJelly(time) {
  const dt = Math.min(24, time - (lastJellyTime ?? time)) / 16.67;
  lastJellyTime = time;
  for (const [key, grip] of grips) {
    if (grip.held) continue;
    grip.vx = (grip.vx - grip.dx * .21 * dt) * .76 ** dt;
    grip.vy = (grip.vy - grip.dy * .21 * dt) * .76 ** dt;
    grip.dx += grip.vx * dt;
    grip.dy += grip.vy * dt;
    if (Math.hypot(grip.dx, grip.dy, grip.vx, grip.vy) < .24) grips.delete(key);
  }
  drawJelly();
  const bouncing = [...grips.values()].some((grip) => !grip.held);
  jellyFrame = bouncing ? requestAnimationFrame(stepJelly) : 0;
  if (!bouncing) lastJellyTime = undefined;
}

function releaseJelly(key) {
  const grip = grips.get(key);
  if (!grip?.held) return;
  if (squeezeReducedMotion.matches) {
    grips.delete(key);
    drawJelly();
    return;
  }
  grip.held = false;
  if (!jellyFrame) jellyFrame = requestAnimationFrame(stepJelly);
}

squeezeButton.addEventListener('pointerdown', (event) => {
  if (switchingSqueezeOutfit || event.button !== 0 || [...grips.values()].filter((grip) => grip.held).length >= 2) return;
  const point = jellyPoint(event);
  if (!squeezeOutline.isPointInFill(point)) return;
  squeezeButton.setPointerCapture(event.pointerId);
  grips.set(event.pointerId, { x: point.x, y: point.y, dx: 0, dy: 3, vx: 0, vy: 0, held: true });
  drawJelly();
});
squeezeButton.addEventListener('pointermove', (event) => {
  const grip = grips.get(event.pointerId);
  if (!grip?.held) return;
  const point = jellyPoint(event);
  const dx = point.x - grip.x;
  const dy = point.y - grip.y;
  const limit = Math.min(1, 65 / Math.max(1, Math.hypot(dx, dy)));
  grip.dx = dx * limit;
  grip.dy = dy * limit;

  drawJelly();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  squeezeButton.addEventListener(type, (event) => releaseJelly(event.pointerId));
}
squeezeButton.addEventListener('click', (event) => {
  if (event.detail !== 0 || switchingSqueezeOutfit) return;
  grips.set('keyboard', { x: 52, y: 56, dx: -19, dy: 7, vx: 0, vy: 0, held: true });
  drawJelly();
  releaseJelly('keyboard');
});
