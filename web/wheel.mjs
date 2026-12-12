import { $, el } from './common.mjs';
import { rotation } from './model.mjs';
const fmt = (x) =>
  Number(x.toFixed(3)).toLocaleString('en-CA', { maximumFractionDigits: 3 });
function svg(parent, type, attrs) {
  const item = document.createElementNS('http://www.w3.org/2000/svg', type);
  for (const [k, v] of Object.entries(attrs)) item.setAttribute(k, v);
  parent.append(item);
  return item;
}
function wheel(id, n) {
  const root = $(id);
  root.replaceChildren();
  const circle = (g, r, fill) =>
    svg(g, 'circle', { cx: 105, cy: 105, r, fill });
  circle(root, 91, '#0c2228');
  circle(root, 82, '#ccd6ce');
  circle(root, 76, '#173c3e');
  svg(root, 'path', { d: 'M99 2h12l-6 10Z', fill: '#ffd27a' });
  const ghost = svg(root, 'g', { opacity: 0.28 }),
    live = svg(root, 'g', {});
  for (let i = 0; i < n; i++)
    for (const g of [ghost, live]) {
      const special = id === 'real' && !i;
      svg(g, 'line', {
        x1: 105,
        y1: 105,
        x2: 105,
        y2: 29,
        transform: 'rotate(' + (360 * i) / n + ' 105 105)',
        stroke: special ? '#ffd27a' : '#faf2db',
        'stroke-width': 6,
      });
    }
  if (id === 'real')
    svg(live, 'circle', {
      cx: 105,
      cy: 41,
      r: 8,
      fill: '#ffd27a',
      stroke: '#173c3e',
      'stroke-width': 2,
    });
  circle(root, 15, '#bec9bf');
  circle(root, 7, '#14333c');
  return (deg, prev) => {
    live.setAttribute('transform', 'rotate(' + deg + ' 105 105)');
    ghost.style.display = prev === null ? 'none' : '';
    ghost.setAttribute('transform', 'rotate(' + (prev || 0) + ' 105 105)');
  };
}
export function experiment(cfg, params) {
  const ids = ['rpm', 'fps', 'spokes'];
  for (const id of ids) {
    const raw = params.get(id);
    $(id).value = raw !== null && /^\d+$/.test(raw) ? raw : cfg[id];
    $(id).oninput = reset;
  }
  let frame = 0,
    raf = 0,
    real,
    film,
    x,
    fps;
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    $('play').textContent = 'Play slowly';
  }
  function draw(part = 0) {
    const prev = frame ? (frame - 1) * x.angle : null;
    real((frame + part) * x.angle, prev);
    film(frame * x.angle, prev);
    $('frame').textContent =
      'Frame ' +
      frame +
      ' · ' +
      fmt((1000 * frame) / fps) +
      ' ms of recorded time · Gold spoke at ' +
      fmt(((frame + part) * x.angle) % 360) +
      '° clockwise from the top';
  }
  function reset() {
    pause();
    frame = 0;
    const rpm = +$('rpm').value,
      n = +$('spokes').value;
    fps = +$('fps').value;
    x = rotation(rpm, fps, n);
    real = wheel('real', n);
    film = wheel('film', n);
    const direction = x.tie
      ? 'either direction'
      : !x.apparent
        ? 'stationary'
        : x.apparent < 0
          ? 'backwards'
          : 'forwards';
    $('rpmN').textContent = rpm + ' rpm';
    $('fpsN').textContent = fps + ' fps';
    $('spokesN').textContent = n;
    $('actual').textContent =
      fmt(x.angle) + '° per frame ' + (rpm ? 'forwards' : '');
    $('apparent').textContent =
      fmt(Math.abs(x.apparent)) + '° per frame · ' + direction;
    $('answer').textContent =
      'Spokes are ' +
      fmt(x.pitch) +
      '° apart. The wheel advances ' +
      fmt(x.angle) +
      '° per frame. ' +
      (x.tie
        ? 'The next spoke is exactly halfway between two old positions. Both directions fit equally well.'
        : !x.apparent
          ? rpm
            ? 'Each spoke lands on another spoke’s old position. The image looks frozen.'
            : 'Both wheels are still.'
          : 'The closest matching spoke appears ' +
            fmt(Math.abs(x.apparent)) +
            '° ' +
            direction +
            '. Following that match makes the wheel look as if it turns ' +
            direction +
            ' at ' +
            fmt(Math.abs(x.speed)) +
            ' rpm.');
    $('math').textContent =
      'Here r = ' +
      fmt(rpm / 60) +
      ', f = ' +
      fps +
      ' and N = ' +
      n +
      '. ' +
      (x.tie
        ? 'The slowest solutions are ±' + fmt(Math.abs(x.speed)) + ' rpm.'
        : 'Subtract ' +
          x.skip +
          ' full spoke spacings per frame to get ' +
          fmt(x.speed) +
          ' rpm.') +
      ' To recover forward motion unambiguously by this rule, stay below ' +
      fmt(x.limit) +
      ' rpm.';
    const ruler = $('ruler');
    ruler.replaceChildren();
    const width = 100 / (1 + Math.max(x.skip + 1, x.angle / x.pitch + 0.5));
    for (let i = 0; i <= x.skip + 1; i++) {
      const tick = el('i');
      tick.style.left = i * width + '%';
      ruler.append(tick);
    }
    const mark = el('b');
    mark.style.left = (x.angle / x.pitch) * width + '%';
    ruler.append(mark);
    ruler.setAttribute('aria-hidden', 'true');
    draw();
  }
  for (const [id, rpm] of [
    ['back', 210],
    ['still', 240],
    ['forward', 270],
  ])
    $(id).onclick = () => {
      $('fps').value = 24;
      $('spokes').value = 6;
      $('rpm').value = rpm;
      reset();
    };
  $('step').onclick = () => {
    pause();
    frame++;
    draw();
  };
  $('restart').onclick = reset;
  $('play').onclick = () => {
    if (raf) {
      pause();
      draw();
      return;
    }
    const start = performance.now(),
      base = frame,
      reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    function loop(t) {
      const time = base + Math.max(0, t - start) / 500;
      frame = Math.floor(time);
      draw(reduced ? 0 : time - frame);
      raf = requestAnimationFrame(loop);
    }
    $('play').textContent = 'Pause';
    raf = requestAnimationFrame(loop);
  };
  window.addEventListener('hashchange', () => {
    if (location.hash === '#models' || location.hash.startsWith('#panel=models')) {
      pause();
      draw();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pause();
      draw();
    }
  });
  reset();
  return () => Object.fromEntries(ids.map((id) => [id, $(id).value]));
}
