/* ring.js v1 — the "sections ring": a full-screen arc of big cards (Jarvis, Home, Daily Grid, Timetable, Exceptions,
   Gym, More) with a round close button in the middle, laid out along the X axis like the reference picture.
   How it opens (two ways, as requested):
     1. the three-lines button opens the normal side drawer (unchanged, see drawer.css);
     2. Jarvis opens this ring: say or type "show sections", "open the menu", "navigate"... or press the
        Sections button on the Jarvis card on the homepage. Code hook: window.openSectionsRing().
   The ring only navigates with the existing switchTab(); it never changes any data. It is built the first time it is
   opened, uses transforms and opacity only (no blur, no filters), and respects Lite mode and reduced motion.
   Keys: Left/Right move, Enter picks, Esc or the X closes, PageUp/PageDown or swipe flips pages, 1-7 pick a slot.
   Console: sectionsRing.open()  sectionsRing.close()  sectionsRing.sections */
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
var MORE = { id: '@more', name: 'More', sub: 'Access more sections', c: 'm' };
var BACK = { id: '@back', name: 'Back', sub: 'Previous sections', c: 'm' };
var MAIN = { id: '@main', name: 'Main', sub: 'Back to the first page', c: 'm' };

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

/* ---------- state ---------- */
var S = { built: false, open: false, page: 0, pages: [], per: 7, el: null, stage: null, rail: null, cards: [], hub: null, busy: false, lastFocus: null, drag: null, wheelAt: 0, closeT: 0 };
function $(id) { return D.getElementById(id); }
function calm() {
    try { if (typeof fxCalm === 'function' && fxCalm()) return true; } catch (e) { }
    return R.classList.contains('fx-lite') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function curTab() { var b = D.querySelector('#drawer .nav-btn.active'); return b ? b.getAttribute('data-tab') : 'home'; }
function badgeOf(s) {
    if (!s.badge) return '';
    var b = $(s.badge); if (!b || b.hidden || b.style.display === 'none') return '';
    var t = (b.textContent || '').trim(); return t && t !== '0' ? t : '';
}

/* ---------- how many slots fit, and which sections sit on which page ---------- */
function perPage() { var w = innerWidth; return w >= 1000 ? 7 : w >= 600 ? 7 : 5; }
function buildPages() {
    S.per = perPage();
    var k = S.per - 2, list = SECTIONS.slice(), pages = [], i = 0, n = Math.ceil(list.length / k);
    for (var p = 0; p < n; p++) {
        var chunk = list.slice(p * k, p * k + k), page = [];
        page.push(p === 0 ? JARVIS : BACK);
        chunk.forEach(function (s) { page.push(s); });
        page.push(p === n - 1 ? (n > 1 ? MAIN : MORE) : MORE);
        pages.push(page);
    }
    S.pages = pages;
}

/* ---------- geometry: cards sit on a circle whose top is the middle card ---------- */
function layout() {
    var st = S.stage; if (!st) return;
    var W = st.clientWidth || innerWidth, H = st.clientHeight || 360, n = S.cards.length;
    var narrow = W < 640;
    var cw, ch, Rr, span;
    if (narrow) {                                           // phone: slim tall cards, gentle fan, nothing clipped
        cw = Math.floor((W - 44 - 4 * (n - 1)) / n); ch = Math.round(cw * 1.6); Rr = W * 1.25; span = cw + 4;
    } else {                                                // tablet / desktop: big cards like the reference
        cw = Math.max(146, Math.min(196, W / 7.9)); ch = cw * 1.06; Rr = Math.max(560, W * .58);
        span = Math.min(cw * 1.13, (W - cw - 24) / Math.max(1, n - 1));
    }
    var da = span / Rr, mid = (n - 1) / 2;
    var apexY = 8;
    var maxSag = Rr * (1 - Math.cos(da * mid));
    var railApex = apexY + ch + (narrow ? 12 : 16);                  // top of the rail = just under the middle card
    var hubGap = narrow ? 52 : 70;
    var needH = apexY + ch + Math.max(maxSag + 18, hubGap + (narrow ? 52 : 66));
    st.style.setProperty('--cw', cw.toFixed(0) + 'px'); st.style.setProperty('--ch', ch.toFixed(0) + 'px');
    st.style.height = Math.max(needH, narrow ? 300 : 380).toFixed(0) + 'px';
    var sh = st.clientHeight || needH;
    var hubX = W / 2, hubY = railApex + hubGap;
    S.cards.forEach(function (c, i) {
        var a = (i - mid) * da, x = W / 2 + Math.sin(a) * Rr, y = apexY + ch / 2 + Rr * (1 - Math.cos(a));
        c.el.style.setProperty('--tx', (x - cw / 2).toFixed(1) + 'px');
        c.el.style.setProperty('--ty', (y - ch / 2).toFixed(1) + 'px');
        c.el.style.setProperty('--a', (a * 180 / Math.PI).toFixed(2) + 'deg');
        c.el.style.setProperty('--hx', (hubX - cw / 2).toFixed(1) + 'px');
        c.el.style.setProperty('--hy', (hubY - ch / 2).toFixed(1) + 'px');
        c.el.style.setProperty('--d', (Math.abs(i - mid) * 55 + 70) + 'ms');
        c.el.style.setProperty('--z', String(100 - Math.round(Math.abs(i - mid) * 10)));
    });
    // the curved rail under the cards: an SVG arc through the bottom of every card
    var cy = apexY + ch / 2 + Rr, rr = cy - railApex;                 // circle centre sits Rr below the middle card; the rail is a smaller concentric arc under the cards
    var cx = W / 2, endA = Math.min(da * mid + .14, 1.2);
    var ex = Math.sin(endA) * rr, ey = cy - Math.cos(endA) * rr;
    var d = 'M' + (cx - ex).toFixed(1) + ',' + ey.toFixed(1) + ' A' + rr.toFixed(1) + ',' + rr.toFixed(1) + ' 0 0 1 ' + (cx + ex).toFixed(1) + ',' + ey.toFixed(1);
    if (S.rail) {
        S.rail.setAttribute('viewBox', '0 0 ' + W + ' ' + sh);
        var paths = S.rail.querySelectorAll('path[data-arc]');
        for (var i = 0; i < paths.length; i++) paths[i].setAttribute('d', d);
        var hub = S.rail.querySelector('[data-hubglow]'); if (hub) { hub.setAttribute('cx', hubX); hub.setAttribute('cy', hubY); }
    }
    if (S.hub) { S.hub.style.left = hubX + 'px'; S.hub.style.top = hubY + 'px'; }
}

/* ---------- build / render ---------- */
function build() {
    if (S.built) return;
    var root = D.createElement('div');
    root.id = 'sx-ring'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Sections');
    root.innerHTML =
        '<div class="sx-bg" data-sx="bg"></div><div class="sx-glow" aria-hidden="true"></div><div class="sx-scan" aria-hidden="true"></div>' +
        '<div class="sx-top"><span class="sx-kicker" id="sx-kicker">SECTIONS</span><span class="sx-title" id="sx-title">Where to, sir?</span></div>' +
        '<div class="sx-stage" id="sx-stage">' +
            '<svg class="sx-rail" id="sx-rail" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs>' +
                '<linearGradient id="sxRailG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="s0" stop-opacity="0"/><stop offset=".2" class="s1"/><stop offset=".5" class="s2"/><stop offset=".8" class="s1"/><stop offset="1" class="s0" stop-opacity="0"/></linearGradient></defs>' +
                '<path data-arc class="sx-arc-glow" fill="none" stroke="url(#sxRailG)" stroke-width="10" stroke-linecap="round" opacity=".28"/>' +
                '<path data-arc class="sx-arc" fill="none" stroke="url(#sxRailG)" stroke-width="2.2" stroke-linecap="round" pathLength="1"/>' +
                '<path data-arc class="sx-arc-ticks" fill="none" stroke-width="9" stroke-dasharray="1 11"/></svg>' +
            '<div class="sx-cards" id="sx-cards"></div>' +
            '<button type="button" class="sx-hub" id="sx-hub" aria-label="Close sections"><i class="sx-hub-r1"></i><i class="sx-hub-r2"></i><span class="sx-hub-x">' + icon('close', 30) + '</span></button>' +
        '</div>' +
        '<div class="sx-foot"><button type="button" class="sx-arrow" id="sx-prev" aria-label="Previous sections">' + icon('@back', 18) + '</button><div class="sx-dots" id="sx-dots" aria-hidden="true"></div><button type="button" class="sx-arrow" id="sx-next" aria-label="Next sections" style="transform:scaleX(-1)">' + icon('@back', 18) + '</button></div>';
    D.body.appendChild(root);
    S.el = root; S.stage = $('sx-stage'); S.rail = $('sx-rail'); S.hub = $('sx-hub');
    S.built = true;

    /* events */
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    root.addEventListener('pointerdown', dragStart);
    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerup', dragEnd);
    root.addEventListener('pointercancel', function () { S.drag = null; });
    root.addEventListener('wheel', onWheel, { passive: true });
    var rs = 0; window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { if (S.open) { var old = S.per; buildPages(); if (old !== S.per) { S.page = Math.min(S.page, S.pages.length - 1); render(false); } else layout(); } }, 120); });
}
function render(animate) {
    var page = S.pages[S.page] || S.pages[0], host = $('sx-cards'), cur = curTab();
    S.cards = [];
    host.innerHTML = page.map(function (s, i) {
        var bd = badgeOf(s), isCur = s.id === cur;
        return '<button type="button" class="sx-card' + (isCur ? ' cur' : '') + '" data-id="' + esc(s.id) + '" data-c="' + s.c + '" data-i="' + i + '" style="--i:' + i + '" aria-label="' + esc(s.name) + '. ' + esc(s.sub) + '">' +
            '<span class="sx-frame" aria-hidden="true"></span><span class="sx-bolt b1" aria-hidden="true"></span><span class="sx-bolt b2" aria-hidden="true"></span>' +
            '<span class="sx-ico">' + icon(s.id, 40) + '</span><span class="sx-name">' + esc(s.name) + '</span><span class="sx-sub">' + esc(s.sub) + '</span>' +
            (bd ? '<span class="sx-badge">' + esc(bd) + '</span>' : '') + (i === 0 || i === page.length - 1 ? '' : '<span class="sx-key" aria-hidden="true">' + i + '</span>') + '</button>';
    }).join('');
    var els = host.children;
    for (var i = 0; i < els.length; i++) S.cards.push({ el: els[i], s: page[i] });
    if (S.cards.length) S.cards[Math.floor((S.cards.length - 1) / 2)].el.classList.add('mid');
    $('sx-dots').innerHTML = S.pages.map(function (p, i) { return '<i class="' + (i === S.page ? 'on' : '') + '"></i>'; }).join('');
    $('sx-prev').style.visibility = S.page > 0 ? 'visible' : 'hidden';
    $('sx-next').style.visibility = S.page < S.pages.length - 1 ? 'visible' : 'hidden';
    $('sx-kicker').textContent = S.pages.length > 1 ? 'SECTIONS · ' + (S.page + 1) + ' / ' + S.pages.length : 'SECTIONS';
    layout();
    if (animate) { S.el.classList.remove('on'); void S.el.offsetWidth; requestAnimationFrame(function () { S.el.classList.add('on'); }); }
}

