// Menus, cards and the heads-up display. Plain DOM over the canvas, so text stays crisp and readable aloud.
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in props) { const v = props[k]; if (k === 'class') e.className = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const svg = (d, vb = 24) => h('span', { class: 'ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${vb} ${vb}">${d}</svg>` });
export const ICON = {
  pause: () => svg('<rect x="6" y="5" width="4.2" height="14" rx="1.6"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.6"/>'),
  gear: () => svg('<path d="M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Zm9 5.2-2 .5-.8 1.9 1.1 1.8-1.7 1.7-1.8-1.1-1.9.8-.5 2h-2.8l-.5-2-1.9-.8-1.8 1.1-1.7-1.7 1.1-1.8-.8-1.9-2-.5v-2.8l2-.5.8-1.9-1.1-1.8 1.7-1.7L8.2 5.8l1.9-.8.5-2h2.8l.5 2 1.9.8 1.8-1.1 1.7 1.7-1.1 1.8.8 1.9 2 .5Z"/>'),
  back: () => svg('<path d="M14.8 5.2 8 12l6.8 6.8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  star: (on) => svg(`<path class="${on ? 'on' : 'off'}" ${on ? 'style="fill:url(#starglow)"' : ''} stroke-linejoin="round" d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.3l-6 3.3 1.3-6.7-5-4.7 6.8-.8Z"/>${on ? '<path class="hi" d="M11.6 5l-1.8 4.3-4.6.7 3.9.7 1.9-1.6Z"/>' : ''}`),
};
export class UI {
  constructor(root) { this.root = root; this.live = h('div', { class: 'sr', 'aria-live': 'polite' }); root.append(this.live); this.layer = h('div', { class: 'layer' }); root.append(this.layer); this.icons = {}; }
  say(t) { this.live.textContent = t; }
  clear() { this.layer.replaceChildren(); }
  icon(name, cls = '') { return h('img', { src: this.icons[name], class: 'pic ' + cls, alt: '', draggable: 'false' }); }
  btn(label, fn, cls = '', extra = {}) { return h('button', { class: 'btn ' + cls, type: 'button', onclick: (e) => { this.tap && this.tap(); fn(e); }, ...extra }, label); }
  round(icon, label, fn) { return h('button', { class: 'round', type: 'button', 'aria-label': label, onclick: (e) => { this.tap && this.tap(); fn(e); } }, icon); }
  // A card over a soft veil. Resolves nothing; caller closes it.
  card(kids, { cls = '', label = '', onclose } = {}) {
    const back = document.activeElement, c = h('div', { class: 'card ' + cls, role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, kids), v = h('div', { class: 'veil ' + (cls.includes('low') ? 'low' : '') }, c);
    v.addEventListener('keydown', (e) => { if (e.key === 'Escape' && onclose) { e.stopPropagation(); onclose(); } if (e.key === 'Tab') { const f = [...c.querySelectorAll('button,input')].filter((x) => !x.disabled); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } });
    v.esc = onclose; this.root.append(v); requestAnimationFrame(() => { v.classList.add('in'); (c.querySelector('.btn.main') || c.querySelector('button'))?.focus({ preventScroll: true }); });
    return { el: c, close: () => { v.classList.remove('in'); v.classList.add('out'); setTimeout(() => v.remove(), 260); if (back && back.isConnected) back.focus?.({ preventScroll: true }); } };
  }
  stars(n, cls = '') { return h('div', { class: 'stars ' + cls, role: 'img', 'aria-label': `${n} of 3 stars` }, [0, 1, 2].map((i) => ICON.star(i < n))); }
  toggle(label, on, fn) { const b = h('button', { class: 'toggle', type: 'button', role: 'switch', 'aria-checked': String(on), onclick: () => { on = !on; b.setAttribute('aria-checked', String(on)); fn(on); this.tap && this.tap(); } }, h('span', {}, label), h('i', {})); return b; }
}
