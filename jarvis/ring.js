/* ring.js v2: the sections wheel. Three-lines button or Jarvis opens it. Drag, scroll or arrow keys turn it. */
(function () {
'use strict';
var D = document, R = D.documentElement;

/* ---------- the sections, in the same order as the side drawer ---------- */
var SECTIONS = [
    { id: 'home',         name: 'Home',            sub: 'Your dashboard at a glance',   c: 'a' },
    { id: 'tick',         name: 'Daily Grid',      sub: 'Track your daily progress',    c: 'b' },
    { id: 'timetable',    name: 'Timetable',       sub: 'View your schedule and plan your day', c: 'c', badge: 'dr-bdg-tt' },
    { id: 'exceptions',   name: 'Exceptions',      sub: 'Handle exceptions and overrides', c: 'd' },
    { id: 'gym',          name: 'Gym',             sub: 'Track workouts and fitness',   c: 'e' },
    { id: 'holo',         name: 'Holo Room',       sub: 'Body scan and muscle map',     c: 'a' },
    { id: 'wardrobe',     name: 'Wardrobe',        sub: 'Clothes and outfits',          c: 'b' },
    { id: 'laundry',      name: 'Laundry',         sub: 'Wash cycle tracker',           c: 'c', badge: 'wd-badge' },
    { id: 'soul',         name: 'Soul Timer',      sub: 'Deep work focus sessions',     c: 'd' },
    { id: 'punishment',   name: 'Punishment',      sub: 'Penalties you owe',            c: 'e', badge: 'dr-bdg-pun' },
    { id: 'report',       name: 'Reports',         sub: 'Your numbers over time',       c: 'a' },
    { id: 'insights',     name: 'Insights',        sub: 'Patterns and analytics',       c: 'b' },
    { id: 'hard-truth',   name: 'Hard Truth',      sub: 'The no-excuses reality check', c: 'c' },
    { id: 'achievements', name: 'Achievements',    sub: 'Badges and milestones',        c: 'd' },
    { id: 'aar',          name: 'Weekly AAR',      sub: 'Weekly after-action review',   c: 'e' },
    { id: 'dates',        name: 'Important Dates', sub: 'Exams, deadlines and events',  c: 'a', badge: 'dr-bdg-dates' },
    { id: 'settings',     name: 'Settings',        sub: 'Preferences and sync',         c: 'b' }
];
var JARVIS = { id: '@jarvis', name: 'Jarvis', sub: 'Ask anything', c: 'j' };
/* ---------- icons: one tidy outline set, drawn on a 24px grid ---------- */
var IC = {
    '@jarvis': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/><circle cx="12" cy="12" r="1.9" fill="currentColor" stroke="none"/>',
    home: '<path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M5.8 9.6V20h12.4V9.6"/><path d="M10 20v-5.4h4V20"/>',
    tick: '<rect x="3.5" y="3.5" width="4.6" height="4.6" rx="1.2"/><rect x="9.7" y="3.5" width="4.6" height="4.6" rx="1.2"/><rect x="15.9" y="3.5" width="4.6" height="4.6" rx="1.2"/><rect x="3.5" y="9.7" width="4.6" height="4.6" rx="1.2"/><rect x="9.7" y="9.7" width="4.6" height="4.6" rx="1.2"/><rect x="15.9" y="9.7" width="4.6" height="4.6" rx="1.2"/><rect x="3.5" y="15.9" width="4.6" height="4.6" rx="1.2"/><rect x="9.7" y="15.9" width="4.6" height="4.6" rx="1.2"/>',
    timetable: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="16.4" cy="15.6" r="3.4"/><path d="M16.4 14v1.7l1.1.7"/>',
    exceptions: '<path d="M12 3.6 21.2 19.4H2.8z"/><path d="M12 10v4.4"/><circle cx="12" cy="16.9" r=".7" fill="currentColor"/>',
    gym: '<path d="M6.5 7v10M3.5 9.2v5.6M17.5 7v10M20.5 9.2v5.6M6.5 12h11"/>',
    holo: '<path d="M12 3 20 7.6v8.8L12 21l-8-4.6V7.6z"/><path d="M12 12 4 7.6M12 12l8-4.4M12 12v9"/>',
    wardrobe: '<path d="M12 6.2a2.2 2.2 0 1 1 2.2 2.2c-1.2.4-2.2 1-2.2 2.2L3 16.6c-.9.5-.5 1.9.6 1.9h16.8c1.1 0 1.5-1.4.6-1.9L12 10.6"/>',
    laundry: '<rect x="4" y="3" width="16" height="18" rx="2.6"/><circle cx="12" cy="13.2" r="4.6"/><path d="M8 6.6h2.4M14.6 6.6H16"/><path d="M9.7 13.6c.9-.9 1.7.9 2.6 0s1.7-.9 2.4 0"/>',
    soul: '<circle cx="12" cy="13" r="8"/><path d="M12 8.6V13l3 2M9.5 2.8h5"/>',
    punishment: '<path d="M13.4 2.8 5.2 13.4h6l-1 7.8 8.6-11.2h-6.2z"/>',
    report: '<path d="M6 3.5h8.2L19 8.3V20.5H6z"/><path d="M14 3.5V8.6h5"/><path d="M9 17v-3M12 17v-5M15 17v-2"/>',
    insights: '<path d="M3.5 19.5h17"/><path d="M5 15.4 9.4 10l3.2 3.2L19 6.4"/><path d="M15 6.4h4v4"/>',
    'hard-truth': '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><path d="M12 1.6v3.2M12 19.2v3.2M1.6 12h3.2M19.2 12h3.2"/>',
    achievements: '<path d="M8 4h8v5.4a4 4 0 0 1-8 0z"/><path d="M8 6H4.6c0 3 1.4 4.6 3.6 4.9M16 6h3.4c0 3-1.4 4.6-3.6 4.9"/><path d="M12 13.4V17M8.4 20.5h7.2M9.6 17h4.8"/>',
    aar: '<path d="M20 8.2A8.4 8.4 0 0 0 5.4 6.6L3.6 8.4"/><path d="M3.6 4v4.4H8"/><path d="M4 15.8a8.4 8.4 0 0 0 14.6 1.6l1.8-1.8"/><path d="M20.4 20v-4.4H16"/>',
    dates: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="m12 12.4.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1L9 14.6l2.1-.3z"/>',
    settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/>',
    '@more': '<rect x="4" y="4" width="6.6" height="6.6" rx="1.8"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.8" transform="rotate(12 16.7 7.3)"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.8"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.8"/>',
    '@back': '<path d="M14.5 5 7.5 12l7 7"/><path d="M8 12h12"/>',
    '@main': '<path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M5.8 9.6V20h12.4V9.6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>'
};
function icon(id, sz) { return '<svg class="sx-ic" viewBox="0 0 24 24" width="' + (sz || 24) + '" height="' + (sz || 24) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[id] || IC.home) + '</svg>'; }

function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
/* ---------- the wheel: one endless loop, Jarvis starts in the centre ---------- */
var ITEMS = [JARVIS].concat(SECTIONS), N = ITEMS.length;
var S = { el: null, cards: [], open: false, pos: 0, target: 0, raf: 0, g: null, drag: null, moved: false, timer: 0, closeT: 0 };
function $(id) { return D.getElementById(id); }
function calm() { return R.classList.contains('fx-lite') || matchMedia('(prefers-reduced-motion: reduce)').matches; }
function mod(v) { return ((v % N) + N) % N; }
function off(i) { var o = mod(i - S.pos); return o > N / 2 ? o - N : o; }
function curTab() { var b = D.querySelector('#drawer .nav-btn.active'); return b ? b.getAttribute('data-tab') : 'home'; }
function badgeOf(s) { var b = s.badge && $(s.badge); if (!b || b.hidden || b.style.display === 'none') return ''; var t = b.textContent.trim(); return t !== '0' ? t : ''; }

function build() {
    if (S.el) return;
    var el = S.el = D.createElement('div');
    el.id = 'sx-ring'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Sections');
    el.innerHTML = '<div class="sx-floor" aria-hidden="true"><i></i><i></i></div><div class="sx-cards"></div>' +
        '<button type="button" class="sx-btn sx-prev" aria-label="Turn left">' + icon('@back', 20) + '</button>' +
        '<button type="button" class="sx-btn sx-hub" aria-label="Close sections">' + icon('close', 28) + '</button>' +
        '<button type="button" class="sx-btn sx-next" aria-label="Turn right">' + icon('@back', 20) + '</button>';
    D.body.appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', onKey);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', function () { if (S.open) { layout(); paint(); } });
}
function render() {
    var cur = curTab(), host = S.el.querySelector('.sx-cards');
    host.innerHTML = ITEMS.map(function (s, i) {
        var bd = badgeOf(s);
        return '<button type="button" class="sx-card' + (s.id === '@jarvis' ? ' jv' : '') + '" data-i="' + i + '" aria-label="' + esc(s.name + '. ' + s.sub) + '">' +
             '<span class="sx-in"><span class="sx-frame" aria-hidden="true"></span><span class="sx-ico">' + icon(s.id, 40) + '</span>' +
            '<span class="sx-name">' + esc(s.name) + '</span><span class="sx-sub">' + esc(s.sub) + '</span>' +
            '<span class="sx-open-pill">' + (s.id === cur ? 'You are here' : 'Open ›') + '</span>' +
            (bd ? '<span class="sx-badge">' + esc(bd) + '</span>' : '') + '</span></button>';
    }).join('');
    S.cards = [].slice.call(host.children);
}
function layout() {
    var W = S.el.clientWidth, H = S.el.clientHeight, narrow = W < 640;
    var foot = 130;                                        /* close button + app status bar */
    var ch = Math.min(310, (H - foot) * .62, (narrow ? W * .46 : W * .19) * 1.38);
    var cw = ch / 1.38, r = Math.max(W * .74, 460), span = cw * (narrow ? 1.02 : 1.1);
    var vis = Math.min(narrow ? 2 : 3, N / 2 - 1), sag = r * (1 - Math.cos(vis * span / r));
    var top = Math.max(ch * .1, (H - foot - ch - sag) * .7 + ch * .1);
    S.g = { W: W, cw: cw, ch: ch, r: r, da: span / r, span: span, vis: vis, top: top };
    S.el.style.setProperty('--cw', cw + 'px'); S.el.style.setProperty('--ch', ch + 'px');
    S.el.style.setProperty('--hub', Math.min(H - 92, top + ch * 1.08 + 56) + 'px');
}
function paint() {
    var g = S.g;
    S.cards.forEach(function (c, i) {
        var o = off(i), d = Math.abs(o), a = o * g.da;
        var alpha = Math.max(0, Math.min(1, g.vis + 1 - d));
        var sc = 1 + .14 * Math.max(0, 1 - d) - .035 * Math.min(d, 3);
        var x = g.W / 2 + Math.sin(a) * g.r - g.cw / 2, y = g.top + g.r * (1 - Math.cos(a));
        c.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + (a * 57.3).toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
        c.style.opacity = alpha; c.style.visibility = alpha ? 'visible' : 'hidden';
        c.style.zIndex = 100 - Math.round(d * 10);
        c.classList.toggle('front', d < .5);
    });
}
function spin() {
    cancelAnimationFrame(S.raf);
    (function step() {
        var diff = S.target - S.pos;
        S.pos = calm() || Math.abs(diff) < .002 ? S.target : S.pos + diff * .16;
        paint();
        if (S.pos !== S.target) S.raf = requestAnimationFrame(step);
    })();
}
function turn(n) { S.target = Math.round(S.target) + n; spin(); }

