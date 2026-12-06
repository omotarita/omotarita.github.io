// Site glue: first-load intro, page transitions (rewrite in place), blog posts, About hover words.
import { navigate, swapFunctions } from 'astro:transitions/client';
import './flap-board.js';
import { rewrite } from './rewrite.js';
import { reduced, wait, zoom } from './util.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const board = () => $('flap-board');

let busy = false;        // a page rewrite is running
let via = null;          // 'flaps' when the flap board started the navigation
let finish = null;       // resolves when the current transition has completely finished

/* ---------- footer ---------- */
function markFooter(page) {
  $$('.foot a[data-p]').forEach((a) => a.classList.toggle('cur', a.dataset.p === page));
}

/* ---------- first load ---------- */
async function firstLoad() {
  await customElements.whenDefined('flap-board');
  const b = board(), doc = $('#doc');
  if (document.fonts) await document.fonts.ready;
  b.align();
  if (reduced()) {
    document.documentElement.classList.remove('intro');
    b.hints = true; afterIntro(); return;
  }
  b.blank();
  const rw = rewrite(doc, [...doc.childNodes], { skipDelete: true });
  await wait(150);
  await b.spinTo(doc.dataset.title);
  await rw;
  b.hints = true;
  afterIntro(true);
}
function afterIntro(wave) {
  if (wave && $('.about')) {
    $$('.hw').forEach((w, k) => setTimeout(() => {
      if (!w.isConnected) return;
      w.classList.add('lit');
      setTimeout(() => w.classList.remove('lit'), 1100);
    }, 200 + k * 650));
  }
  deepLink();
}

/* ---------- navigation ---------- */
document.addEventListener('astro:before-preparation', (ev) => {
  if (via === 'flaps') return;
  if (busy) {
    ev.preventDefault();
    if (ev.navigationType === 'traverse') location.reload(); // URL already changed; start clean
  }
});

/* Scripts parsed in the incoming document never run when inserted (they are flagged "already started"),
   which left the Astro island runtime undefined and every snippet blank. Re-create them so they execute. */
function revive(node) {
  const fresh = (old) => {
    const s = document.createElement('script');
    for (const a of old.attributes) s.setAttribute(a.name, a.value);
    s.textContent = old.textContent;
    return s;
  };
  if (node.nodeType !== 1) return node;
  if (node.tagName === 'SCRIPT') return fresh(node);
  node.querySelectorAll('script').forEach((old) => old.replaceWith(fresh(old)));
  return node;
}

document.addEventListener('astro:before-swap', (ev) => {
  const nd = ev.newDocument.getElementById('doc');
  if (!nd || !$('#doc')) return; // not a site page: default swap
  const info = { title: nd.dataset.title, partner: nd.dataset.partner, partnerHref: nd.dataset.partnerHref, page: ev.newDocument.body.dataset.page };
  const nodes = [...nd.childNodes].map((n) => revive(document.adoptNode(n)));
  ev.swap = () => {
    swapFunctions.deselectScripts(ev.newDocument);
    swapFunctions.swapRootAttributes(ev.newDocument);
    swapFunctions.swapHeadElements(ev.newDocument);
    const restore = swapFunctions.saveFocus();
    swapFunctions.swapBodyElement(ev.newDocument.body, document.body); // persisted shell (board, doc) is kept
    restore();
    transition(nodes, info);
  };
});

async function transition(nodes, info) {
  const b = board(), doc = $('#doc');
  busy = true; b.hints = false;
  const rw = rewrite(doc, nodes);
  if (via === 'flaps') await rw;
  else { b.locked = true; await Promise.all([b.spinTo(info.title), rw]); b.locked = false; }
  Object.assign(doc.dataset, { title: info.title, partner: info.partner, partnerHref: info.partnerHref });
  b.pair(info.title, info.partner, info.partnerHref);
  b.align();
  markFooter(info.page);
  via = null; busy = false; b.hints = true;
  if (finish) finish();
  deepLink();
}

// wire the board once it exists
customElements.whenDefined('flap-board').then(() => {
  board().onActivate = async (href) => {
    via = 'flaps';
    const done = new Promise((r) => { finish = r; });
    try {
      await navigate(href);
      await Promise.race([done, wait(10000)]);
    } finally { via = null; finish = null; }
  };
});

/* ---------- blog posts ---------- */
function toggle(post) {
  const open = post.classList.contains('open');
  $$('.post').forEach((p) => { p.classList.remove('open'); p.querySelector('.pt').setAttribute('aria-expanded', 'false'); });
  if (!open) {
    post.classList.add('open');
    post.querySelector('.pt').setAttribute('aria-expanded', 'true');
    history.replaceState(history.state, '', '#' + post.id);
  } else {
    history.replaceState(history.state, '', location.pathname + location.search);
  }
}
function deepLink() {
  const id = decodeURIComponent(location.hash.slice(1));
  const post = id && document.getElementById(id);
  if (!post || !post.classList.contains('post')) return;
  if (!post.classList.contains('open')) toggle(post);
  post.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
}

