// Rewrite: the existing page is deleted from the end, then the new page is typed out in place.
import { reduced, wait } from './util.js';

/* Leaves: text nodes are typed one character at a time; [data-tw-atomic] and <img> appear whole;
   [data-tw-skip] subtrees are left alone. [data-tw-block] elements collapse while empty. */
function leaves(root) {
  const items = [];
  const walk = (n, block) => {
    for (const c of n.childNodes) {
      if (c.nodeType === 3) {
        if (c.data.length) items.push({ type: 't', node: c, full: c.data, len: c.data.length, block, u: -1 });
      } else if (c.nodeType === 1) {
        if (c.hasAttribute('data-tw-skip') || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue;
        const b = c.hasAttribute('data-tw-block') ? c : block;
        if (c.hasAttribute('data-tw-atomic') || c.tagName === 'IMG') items.push({ type: 'a', node: c, len: 1, block: b, u: -1 });
        else walk(c, b);
      }
    }
  };
  walk(root, null);
  return items;
}

function show(streams, carets, frac) {
  streams.forEach((st, si) => {
    const total = st.reduce((a, i) => a + i.len, 0);
    let p = Math.round(frac * total), last = null;
    for (const it of st) {
      const u = Math.max(0, Math.min(it.len, p));
      p -= it.len;
      if (it.u !== u) {
        it.u = u;
        if (it.type === 't') it.node.data = it.full.slice(0, u);
        else it.node.style.display = u ? '' : 'none';
      }
      if (u > 0) last = it;
    }
    const car = carets[si];
    car.remove(); // no typing caret: the text just appears
  });
  const blocks = new Map();
  streams.forEach((st) => st.forEach((it) => { if (it.block) blocks.set(it.block, (blocks.get(it.block) || 0) + (it.u > 0 ? 1 : 0)); }));
  blocks.forEach((n, b) => b.classList.toggle('tw-off', n === 0));
}

/* Typing pace: starts slow and accelerates (speed grows with t squared) to the top speed after RAMP_MS,
   then stays there. Total time is clamped so very short or long pages still feel right. */
const TYPE_START_CPS = 25;  // a slow typist
const TYPE_CPS = 180;
const RAMP_MS = 1500;     // quick speed-up; capped at 90% of the page's typing time
const TYPE_MIN_MS = 900;
const TYPE_MAX_MS = 3500;
const MAX_FRAME_MS = 100; // a hitch (e.g. while loading) slows typing slightly instead of skipping text

/* characters typed after t ms at the unscaled pace */
function typed(t) {
  const v0 = TYPE_START_CPS / 1000, v1 = TYPE_CPS / 1000;
  if (t <= RAMP_MS) return v0 * t + ((v1 - v0) * t * t * t) / (3 * RAMP_MS * RAMP_MS);
  return typed(RAMP_MS) + v1 * (t - RAMP_MS);
}
/* time needed to type n characters at the unscaled pace (typed() is increasing, so bisect) */
function timeFor(n) {
  let lo = 0, hi = RAMP_MS + (n / (TYPE_CPS / 1000)) + 10;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; typed(mid) < n ? (lo = mid) : (hi = mid); }
  return hi;
}

/* Type 0 -> 1. The page's natural time (at the unscaled pace) is clamped to [MIN, MAX], then the same
   shape is fitted to that real duration D: speed starts at START/CPS of the top speed, ramps up (t squared)
   over R ms, then holds. Fitting in real time keeps the ramp visible even on pages with lots of hidden text. */
function type(streams, carets) {
  const total = Math.max(...streams.map((st) => st.reduce((a, i) => a + i.len, 0)), 1);
  const D = Math.min(TYPE_MAX_MS, Math.max(TYPE_MIN_MS, timeFor(total)));
  const R = Math.min(RAMP_MS, D * 0.9);
  const r0 = TYPE_START_CPS / TYPE_CPS;               // start speed as a share of top speed
  const v1 = total / (D - ((2 / 3) * (1 - r0) * R)), v0 = r0 * v1; // chars per ms; solves done(D) = total
  const done = (t) => t <= R ? v0 * t + ((v1 - v0) * t * t * t) / (3 * R * R) : v0 * R + ((v1 - v0) * R) / 3 + v1 * (t - R);
  return new Promise((res) => {
    let t = 0, prev = null;
    const f = (now) => {
      const dt = prev === null ? 0 : Math.min(now - prev, MAX_FRAME_MS);
      prev = now;
      t += dt;
      const k = Math.min(1, done(t) / total);
      show(streams, carets, k);
      k < 1 ? requestAnimationFrame(f) : res();
    };
    requestAnimationFrame(f);
  });
}

function run(streams, carets, from, to, ms, ease) {
  return new Promise((res) => {
    const t0 = performance.now();
    const f = (now) => {
      const k = Math.min(1, (now - t0) / ms), e = ease ? ease(k) : k;
      show(streams, carets, from + (to - from) * e);
      k < 1 ? requestAnimationFrame(f) : res();
    };
    requestAnimationFrame(f);
  });
}

const mkCaret = () => {
  const c = document.createElement('span');
  c.className = 'tw-caret';
  c.setAttribute('aria-hidden', 'true');
  return c;
};

/** Replace the children of `doc` with `nodes`, with the delete-then-type animation. */
export async function rewrite(doc, nodes, { skipDelete = false } = {}) {
  if (reduced()) { doc.replaceChildren(...nodes); return; }
  const oldH = doc.offsetHeight;
  /* measure the new content so the stack height (and the flap board) stays still while text changes */
  const probe = doc.cloneNode(false);
  probe.removeAttribute('id');
  probe.style.cssText = 'position:absolute;visibility:hidden;left:0;right:0;top:0;min-height:0';
  doc.parentNode.appendChild(probe);
  nodes.forEach((n) => probe.appendChild(n.cloneNode(true)));
  const newH = probe.offsetHeight;
  probe.remove();
  doc.style.transition = 'none';
  doc.style.minHeight = Math.max(oldH, newH) + 'px';
  if (!skipDelete && doc.childNodes.length) {
    const car = [mkCaret()];
    await run([leaves(doc)], car, 1, 0, 560, (k) => k * k);
    car.forEach((c) => c.remove());
    await wait(70);
  }
  doc.replaceChildren(...nodes);
  const st = [leaves(doc)], car = [mkCaret()];
  show(st, car, 0);
  document.documentElement.classList.remove('intro');
  await new Promise((r) => requestAnimationFrame(() => r())); // let layout settle before the first character
  await type(st, car);
  car.forEach((c) => c.remove());
  show(st, car, 1);
  /* hand the height back gently: the board glides to its new centred position */
  doc.style.transition = 'min-height .5s cubic-bezier(.2,.7,.2,1)';
  doc.style.minHeight = newH + 'px';
  await wait(520);
  doc.style.minHeight = '';
  doc.style.transition = '';
}
