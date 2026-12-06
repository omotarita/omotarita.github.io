// <flap-board>: the page title as split-flap cells; also the playful navigation.
// Cells are server-rendered; this element adds behaviour. State lives in the element, so it
// survives client-side navigation (transition:persist).
import { reduced, wait, DRUM, DRUM_NUM, zoom } from './util.js';

class FlapBoard extends HTMLElement {
  connectedCallback() {
    if (this._ready) return;
    this._ready = true;
    this.row = this.querySelector('.board');
    this.cells = [...this.querySelectorAll('.fc')];
    this.n = this.cells.length;
    this.origin = this.pad(this.dataset.now || '');
    this.target = this.pad(this.dataset.other || '');
    this.otherHref = this.dataset.otherHref || '/';
    this.s = Array(this.n).fill(0);
    this.hints = false;
    this.locked = false;
    this.onActivate = async () => {};
    this.cells.forEach((c, k) => {
      c.addEventListener('click', () => this.click(k));
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.click(k); } });
      c.addEventListener('pointerenter', () => this.hold(k));
      c.addEventListener('pointerleave', () => this.release(k));
      c.addEventListener('focus', () => this.hold(k));
      c.addEventListener('blur', () => this.release(k));
    });
    this.labels();
    setInterval(() => this.tick(), 9000);
    let raf = 0;
    addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => this.align()); }, { passive: true });
  }

  pad(w) { return w.toUpperCase().padEnd(this.n, ' ').slice(0, this.n); }
  cur(k) { return this.s[k] ? this.target[k] : this.origin[k]; }
  nxt(k) { return this.s[k] ? this.origin[k] : this.target[k]; }
  eligible(k) { return !this.s[k] && this.origin[k] !== this.target[k]; }
  busyCell(c) { return c._f || c._h || c._hold; }

  half(cls, ch, bottom) {
    const u = document.createElement('u'); u.className = cls;
    const b = document.createElement('b'); b.textContent = ch;
    if (bottom) b.style.marginTop = '-.6em';
    u.appendChild(b); return u;
  }
  flap(old, next) {
    const f = document.createElement('div'); f.className = 'fl';
    f.append(this.half('ff', old), this.half('fk', next, true)); return f;
  }
  set(c, ch) { c.dataset.ch = ch; c.querySelector('.t b').textContent = ch; c.querySelector('.b b').textContent = ch; }

  /** What the board reads now, and what the flaps can be flipped to. */
  pair(now, other, otherHref) {
    this.origin = this.pad(now); this.target = this.pad(other);
    if (otherHref) this.otherHref = otherHref;
    this.s.fill(0); this.labels();
    const h = this.querySelector('.sr'); if (h) h.textContent = now;
  }
  labels() {
    const l = (ch) => (ch === ' ' ? 'blank' : ch);
    this.cells.forEach((c, k) => {
      const same = this.origin[k] === this.target[k];
      c.classList.toggle('same', same);
      c.setAttribute('aria-label', same ? `Flap ${k + 1}: ${l(this.cur(k))}, already matches` : `Flap ${k + 1}: ${l(this.cur(k))}. Click to flip to ${l(this.nxt(k))}`);
    });
  }
  show(word) { const w = this.pad(word); this.cells.forEach((c, k) => this.set(c, w[k])); }
  blank() { this.show(''); }

  /** First letter flush with the body text's left edge. */
  align() {
    const w = (this.origin.trim()[0]) || 'A';
    const f = getComputedStyle(this.row);
    const cv = this._cv || (this._cv = document.createElement('canvas').getContext('2d'));
    cv.font = f.fontSize + ' ' + f.fontFamily;
    const m = cv.measureText(w), cw = this.cells[0].getBoundingClientRect().width / zoom();
    this.style.marginLeft = (m.actualBoundingBoxLeft - (cw - m.width) / 2 + 1) + 'px';
  }

  /* one flip: the top half falls forward through 180deg and lands on the bottom half */
  flip(c, next, D = 52, from = 0) {
    return new Promise((res) => {
      const old = c.dataset.ch; this.cancel(c);
      c.querySelector('.t b').textContent = next;
      const f = this.flap(old, next); c.appendChild(f);
      const bounce = D > 100;
      f.animate(
        bounce
          ? [{ transform: `rotateX(${from}deg)`, easing: 'cubic-bezier(.5,0,.85,.5)' }, { transform: 'rotateX(-180deg)', offset: 0.8, easing: 'ease-out' }, { transform: 'rotateX(-172deg)', offset: 0.9, easing: 'ease-in' }, { transform: 'rotateX(-180deg)' }]
          : [{ transform: `rotateX(${from}deg)` }, { transform: 'rotateX(-180deg)' }],
        { duration: D, easing: bounce ? 'linear' : 'cubic-bezier(.5,0,.85,.5)', fill: 'forwards' }
      ).onfinish = () => { c.querySelector('.b b').textContent = next; c.dataset.ch = next; f.remove(); res(); };
    });
  }
  async spinTo(word, stagger = 70) {
    const w = this.pad(word);
    await Promise.all(this.cells.map(async (c, k) => {
      await wait(k * stagger);
      /* letters-only moves keep the A-Z drum; digits get their own stretch of drum */
      const drum = /\d/.test(c.dataset.ch + w[k]) ? DRUM_NUM : DRUM;
      let i = drum.indexOf(c.dataset.ch); const j = drum.indexOf(w[k]);
      if (j < 0 || i < 0) { if (c.dataset.ch !== w[k]) await this.flip(c, w[k]); return; } // unsupported character: never loop
      while (i !== j) { i = (i + 1) % drum.length; await this.flip(c, drum[i]); }
    }));
  }

  /* hints: the top half lifts and falls forward 72deg every 9s, shows the next letter, settles back */
  hint(k) {
    const c = this.cells[k]; if (this.busyCell(c) || !this.eligible(k)) return;
    c.querySelector('.t b').textContent = this.nxt(k);
    const f = this.flap(c.dataset.ch, this.nxt(k)); c.appendChild(f);
    const a = f.animate([{ transform: 'rotateX(0)', easing: 'cubic-bezier(.2,.8,.3,1)' }, { transform: 'rotateX(-72deg)', offset: 0.24 }, { transform: 'rotateX(-72deg)', offset: 0.62, easing: 'cubic-bezier(.4,0,.8,.5)' }, { transform: 'rotateX(5deg)', offset: 0.86, easing: 'ease-out' }, { transform: 'rotateX(0)' }], { duration: 1500 });
    c._h = { a, f };
    const end = () => { if (c._h && c._h.f === f) { f.remove(); c.querySelector('.t b').textContent = c.dataset.ch; c._h = null; } };
    a.onfinish = end; a.oncancel = end;
  }
  cancel(c) {
    if (c._h) { const { a, f } = c._h; c._h = null; a.onfinish = a.oncancel = null; a.cancel(); f.remove(); c.querySelector('.t b').textContent = c.dataset.ch; }
  }
  hold(k) {
    const c = this.cells[k]; if (this.locked || c._f || !this.eligible(k)) return;
    this.cancel(c); if (c._hold) return;
    c.querySelector('.t b').textContent = this.nxt(k);
    const f = this.flap(c.dataset.ch, this.nxt(k));
    f.style.transition = 'transform .3s cubic-bezier(.3,.9,.4,1)'; c.appendChild(f); c._hold = f;
    requestAnimationFrame(() => requestAnimationFrame(() => { if (c._hold === f) f.style.transform = 'rotateX(-72deg)'; }));
  }
  release(k) {
    const c = this.cells[k], f = c._hold; if (!f) return;
    c._hold = null; f.style.transform = 'rotateX(0)';
    setTimeout(() => { f.remove(); if (!this.busyCell(c)) c.querySelector('.t b').textContent = c.dataset.ch; }, 310);
  }
  tick() {
    if (!this.hints || this.locked || document.hidden || reduced()) return;
    const el = this.cells.map((_, k) => k).filter((k) => this.eligible(k) && !this.busyCell(this.cells[k]));
    if (!el.length) return;
    this.hint(el[(Math.random() * el.length) | 0]);
  }

  matched() { return this.cells.every((_, k) => this.origin[k] === this.target[k] || this.s[k] === 1); }
  async click(k) {
    const c = this.cells[k]; if (this.locked || c._f) return;
    if (this.origin[k] === this.target[k]) { c.classList.remove('nudge'); void c.offsetWidth; c.classList.add('nudge'); return; }
    c._f = true;
    const next = this.nxt(k); let from = 0;
    if (c._hold) { c._hold.remove(); c._hold = null; from = -72; }
    this.cancel(c);
    if (reduced()) this.set(c, next); else await this.flip(c, next, 200, from);
    this.s[k] ^= 1; this.labels(); c._f = false;
    if (!this.locked && this.matched()) await this.activate();
  }
  async activate() {
    this.locked = true;
    this.row.classList.add('cue1');
    if (!reduced()) await wait(1250);
    this.row.classList.remove('cue1');
    try { await this.onActivate(this.otherHref); } finally { this.locked = false; }
  }
}

if (!customElements.get('flap-board')) customElements.define('flap-board', FlapBoard);