/* ---------- open / close ---------- */
function open(page) {
    if (S.open) return;
    build(); buildPages();
    var jv = $('jv-close'); try { if (jv && $('jv-panel') && !$('jv-panel').hidden) jv.click(); } catch (e) { }   // tidy: close the Jarvis panel behind
    try { if (typeof closeDrawer === 'function') closeDrawer(); } catch (e) { }
    S.page = Math.max(0, Math.min(S.pages.length - 1, page || 0));
    S.lastFocus = D.activeElement; S.open = true;
    clearTimeout(S.closeT);
    S.el.hidden = false; S.el.classList.remove('out', 'on');
    D.body.classList.add('sx-open');
    render(false);
    void S.el.offsetWidth;
    requestAnimationFrame(function () {
        S.el.classList.add('on');
        var f = S.stage.querySelector('.sx-card.cur') || S.stage.querySelector('.sx-card:nth-child(2)') || S.stage.querySelector('.sx-card');
        try { if (f) f.focus({ preventScroll: true }); } catch (e) { }
    });
}
function close(cb) {
    if (!S.open) { if (cb) cb(); return; }
    S.open = false; S.drag = null;
    S.el.classList.add('out'); S.el.classList.remove('on');
    D.body.classList.remove('sx-open');
    clearTimeout(S.closeT);
    S.closeT = setTimeout(function () {
        S.el.hidden = true; S.el.classList.remove('out');
        try { if (S.lastFocus && S.lastFocus.focus) S.lastFocus.focus({ preventScroll: true }); } catch (e) { }
        if (cb) cb();
    }, calm() ? 20 : 420);
}
function goPage(p) {
    if (S.busy || p < 0 || p >= S.pages.length || p === S.page) return;
    S.busy = true; S.el.classList.add('flip');
    setTimeout(function () {
        S.page = p; render(false);
        S.el.classList.remove('on'); void S.el.offsetWidth; S.el.classList.add('on');
        S.el.classList.remove('flip'); S.busy = false;
        var f = S.stage.querySelector('.sx-card:nth-child(2)'); try { if (f) f.focus({ preventScroll: true }); } catch (e) { }
    }, calm() ? 10 : 200);
}
function pick(card) {
    var id = card.getAttribute('data-id');
    if (id === '@more') return goPage(S.page + 1);
    if (id === '@back') return goPage(S.page - 1);
    if (id === '@main') return goPage(0);
    card.classList.add('pick');
    close(function () {
        if (id === '@jarvis') { var m = $('jv-mic'); if (m) m.click(); return; }
        try { switchTab(id); } catch (e) { console.warn('sectionsRing: switchTab failed for', id, e); }
    });
}