/* ---------- About: hoverable words ---------- */
const desktop = () => matchMedia('(min-width: 961px)').matches;
function showWord(w) {
  const about = $('.about'); if (about) about.classList.add('faded');
  w.classList.add('hovered');
  const img = w.dataset.image && document.getElementById(w.dataset.image);
  if (img) { img.style.display = 'block'; placeImage(img, w); }
}
/* beside the hovered word, kept inside the screen (it may overlap the faded text edge) */
function placeImage(img, w) {
  const z = zoom(); // rects/innerWidth are real px; style values are zoomed px
  const about = $('.about'), r = w.getBoundingClientRect();
  const textRight = about ? about.getBoundingClientRect().right : r.right;
  const iw = img.offsetWidth * z, ih = img.offsetHeight * z;
  const left = Math.max(16, Math.min(textRight + 32, innerWidth - iw - 24));
  const top = Math.max(16, Math.min(r.top + r.height / 2 - ih / 2, innerHeight - 40 * z - ih - 16));
  img.style.left = left / z + 'px';
  img.style.top = top / z + 'px';
}
function hideWord(w) {
  const about = $('.about'); if (about) about.classList.remove('faded');
  w.classList.remove('hovered');
  const img = w.dataset.image && document.getElementById(w.dataset.image);
  if (img) img.style.display = 'none';
}
function resetWords() {
  const about = $('.about'); if (about) about.classList.remove('faded');
  $$('.hw.hovered').forEach((w) => w.classList.remove('hovered'));
  $$('.secret-image').forEach((i) => { i.style.display = 'none'; });
}
function expandImage(w) {
  const src = w.dataset.image && document.getElementById(w.dataset.image);
  if (!src) return;
  const overlay = document.createElement('div'); overlay.className = 'image-overlay';
  const close = document.createElement('button'); close.className = 'overlay-close'; close.textContent = '✕'; close.setAttribute('aria-label', 'Close image');
  close.addEventListener('click', () => overlay.remove());
  const img = document.createElement('img'); img.src = src.src; img.alt = '';
  overlay.append(close, img);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}
function openHref(href) {
  if (href.startsWith('/')) { via = null; navigate(href); }
  else if (href.startsWith('mailto:')) location.href = href;
  else window.open(href, '_blank', 'noopener');
}

document.addEventListener('mouseover', (e) => {
  const w = e.target.closest && e.target.closest('.hw');
  if (!w || !desktop() || w.contains(e.relatedTarget)) return;
  showWord(w);
});
document.addEventListener('mouseout', (e) => {
  const w = e.target.closest && e.target.closest('.hw');
  if (!w || w.contains(e.relatedTarget)) return;
  hideWord(w);
});

/* "copied" sparkles out along an arc above the #: decorative only (the button's aria-label carries the message) */
function sparkle(row) {
  if (reduced() || !row) return;
  row.querySelector('.sparkle')?.remove();
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'sparkle');
  svg.setAttribute('viewBox', '0 0 40 24');
  svg.setAttribute('aria-hidden', 'true');
  const word = 'copied';
  svg.innerHTML = '<path id="sp-arc" d="M 5 22 Q 20 -2 35 22" fill="none"/>'
    + '<text><textPath href="#sp-arc" startOffset="50%" text-anchor="middle">'
    + [...word].map((ch, j) => `<tspan style="--j:${j}">${ch}</tspan>`).join('') + '</textPath></text>'
    + [[4, 16, 0], [13, 6, 1], [27, 6, 2], [36, 16, 3]]
      .map(([x, y, j]) => `<path class="st" style="--j:${j}" d="M${x} ${y - 1} L${x + .3} ${y - .3} L${x + 1} ${y} L${x + .3} ${y + .3} L${x} ${y + 1} L${x - .3} ${y + .3} L${x - 1} ${y} L${x - .3} ${y - .3} Z"/>`).join('');
  row.appendChild(svg);
  setTimeout(() => svg.remove(), 1600);
}

document.addEventListener('click', (e) => {
  const t = e.target.closest ? e.target : e.target.parentElement;
  const pt = t.closest('.pt');
  if (pt) { toggle(pt.closest('.post')); return; }
  const cl = t.closest('.copy-link');
  if (cl) {
    const id = cl.closest('.post').id;
    navigator.clipboard.writeText(location.origin + location.pathname + '#' + id);
    cl.classList.add('copied');
    sparkle(cl.closest('.pt-row'));
    cl.setAttribute('aria-label', 'Link copied');
    clearTimeout(cl._t);
    cl._t = setTimeout(() => {
      cl.classList.remove('copied');
      cl.setAttribute('aria-label', 'Copy link to post');
    }, 4500);
    return;
  }
  const w = t.closest('.hw');
  if (w) {
    if (t.closest('.inline-icon') || !w.dataset.href) expandImage(w);
    else openHref(w.dataset.href);
    return;
  }
  resetWords();
});
document.addEventListener('keydown', (e) => {
  const pt = e.target.closest && e.target.closest('.pt');
  if (pt && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(pt.closest('.post')); }
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', firstLoad);
else firstLoad();
