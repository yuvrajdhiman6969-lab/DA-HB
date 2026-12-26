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
    { id: 'reading',      name: 'Reading',         sub: 'Books and pages',              c: 'd' },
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
    reading: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zv14"/>',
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
    el.innerHTML = '<div class="sx-floor" aria-hidden="true"></div><div class="sx-cards"></div>' +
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
             '<span class="sx-in"><span class="sx-frame" aria-hidden="true"></span><span class="sx-ico">' + icon(s.id, 40) + '<i></i><i></i><i></i></span>' +
            '<span class="sx-name">' + esc(s.name) + '</span><span class="sx-sub">' + esc(s.sub) + '</span>' +
            '<span class="sx-id">SEC ' + (i < 10 ? '0' : '') + i + '</span><span class="sx-eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>' +
            '<span class="sx-open-pill">' + (s.id === cur ? 'You are here' : 'Open ›') + '</span>' +
            (bd ? '<span class="sx-badge">' + esc(bd) + '</span>' : '') + '</span></button>';
    }).join('');
    S.cards = [].slice.call(host.children);
}
function layout() {
    var W = S.el.clientWidth, H = S.el.clientHeight, narrow = W < 640;
    var foot = 130;                                        /* close button + app status bar */
    var ch = Math.min(310, (H - foot) * .62, (narrow ? W * .46 : W * .19) * 1.38);
    var cw = ch / 1.38, r = Math.max(W * .78, 460), span = cw * (narrow ? 1.02 : 1.14);
    var vis = Math.min(narrow ? 2 : 3, N / 2 - 1), sag = r * (1 - Math.cos(vis * span / r));
    var top = Math.max(ch * .34, (H - foot - ch - sag) * .7 + ch * .1);
    S.g = { W: W, cw: cw, ch: ch, r: r, da: span / r, span: span, vis: vis, top: top };
    S.el.style.setProperty('--cw', cw + 'px'); S.el.style.setProperty('--ch', ch + 'px');
    wheel(W, H, r, ch, span / r, top);
    S.el.style.setProperty('--hub', Math.min(H - 92, top + ch * 1.08 + 56) + 'px');
    var R2 = r + ch * .82, ey = top + ch / 2 + r - Math.sqrt(Math.max(0, R2 * R2 - W * W / 4));
    S.el.style.clipPath = "path('M0 " + ey + "A" + R2 + " " + R2 + " 0 0 1 " + W + " " + ey + "V" + H + "H0Z')";
}
/* mechanical wheel engine: one canvas, animates only while the wheel is open */
function wheel(W, H, r, h, a, top) {
    var c = D.createElement('canvas'), dp = Math.min(1.5, window.devicePixelRatio || 1), x = c.getContext('2d');
    c.width = W * dp; c.height = H * dp; c.style.cssText = 'width:' + W + 'px;height:' + H + 'px'; x.scale(dp, dp);
    var box = S.el.querySelector('.sx-floor'); box.innerHTML = ''; box.appendChild(c);
    var col = getComputedStyle(S.el).getPropertyValue('--cc').trim() || '60,170,255';
    S.m = { x: x, W: W, H: H, r: r, h: h, a: a, cx: W / 2, cy: top + h / 2 + r, hy: Math.min(H - 92, top + h * 1.08 + 56) + 23, col: col,
        boost: 0, sparks: [], last: S.pos, moving: false, flash: 0 };
}
function draw(t) {
    var m = S.m; if (!m) return;
    var x = m.x, r = m.r, h = m.h, a = m.a, cx = m.cx, cy = m.cy, hy = m.hy, ph = -S.pos * a, v = S.pos - m.last, moving = Math.abs(v) > .002, i;
    m.last = S.pos;
    function ink(o) { return 'rgba(' + m.col + ',' + o + ')'; }
    function P(R, g) { return [cx + R * Math.sin(g), cy - R * Math.cos(g)]; }
    function stroke(w, s) { x.lineWidth = w; x.strokeStyle = s; x.stroke(); }
    function line(p, q, w, s) { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); stroke(w, s); }
    function dot(p, R, s) { x.beginPath(); x.arc(p[0], p[1], R, 0, 7); x.fillStyle = s; x.fill(); }
    function arc(R, w, s, dash, off) { x.beginPath(); x.arc(cx, cy, Math.max(8, R), -2.75, -.39); x.setLineDash(dash || []); x.lineDashOffset = off || 0; stroke(w, s); x.setLineDash([]); }
    function steel(R, w) { var g = x.createRadialGradient(cx, cy, Math.max(1, R - w / 2), cx, cy, R + w / 2); ['#0a1322', '#8ea8cc', '#24385a', '#e6f2ff', '#142238'].forEach(function (c, j) { g.addColorStop(j / 4, c); }); arc(R, w, g); }
    function each(step, fn) { for (var g = ph % step - Math.ceil(1.15 / step) * step; g < 1.15; g += step) fn(g); }
    x.clearRect(0, 0, m.W, m.H); x.lineCap = 'butt';
    /* sockets, cross braces and hydraulic pistons */
    each(a, function (g) {
        var f = Math.abs(g) < a / 2, i1 = r - h * 1.5, base = P(i1, g), mid = P(r - h * 1.18, g), tip = P(r - h * (f ? .76 : .9), g);
        x.beginPath(); x.arc(cx, cy, r + h * .62, g - a * .46 - 1.5708, g + a * .46 - 1.5708); x.arc(cx, cy, r - h * .62, g + a * .46 - 1.5708, g - a * .46 - 1.5708, true); x.closePath();
        x.fillStyle = ink(f ? .24 : .07); x.fill(); stroke(f ? 3 : 1, ink(f ? 1 : .45));
        line(mid, P(r - h * .95, g + a / 2), 2, ink(.4)); line(mid, P(r - h * .95, g - a / 2), 2, ink(.4));
        line(base, mid, 18, '#1b2c49'); line(base, mid, 10, '#3d5880'); line(mid, tip, 7, '#c4d8f2');
        [base, mid, tip].forEach(function (p) { dot(p, 8, '#9db4d4'); dot(p, 4, f ? '#fff' : ink(1)); });
        if (f) dot(P(i1 + h * .74 * (t / 700 % 1), g), 5, '#fff');
    });
    /* rims, teeth, bolts, energy channel */
    steel(r - h * .72, h * .15); steel(r + h * .7, h * .09); steel(r - h * 1.52, h * .11);
    arc(r - h * .64, 2, ink(1)); arc(r - h * .8, 1, ink(.8));
    arc(r - h * .9, 16, ink(.14)); arc(r - h * .9, 5, ink(1), [34, 22], -t * .07 - ph * r);
    arc(r - h * 1.02, 11, ink(.45), [4, 9], ph * r * 1.5 + t * .025); arc(r - h * 1.66, 3, ink(.8), [60, 14, 8, 14], -ph * r * 2);
    each(a / 10, function (g) { line(P(r + h * .74, g), P(r + h * .82, g), 9, '#56739c'); });
    each(a / 4, function (g) { var p = P(r - h * .72, g); dot(p, 5, '#e6f2ff'); dot(p, 2.2, '#0b1628'); });
    /* Mark VII: twin repulsors, live power conduits, JARVIS waveform */
    var gx = Math.max(150, Math.min(290, m.W * .3)), py = Math.min(hy + 26, m.H - 98), wy = Math.min(hy + 112, m.H - 24);
    m.boost = Math.min(1, m.boost * .94 + Math.abs(v) * 5);
    x.textAlign = 'center'; x.font = '700 11px Rajdhani, monospace';
    [-1, 1].forEach(function (s) {
        var px = cx + s * gx, k, q, pw = .75 + .25 * Math.sin(t / 240 + s);
        function ring(R, from, len, w, col) { x.beginPath(); x.arc(px, py, R, from, from + len); stroke(w, col); }
        for (k = -1; k < 2; k += 2) {
            x.beginPath(); x.moveTo(cx + s * 72, hy + k * 14); x.bezierCurveTo(cx + s * gx * .55, hy + k * 46, cx + s * gx * .6, py + k * 10, px - s * 66, py + k * 10);
            stroke(7, ink(.18)); x.setLineDash([16, 14]); x.lineDashOffset = -t * (.09 + m.boost * .2); stroke(3, ink(1)); x.setLineDash([]);
        }
        x.beginPath(); x.moveTo(cx + s * 72, hy);
        for (k = 1; k < 10; k++) x.lineTo(cx + s * (72 + (gx - 134) * k / 10), hy + (py - hy) * k / 10 + (Math.random() - .5) * (8 + 20 * m.boost));
        x.lineTo(px - s * 62, py); stroke(1.2, '#e8f8ff');
        var g = x.createRadialGradient(px, py, 2, px, py, 86); g.addColorStop(0, '#fff'); g.addColorStop(.2, ink(.7 * pw + .3 * m.boost)); g.addColorStop(1, ink(0)); dot([px, py], 86, g);
        dot([px, py], 47, 'rgba(4,14,30,.82)');
        for (k = 0; k < 10; k++) ring(35, k * .6283 + s * (t * .0009 + S.pos), .46, 13, k % 5 ? ink(.9) : '#eaf8ff');
        for (k = 0; k < 3; k++) { q = -s * t * .0016 + k * 2.094; ring(54, q, 1.3, 4, ink(1)); ring(63, -q, .7, 2, '#cfe8ff'); }
        ring(47, 0, 7, 2, '#9db4d4'); ring(24, 0, 7, 2, '#dff4ff');
        var charge = Math.round(90 + 10 * pw);
        ring(71, 2.356, 4.712 * charge / 100, 3, ink(1));
        dot([px, py], 10 + 3 * pw + 7 * m.boost, '#fff');
        x.fillStyle = '#dff4ff'; x.fillText('REPULSOR ' + (s < 0 ? 'L  ' : 'R  ') + charge + '%', px, py + 86);
        if (Math.abs(v) > .012 && m.sparks.length < 90) for (i = 0; i < 3; i++) m.sparks.push({ x: px, y: py, u: (Math.random() - .5) * 9, v: -Math.random() * 6, l: 1 });
    });
    for (i = -20; i <= 20; i++) { var z = 3 + Math.abs(Math.sin(t / 170 + i * .55) * Math.cos(t / 410 + i * .2)) * (24 + 20 * m.boost) * (1 - Math.abs(i) / 24); line([cx + i * 5, wy - z / 2], [cx + i * 5, wy + z / 2], 2.5, ink(.9)); }
    x.textAlign = 'left';
    /* reactor core around the close button */
    var glow = x.createRadialGradient(cx, hy, 8, cx, hy, 96); glow.addColorStop(0, ink(.85)); glow.addColorStop(1, ink(0)); dot([cx, hy], 96, glow);
    dot([cx, hy], 62, '#061022');
    for (i = 0; i < 12; i++) { var q = i * .5236 + t * .0007 + S.pos * .8; x.beginPath(); x.arc(cx, hy, 48, q, q + .34); stroke(15, i % 3 ? ink(.8) : '#dff4ff'); }
    for (i = 0; i < 14; i++) { var s2 = t * .0025 - i * .09; x.beginPath(); x.arc(cx, hy, 70, s2, s2 + .09); stroke(9, ink(.8 - i * .055)); }
    x.beginPath(); x.arc(cx, hy, 61, 0, 7); stroke(3, '#9db4d4'); x.beginPath(); x.arc(cx, hy, 80, 0, 7); x.setLineDash([3, 8]); x.lineDashOffset = t * .02; stroke(3, ink(.9)); x.setLineDash([]);
    /* targeting brackets on the front card */
    var bw = h * .48 + 8 + 4 * Math.sin(t / 260), bh = h * .6 + 4 * Math.sin(t / 260), by = cy - r;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (k) { var px = cx + k[0] * bw, py = by + k[1] * bh; line([px, py], [px - k[0] * 28, py], 3, '#fff'); line([px, py], [px, py - k[1] * 28], 3, '#fff'); });
    /* lock-in shockwave and sparks */
    if (m.moving && !moving) m.flash = 1;
    m.moving = moving;
    x.globalCompositeOperation = 'lighter';
    if (m.flash > 0) { x.beginPath(); x.arc(cx, hy, 66 + (1 - m.flash) * 260, 0, 7); stroke(8 * m.flash, ink(m.flash)); m.flash -= .03; }
    m.sparks = m.sparks.filter(function (p) { p.x += p.u; p.y += p.v; p.v += .28; p.l -= .035; if (p.l <= 0) return false; line([p.x, p.y], [p.x - p.u * 2, p.y - p.v * 2], 2, 'rgba(255,230,180,' + p.l + ')'); return true; });
    x.globalCompositeOperation = 'source-over';
    x.font = '700 11px Rajdhani, monospace'; x.fillStyle = ink(1);
    x.fillText('AZIMUTH ' + Math.round(mod(S.pos) / N * 360) + '°  ·  SEC ' + Math.round(mod(S.pos)) % N + '  ·  ' + (moving ? 'ROTATING' : 'LOCKED'), 14, m.H - 10);
}
/* reference wheel: the metal is painted once and reused, only the light moves (keeps FPS high) */
function metal(m) {
    var c = D.createElement('canvas'); c.width = m.x.canvas.width; c.height = m.x.canvas.height;
    var x = c.getContext('2d'), r = m.r, h = m.h, cx = m.cx, cy = m.cy, hy = m.hy, blue = 'rgb(' + m.col + ')'; x.scale(c.width / m.W, c.width / m.W);
    function path(px, py, R, w, s, a, b) { x.beginPath(); x.arc(px, py, Math.max(1, R), a, b); x.lineWidth = w; x.strokeStyle = s; x.stroke(); }
    function arc(R, w, s, g, d) { path(cx, cy, R, w, s, g === undefined ? -2.75 : g - d - 1.5708, g === undefined ? -.39 : g + d - 1.5708); }
    function steel(R, w) { var g = x.createRadialGradient(cx, cy, R - w / 2, cx, cy, R + w / 2); ['#050b16', '#e8f2ff', '#4b648c', '#17263f', '#9fb6d8', '#050b16'].forEach(function (q, j) { g.addColorStop(j / 5, q); }); arc(R, w, g); }
    function disc(px, R) { x.beginPath(); x.arc(px, hy, R, 0, 7); x.fillStyle = '#040b18'; x.fill(); }
    x.beginPath(); x.arc(cx, cy, r + h * .75, 0, 7); x.fillStyle = 'rgba(3,9,20,.97)'; x.fill(); arc(r, h * 1.18, 'rgba(5,14,32,.94)'); steel(r + h * .69, h * .13); steel(r - h * .68, h * .1); steel(r - h * .88, h * .12);
    x.shadowColor = blue; x.shadowBlur = 16;
    [r + h * .78, r + h * .6, r - h * .61, r - h * .96].forEach(function (R) { arc(R, 3, blue); });
    [175, 215].forEach(function (R) { path(cx, hy + 40, R, 12, '#2b4266', 3.14, 6.28); path(cx, hy + 40, R + 9, 2, blue, 3.14, 6.28); });
    [-2.6, -.64, .64, 2.6].forEach(function (n) { arc(r + h * .72, h * .18, '#c9d8ee', n * m.a, .018); });
    disc(cx, 100); path(cx, hy, 98, 12, '#8ea6c8', 0, 7); path(cx, hy, 86, 3, blue, 0, 7); path(cx, hy, 57, 8, '#c9d8ee', 0, 7); path(cx, hy, 49, 3, blue, 0, 7);
    [-104, 104].forEach(function (d) { disc(cx + d, 34); path(cx + d, hy, 33, 7, '#8ea6c8', 0, 7); path(cx + d, hy, 39, 2, blue, 0, 7); });
    return c;
}
function drawRef(t) {
    var m = S.m; if (!m) return;
    if (!m.bg) { m.bg = metal(m); m.t0 = t; var st = 'position:absolute;left:0;top:0;width:' + m.W + 'px;height:' + m.H + 'px'; m.bg.style.cssText = st; m.x.canvas.style.cssText = st; m.x.canvas.before(m.bg); }
    var x = m.x, r = m.r, h = m.h, a = m.a, cx = m.cx, cy = m.cy, hy = m.hy, i, g;
    var k = calm() ? 1 : Math.min(1, (t - m.t0) / 800), moving = Math.abs(S.target - S.pos) > .002 || !!S.drag;
    function ink(o) { return 'rgba(' + m.col + ',' + o + ')'; }
    function stroke(w, s) { x.lineWidth = w; x.strokeStyle = s; x.stroke(); }
    function P(R, q) { return [cx + R * Math.sin(q), cy - R * Math.cos(q)]; }
    x.clearRect(0, 0, m.W, m.H); /* the metal is its own canvas now, so it is never redrawn */
    for (i = -5; i <= 5; i++) { g = (i + .5 - (S.pos - Math.floor(S.pos))) * a; var p = P(r - h * .6, g), q = P(r + h * .59, g); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); stroke(6, ink(.18)); stroke(2, ink(.9)); }
    [[r + h * .69, 1], [r - h * .88, -1], [r + h * .78, -1]].forEach(function (v) {
        x.setLineDash([90, 280]); x.lineDashOffset = -t * .16 * v[1] - S.pos * a * r;
        x.beginPath(); x.arc(cx, cy, v[0], -1.5708 - 1.18 * k, -1.5708 + 1.18 * k); stroke(9, ink(.3)); stroke(3, '#e8f8ff'); x.setLineDash([]);
    });
    for (i = 0; i < 12; i++) { g = i * .5236 + t * .0006 + S.pos * .8; x.beginPath(); x.arc(cx, hy, 72, g, g + .36 * k); stroke(16, i % 3 ? ink(.85) : '#e8f8ff'); }
    x.setLineDash([3, 9]); x.lineDashOffset = t * .025; x.beginPath(); x.arc(cx, hy, 92, 0, 7); stroke(4, '#cfeaff'); x.setLineDash([]);
    for (i = 0; i < 3; i++) { g = -t * .0018 + i * 2.094; x.beginPath(); x.arc(cx, hy, 42, g, g + 1.1); stroke(3, ink(1)); }
    if (m.moving && !moving) m.flash = 1; m.moving = moving;
    if (m.flash > 0) { x.beginPath(); x.arc(cx, hy, 100 + (1 - m.flash) * 240, 3.14, 6.28); stroke(9 * m.flash, ink(m.flash)); m.flash -= .03; }
    x.font = '700 12px Rajdhani, monospace'; x.fillStyle = '#040b18';
    x.fillRect(0, m.H - 28, 310, 28); x.fillRect(m.W - 270, m.H - 28, 270, 28); x.fillStyle = '#8fdcff';
    x.fillText('AZIMUTH ' + Math.round(mod(S.pos) / N * 360) + '°  •  SEC ' + Math.round(mod(S.pos)) % N + '  •  ' + (moving ? 'ROTATING' : 'LOCKED'), 18, m.H - 10);
    x.fillText('REPULSOR R  100%', m.W - 254, m.H - 10);
    for (i = 0; i < 20; i++) { x.globalAlpha = .45 + .55 * Math.abs(Math.sin(t / 300 - i * .3)); x.fillRect(m.W - 132 + i * 6, m.H - 20, 3, 11); } x.globalAlpha = 1;
}
function run(t) { cancelAnimationFrame(S.mr); if (!S.open) return; drawRef(t || 0); if (!calm()) S.mr = requestAnimationFrame(run); }
function paint() {
    var g = S.g;
    if (calm()) drawRef(0);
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
    var last = 0;
    S.raf = requestAnimationFrame(function step(t) {
        var dt = last ? Math.min(50, t - last) : 16.7; last = t; S.raf = 0;
        var diff = S.target - S.pos;
        S.pos = calm() || Math.abs(diff) < .002 ? S.target : S.pos + diff * (1 - Math.pow(1 - (+localStorage.getItem('y7_spin') || .16), dt / 16.7));
        paint();
        if (S.pos !== S.target) S.raf = requestAnimationFrame(step);
    });
}
function turn(n) { S.target = Math.round(S.target) + n; spin(); }