/* ---------- input ---------- */
function onClick(e) {
    var t = e.target;
    if (t.closest && t.closest('#sx-hub')) return close();
    if (t.closest && t.closest('#sx-prev')) return goPage(S.page - 1);
    if (t.closest && t.closest('#sx-next')) return goPage(S.page + 1);
    var c = t.closest ? t.closest('.sx-card') : null;
    if (c) { if (S.dragMoved) { S.dragMoved = false; return; } return pick(c); }
    if (t.getAttribute && t.getAttribute('data-sx') === 'bg' || t === S.el || (t.classList && (t.classList.contains('sx-stage') || t.classList.contains('sx-top')))) close();
}
function focusSlot(i) { var c = S.cards[i]; if (c) try { c.el.focus({ preventScroll: true }); } catch (e) { } }
function onKey(e) {
    var k = e.key, idx = S.cards.map(function (c) { return c.el; }).indexOf(D.activeElement);
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); return close(); }
    if (k === 'ArrowRight') { e.preventDefault(); if (idx < 0) focusSlot(1); else if (idx < S.cards.length - 1) focusSlot(idx + 1); else goPage(S.page + 1); }
    else if (k === 'ArrowLeft') { e.preventDefault(); if (idx < 0) focusSlot(1); else if (idx > 0) focusSlot(idx - 1); else goPage(S.page - 1); }
    else if (k === 'PageDown') { e.preventDefault(); goPage(S.page + 1); }
    else if (k === 'PageUp') { e.preventDefault(); goPage(S.page - 1); }
    else if (k === 'Home') { e.preventDefault(); focusSlot(0); }
    else if (k === 'End') { e.preventDefault(); focusSlot(S.cards.length - 1); }
    else if (/^[1-9]$/.test(k) && S.cards[+k] && +k < S.cards.length - 1) { e.preventDefault(); pick(S.cards[+k].el); }
    else if (k === 'Tab') {       // keep focus inside the ring
        var all = S.el.querySelectorAll('button:not([hidden])'), vis = [].filter.call(all, function (b) { return b.offsetParent !== null && b.style.visibility !== 'hidden'; });
        if (!vis.length) return; var f0 = vis[0], f1 = vis[vis.length - 1];
        if (e.shiftKey && D.activeElement === f0) { e.preventDefault(); f1.focus(); } else if (!e.shiftKey && D.activeElement === f1) { e.preventDefault(); f0.focus(); }
    }
}
function dragStart(e) { if (e.pointerType === 'mouse' && e.button !== 0) return; S.drag = { x: e.clientX, y: e.clientY }; S.dragMoved = false; }
function onMove(e) {
    if (S.drag && Math.abs(e.clientX - S.drag.x) > 12) S.dragMoved = true;
    var c = e.target.closest ? e.target.closest('.sx-card') : null;
    if (c && e.pointerType !== 'touch') {           // light follows the pointer on the card you point at
        var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px'); c.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    }
}
function dragEnd(e) {
    if (!S.drag) return; var dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y; S.drag = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.4) { S.dragMoved = true; goPage(S.page + (dx < 0 ? 1 : -1)); }
}
function onWheel(e) {
    var now = Date.now(); if (now - S.wheelAt < 600) return;
    var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 28) return; S.wheelAt = now; goPage(S.page + (d > 0 ? 1 : -1));
}

/* ---------- public ---------- */
window.openSectionsRing = function (page) { open(page || 0); };
window.closeSectionsRing = function () { close(); };
window.toggleSectionsRing = function () { S.open ? close() : open(0); };
window.sectionsRing = { open: window.openSectionsRing, close: window.closeSectionsRing, toggle: window.toggleSectionsRing, sections: SECTIONS, icon: icon, version: 1 };
})();