function menuState(on) { var b = $('menu-btn'); if (b) { b.classList.toggle('open', on); b.setAttribute('aria-expanded', String(on)); } }
function open() {
    if (S.open) return;
    build();
    try { if ($('jv-panel') && !$('jv-panel').hidden) $('jv-close').click(); } catch (e) { }
    try { closeDrawer(); } catch (e) { }
    clearTimeout(S.closeT); S.open = true; S.pos = S.target = 0;
    S.el.hidden = false; render(); layout(); paint(); menuState(true);
    void S.el.offsetWidth; S.el.classList.add('on');
}
function close(cb) {
    if (!S.open) return;
    S.open = false; S.drag = null; cancelAnimationFrame(S.raf); menuState(false);
    S.el.classList.remove('on');
    S.closeT = setTimeout(function () { S.el.hidden = true; if (typeof cb === 'function') cb(); }, calm() ? 20 : 340);
}
function pick(s) {
    close(function () {
        if (s.id === '@jarvis') { var m = $('jv-mic'); if (m) m.click(); return; }
        try { switchTab(s.id); } catch (e) { console.warn('sectionsRing: switchTab failed for', s.id, e); }
    });
}
function onClick(e) {
    if (S.moved) { S.moved = false; return; }
    var t = e.target.closest('button'); if (!t) return;
    if (t.classList.contains('sx-hub')) close();
    else if (t.classList.contains('sx-prev')) turn(-1);
    else if (t.classList.contains('sx-next')) turn(1);
    else pick(ITEMS[+t.getAttribute('data-i')]);
}
function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault(); turn(e.key === 'ArrowLeft' ? -1 : 1);
        var c = S.cards[mod(S.target)]; c.style.visibility = 'visible'; c.focus({ preventScroll: true });
    }
}
function down(e) { S.moved = false; if (e.button) return; cancelAnimationFrame(S.raf); S.drag = { x: e.clientX, p: S.pos, lx: e.clientX, t: e.timeStamp, v: 0 }; }
function move(e) {
    var c = e.pointerType !== 'touch' && e.target.closest('.sx-card');
    if (c) { var b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        c.style.setProperty('--ry', ((x - .5) * 18).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 14).toFixed(1) + 'deg');
        c.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); c.style.setProperty('--my', (y * 100).toFixed(0) + '%'); }
    var d = S.drag; if (!d) return;
    if (!S.moved && Math.abs(e.clientX - d.x) > 8) { S.moved = true; try { S.el.setPointerCapture(e.pointerId); } catch (x) { } }
    if (!S.moved) return;
    d.v = (e.clientX - d.lx) / Math.max(1, e.timeStamp - d.t); d.lx = e.clientX; d.t = e.timeStamp;
    S.pos = S.target = d.p - (e.clientX - d.x) / S.g.span; paint();
}
function up(e) {
    var d = S.drag; if (!d) return; S.drag = null;
    var fling = e.timeStamp - d.t < 100 ? d.v * 180 / S.g.span : 0;
    S.target = Math.round(S.pos - Math.max(-4, Math.min(4, fling))); spin();
}
function onWheel(e) {
    e.preventDefault();
    var v = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    S.target += Math.max(-1, Math.min(1, v / 160)); spin();
    clearTimeout(S.timer); S.timer = setTimeout(function () { turn(0); }, 160);
}

/* the three-lines button opens this wheel instead of the side drawer (caught before any older handler) */
window.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#menu-btn')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    S.open ? close() : open();
}, true);
/* tapping the page above the wheel closes it */
D.addEventListener('pointerdown', function (e) { if (S.open && !S.el.contains(e.target) && !e.target.closest('#menu-btn')) close(); });
D.addEventListener('keydown', function (e) { if (S.open && e.key === 'Escape') close(); });

window.openSectionsRing = open;
window.closeSectionsRing = function () { close(); };
window.toggleSectionsRing = function () { S.open ? close() : open(); };
window.sectionsRing = { open: open, close: window.closeSectionsRing, toggle: window.toggleSectionsRing, sections: SECTIONS, icon: icon, version: 2 };
})();