function menuState(on) { var b = $('menu-btn'); if (b) { b.classList.toggle('open', on); b.setAttribute('aria-expanded', String(on)); } }
function open() {
    if (S.open) return;
    build();
    try { if ($('jv-panel') && !$('jv-panel').hidden) $('jv-close').click(); } catch (e) { }
    try { closeDrawer(); } catch (e) { }
    clearTimeout(S.closeT); S.open = true; S.target = 0; S.pos = calm() ? 0 : -4;
    S.el.hidden = false; render(); layout(); paint(); menuState(true); spin(); S.mr = requestAnimationFrame(run);
    void S.el.offsetWidth; S.el.classList.add('on'); R.classList.add('sx-open');
}
function close(cb) {
    if (!S.open) return;
    S.open = false; S.drag = null; cancelAnimationFrame(S.raf); S.raf = 0; menuState(false);
    S.el.classList.remove('on'); R.classList.remove('sx-open');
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
function down(e) { S.moved = false; if (e.button) return; cancelAnimationFrame(S.raf); S.raf = 0; S.drag = { x: e.clientX, p: S.pos, lx: e.clientX, t: e.timeStamp, v: 0 }; }
function move(e) {
    var c = e.pointerType !== 'touch' && e.target.closest('.sx-card');
    if (c) { var b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        c.style.setProperty('--ry', ((x - .5) * 18).toFixed(1) + 'deg'); c.style.setProperty('--rx', ((.5 - y) * 14).toFixed(1) + 'deg');
        c.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); c.style.setProperty('--my', (y * 100).toFixed(0) + '%'); }
    var d = S.drag; if (!d) return;
    if (!S.moved && Math.abs(e.clientX - d.x) > 8) { S.moved = true; try { S.el.setPointerCapture(e.pointerId); } catch (x) { } }
    if (!S.moved) return;
    d.v = (e.clientX - d.lx) / Math.max(1, e.timeStamp - d.t); d.lx = e.clientX; d.t = e.timeStamp;
    S.pos = S.target = d.p - (e.clientX - d.x) / S.g.span; if (!S.pq) S.pq = requestAnimationFrame(function () { S.pq = 0; paint(); });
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
/* page stays usable while the wheel is open: D.addEventListener('pointerdown', function (e) { if (S.open && !S.el.contains(e.target) && !e.target.closest('#menu-btn')) close(); }); */
D.addEventListener('keydown', function (e) { if (S.open && e.key === 'Escape') close(); });

/* frame saver: cards that are off screen stop animating until they scroll back */
var io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('off-view', !e.isIntersecting); }); });
setInterval(function () { D.querySelectorAll('.bn-card:not([data-io]),.dash-card:not([data-io])').forEach(function (c) { c.dataset.io = 1; io.observe(c); }); }, 1500);
/* gym helper: today's session first, tap an exercise to tick it off */
var gymAll = false, done = {};
try { done = JSON.parse(localStorage.getItem('dos_gymdone')) || {}; } catch (e) { }
function gymKey(c) { var d = c.closest('#gym-grid-cols > *'), n = c.querySelector('.gym-ex-chip-name'); return (d.textContent.match(/\d{1,2} [A-Z][a-z]{2}/) || [''])[0] + '|' + (n || c).textContent.trim(); }
function gymUI() {
    var g = $('gym-grid-cols'); if (!g || !g.children.length) return;
    var bar = $('gx-bar'); if (!bar) { bar = D.createElement('div'); bar.id = 'gx-bar'; g.before(bar); bar.onclick = function (e) { if (e.target.closest('button')) { gymAll = !gymAll; gymUI(); } }; }
    var now = new Date(), key = now.getDate() + ' ' + now.toLocaleString('en-US', { month: 'short' }), days = [].slice.call(g.children);
    var today = days.filter(function (d) { return (' ' + d.textContent).indexOf(key) > -1 && new RegExp('(^|\\D)' + key).test(d.textContent); })[0];
    days.forEach(function (d) { d.hidden = !gymAll && !!today && d !== today; if (d.hidden) d.style.setProperty('display', 'none', 'important'); else d.style.removeProperty('display'); });
    var total = 0, got = 0;
    g.querySelectorAll('.gym-ex-chip').forEach(function (c) { var on = !!done[gymKey(c)]; c.classList.toggle('gx-done', on); if (!c.closest('[hidden]')) { total++; if (on) got++; } });
    bar.innerHTML = (today ? '<button type="button">' + (gymAll ? 'Today only' : 'Full week') + '</button>' : '') + '<span>' + got + ' / ' + total + ' done</span><progress max="' + (total || 1) + '" value="' + got + '"></progress>';
}
D.addEventListener('click', function (e) {
    var c = e.target.closest('#gym-grid-cols .gym-ex-chip'); if (!c || e.target.closest('button,input,select,a')) return;
    var k = gymKey(c); if (done[k]) delete done[k]; else done[k] = 1;
    try { localStorage.setItem('dos_gymdone', JSON.stringify(done)); } catch (x) { }
    gymUI();
    var day = c.closest('#gym-grid-cols > *'); if (done[k] && !day.querySelector('.gym-ex-chip:not(.gx-done)')) flash('Session complete', 'Every exercise ticked');
});
if ($('gym-grid-cols')) { new MutationObserver(gymUI).observe($('gym-grid-cols'), { childList: true }); gymUI(); }
/* finishing touches: section banner, call-outs, tap ripple */
function flash(title, sub) {
    var l = $('login-screen'), hit = D.elementFromPoint(innerWidth / 2, innerHeight / 2); if (l && hit && l.contains(hit)) return;
    var f = $('hud-flash'); if (f) f.remove();
    f = D.createElement('div'); f.id = 'hud-flash'; f.setAttribute('role', 'status'); f.innerHTML = '<small></small><b></b>';
    f.firstChild.textContent = sub; f.lastChild.textContent = title; D.body.appendChild(f);
    setTimeout(function () { f.remove(); }, 1600);
}
window.hudFlash = flash;
var lastTab = (D.querySelector('.section.active') || {}).id;
var tabWatch = new MutationObserver(function () {
    var a = D.querySelector('.section.active'); if (!a || a.id === lastTab) return; lastTab = a.id;
    var s = SECTIONS.filter(function (x) { return 'tab-' + x.id === a.id; })[0]; if (s) flash(s.name, s.sub);
});
D.querySelectorAll('.section').forEach(function (s) { tabWatch.observe(s, { attributes: true, attributeFilter: ['class'] }); });
D.addEventListener('pointerdown', function (e) {
    if (!e.target.closest || !e.target.closest('button, .gym-ex-chip')) return;
    var r = D.createElement('span'); r.className = 'hud-rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    D.body.appendChild(r); setTimeout(function () { r.remove(); }, 600);
}, true);
window.openSectionsRing = open;
window.closeSectionsRing = function () { close(); };
window.toggleSectionsRing = function () { S.open ? close() : open(); };
window.sectionsRing = { open: open, close: window.closeSectionsRing, toggle: window.toggleSectionsRing, sections: SECTIONS, icon: icon, version: 2 };
})();
