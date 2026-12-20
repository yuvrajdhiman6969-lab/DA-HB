/* bento.js v1 — "Bento" homepage for Discipline OS (Stay Hard + Mark VII).
   Builds a grid of red / black glass cards on the Home tab, modelled on the reference planner screenshots:
     hero (date, greeting, today ring, countdown to the new year) · Clear your head (capture) · Today console (habits)
     · Water glass · Month · Week in numbers · Streaks · Quote + player · Briefing · Top 3 · One line a day.
   Additive and safe:
     - It never replaces the old Home functions. It wraps renderHomePage(), lets the old code run first,
       then READS the result (habit rows, quote, briefing) and draws it again as cards. Every tick, water add,
       quote change and attendance fix keeps going through the original code, so nothing is lost or duplicated.
     - The old Home blocks stay in the page, hidden by bento.css only after this script has built the grid.
       If this file fails to load, the old homepage simply shows.
     - New things it stores use their own keys only (bento_inbox, bento_top3_<date>, bento_line_<date>).
     - Honours Lite mode, the perf governor (html.fx-mid), prefers-reduced-motion and hidden tabs.
   Console:  bento.render()   bento.rebuild()   bento.version */
(function () {
'use strict';
var D = document, R = D.documentElement;
var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var MARKS = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 300, 365, 500, 1000];
var CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>';
var CHIPS = ['plan tomorrow', 'drink 3L water', 'revise 90 min', 'call home sat 10am'];
var INBOX_KEY = 'bento_inbox', MAX_INBOX = 60, SHOW_INBOX = 6;

var S = {
    built: false, grid: null, dyn: {}, cache: {}, prevHab: null, lastWrap: 0, lastDay: '',
    raf: 0, clock: 0, rec: null, lineT: 0, qCache: '', obs: null, obsQ: null, obsT: 0
};

/* ---------- tiny helpers ---------- */
function $(id) { return D.getElementById(id); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function safe(fn, fb) { try { var v = fn(); return v == null ? fb : v; } catch (e) { return fb; } }
function calm() {
    try { if (typeof fxCalm === 'function' && fxCalm()) return true; } catch (e) { }
    return R.classList.contains('fx-lite') || R.classList.contains('fx-mid');
}
function lsGet(k, fb) { try { var v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
function lsGetRaw(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
function lsSetRaw(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { } }
function buzz(ms) { try { if (!calm() && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
function say(msg, kind) { try { if (typeof toast === 'function') toast(msg, kind || 'info'); } catch (e) { } }
function nextMark(n) { for (var i = 0; i < MARKS.length; i++) if (MARKS[i] > n) return MARKS[i]; return n + 100; }
function prevMark(n) { var p = 0; for (var i = 0; i < MARKS.length; i++) { if (MARKS[i] <= n) p = MARKS[i]; else break; } return p; }
function stripEmoji(name) {
    var em = '', rest = String(name || '');
    try {
        var m = new RegExp('^((?:\\p{Extended_Pictographic}\\uFE0F?\\u200D?)+)\\s*([\\s\\S]*)$', 'u').exec(rest);
        if (m) { em = m[1]; rest = m[2]; }
    } catch (e) { }
    return { em: em, text: rest || name };
}

/* =====================================================
   1. READERS: pull today's state out of the old Home output
===================================================== */
function readRows() {
    var out = [];
    var nodes = D.querySelectorAll('#home-console .th-row');
    for (var i = 0; i < nodes.length; i++) {
        var r = nodes[i], cl = r.classList;
        var nm = r.querySelector('.th-name'), st = r.querySelector('.th-st');
        out.push({
            hid: r.getAttribute('data-hid') || '', rest: cl.contains('rest'), on: cl.contains('on'),
            bad: cl.contains('bad'), exc: cl.contains('exc'),
            name: nm ? nm.textContent : '', st: st ? st.textContent : ''
        });
    }
    return out;
}
function scoreOf(d) {
    var s = safe(function () { return dayHabitScore(d); }, { done: 0, possible: 0 });
    var pct = s.possible ? clamp(Math.round(Math.max(0, s.done) / s.possible * 100), 0, 100) : 0;
    return { done: s.done, possible: s.possible, pct: pct };
}
function sod(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

/* =====================================================
   2. CARD HTML
===================================================== */
function heroHTML(rows) {
    var now = new Date(), today = sod(now);
    var sc = scoreOf(today);
    var dayN = safe(function () { return Math.floor((today - sod(parseISO(getStartISO()))) / 864e5) + 1; }, 0);
    var ny = new Date(now.getFullYear() + 1, 0, 1), left = Math.round((ny - today) / 864e5);
    var y0 = new Date(now.getFullYear(), 0, 1), span = Math.round((ny - y0) / 864e5);
    var yPct = clamp((Math.round((today - y0) / 864e5) + 1) / span, 0, 1);
    var h = now.getHours();
    var hi = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Late night';
    var tag = R.getAttribute('data-theme') === 'goggins' ? 'Stay hard.' : 'All systems online.';
    var open = null, tot = 0, dn = 0;
    rows.forEach(function (r) { if (r.rest) return; tot++; if (r.on || r.exc) dn++; else if (!open && !r.bad) open = r; });
    var nxt = open ? 'Next up: <b>' + esc(stripEmoji(open.name).text) + '</b>' : (tot ? 'Everything is locked in. <b>Do not get comfortable.</b>' : 'Nothing due today.');
    var off = (326.7 * (1 - sc.pct / 100)).toFixed(1);
    return '<div class="bn-hero-top"><span class="bn-wd">' + DAYS[now.getDay()] + '</span>' +
        '<span class="bn-clock"><i class="bn-live"></i><span id="bn-clock-t">--:--:--</span></span></div>' +
        '<div class="bn-hero-mid"><div style="min-width:0"><div class="bn-date">' + MON[now.getMonth()] + '<em>' + now.getDate() + '</em></div>' +
        '<div class="bn-greet">' + hi + '. ' + tag + '</div><div class="bn-next">' + nxt + '</div></div>' +
        '<div class="bn-ring' + (sc.pct >= 100 ? ' full' : '') + '" role="img" aria-label="Today ' + sc.pct + ' percent done">' +
        '<svg viewBox="0 0 120 120"><defs><linearGradient id="bnRingGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd08a"/><stop offset=".55" stop-color="#ff7a3d"/><stop offset="1" stop-color="#e32b25"/></linearGradient></defs>' +
        '<circle class="bn-ring-tk" cx="60" cy="60" r="44"/><circle class="bn-ring-bg" cx="60" cy="60" r="52"/>' +
        '<circle class="bn-ring-fg" cx="60" cy="60" r="52" data-off="' + off + '"/></svg>' +
        '<div class="bn-ring-in"><b><span data-count="' + sc.pct + '">' + sc.pct + '</span><small>%</small></b><span>today</span></div></div></div>' +
        '<div class="bn-hero-bot"><div class="bn-hero-row"><span><b>' + left + '</b> days to ' + ny.getFullYear() + '</span><span>' + (dayN >= 1 ? 'Day <b>' + dayN + '</b> · ' : '') + MON[now.getMonth()] + ' ' + now.getFullYear() + '</span></div>' +
        '<div class="bn-bar"><i data-sx="' + yPct.toFixed(3) + '"></i></div>' +
        '<div class="bn-hero-row"><button class="bn-link" data-act="start-date">Change start date</button><span><b>' + dn + '/' + tot + '</b> locked</span></div></div>';
}

function habitsHTML(rows) {
    if (!rows.length) return '<div class="bn-empty">Loading today…</div>';
    var tot = 0, dn = 0;
    var html = rows.map(function (r, i) {
        var p = stripEmoji(r.name), cls = r.rest ? 'rest' : r.on ? 'on' : r.exc ? 'exc' : r.bad ? 'bad' : '';
        if (!r.rest) { tot++; if (r.on || r.exc) dn++; }
        var inner = '<span class="bn-ck">' + CHECK + '</span><span class="bn-em">' + esc(p.em || '•') + '</span><span class="bn-hn">' + esc(p.text) + '</span><span class="bn-hs">' + esc(r.st) + '</span>';
        if (r.rest || !r.hid) return '<div class="bn-hab ' + cls + '" style="--k:' + i + '">' + inner + '</div>';
        return '<button type="button" class="bn-hab ' + cls + '" style="--k:' + i + '" data-act="habit" data-hid="' + esc(r.hid) + '" aria-label="' + esc(p.text) + ', ' + esc(r.st) + '">' + inner + '</button>';
    }).join('');
    var pct = tot ? dn / tot : 0;
    return '<div class="bn-bar thin"><i data-sx="' + pct.toFixed(3) + '"></i></div><div class="bn-habs">' + html + '</div>' +
        '<div class="bn-foot">Tap a row to cycle it. Gym, classes and scrolling cycle through their own states.</div>';
}
function habitsNote(rows) {
    var tot = 0, dn = 0;
    rows.forEach(function (r) { if (r.rest) return; tot++; if (r.on || r.exc) dn++; });
    return '<b>' + dn + '/' + tot + '</b> locked';
}

function waterHTML() {
    var goal = safe(function () { return WATER_GOAL_ML; }, 3000);
    var ml = safe(function () {
        return typeof waterToday === 'function' ? waterToday() : waterMl(localStorage.getItem(habitKeyFor(sod(new Date()), 'water')));
    }, 0);
    var now = new Date(), hr = now.getHours() + now.getMinutes() / 60;
    var exp = Math.round(goal * Math.min(1, Math.max(0, (hr - 7) / 15)) / 250) * 250, gap = exp - ml;
    var done = ml >= goal, late = !done && gap >= 500;
    var status = done ? 'Goal reached' : late ? safe(function () { return waterFmt(gap); }, gap + 'ml') + ' behind pace' : 'On pace';
    var n = Math.max(1, Math.round(goal / 500)), full = Math.floor(ml / 500), dots = '';
    for (var i = 0; i < n; i++) dots += '<i class="' + (i < full ? 'on' : '') + '"></i>';
    var empty = (100 - clamp(ml / goal, 0, 1) * 100).toFixed(1);
    var fmt = function (v) { return safe(function () { return waterFmt(v); }, (v / 1000) + 'L'); };
    var btns = typeof decWaterAdd === 'function'
        ? '<div class="bn-w-btns"><button type="button" class="bn-btn sm" data-act="water" data-ml="250">+250</button><button type="button" class="bn-btn sm" data-act="water" data-ml="500">+500</button><button type="button" class="bn-btn ghost sm" data-act="water" data-ml="-250" aria-label="Undo 250 millilitres">Undo</button></div>' : '';
    return '<div class="bn-w-body"><div class="bn-glass" role="img" aria-label="' + fmt(ml) + ' of ' + fmt(goal) + '"><div class="bn-liquid" data-ty="' + empty + '"></div><i class="bn-bub" style="left:14px"></i><i class="bn-bub"></i><i class="bn-bub"></i><i class="bn-bub"></i></div>' +
        '<div class="bn-w-read"><div class="bn-big">' + fmt(ml) + '<small>/ ' + fmt(goal) + '</small></div><div class="bn-dots">' + dots + '</div>' +
        '<div class="bn-sub ' + (done ? 'ok' : late ? 'late' : '') + '">' + esc(status) + '</div></div></div>' + btns;
}

function monthHTML() {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var ms = safe(function () { return habitMonthStats(y, m); }, { done: 0, possible: 0 });
    var mp = ms.possible ? clamp(Math.round(Math.max(0, ms.done) / ms.possible * 100), 0, 100) : 0;
    var dim = new Date(y, m + 1, 0).getDate(), mn = safe(function () { return MONTH_NAMES[m]; }, MON[m]);
    return '<div class="bn-big"><span data-count="' + mp + '" data-suf="%">' + mp + '%</span></div>' +
        '<div class="bn-bar"><i data-sx="' + (mp / 100).toFixed(3) + '"></i></div>' +
        '<div class="bn-mrow"><span>' + esc(mn) + ' ' + y + '</span><span>Day <b>' + now.getDate() + '</b> of ' + dim + '</span></div>' +
        '<div class="bn-sub">Habits done against habits due, this month so far.</div>';
}

function weekHTML() {
    var now = sod(new Date()), L = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    var days = safe(function () { return weekDaysOf(now); }, null);
    if (!days) { days = []; var mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7)); for (var q = 0; q < 7; q++) { var x = new Date(mon); x.setDate(mon.getDate() + q); days.push(x); } }
    var min = safe(function () { return STREAK_MIN_PCT; }, 70), sum = 0, cnt = 0, hit = 0, best = -1, bestL = '-';
    var cols = days.map(function (d, i) {
        var fut = sod(d) > now, sc = fut ? { pct: 0 } : scoreOf(sod(d)), isT = sod(d).getTime() === now.getTime();
        if (!fut) { sum += sc.pct; cnt++; if (sc.pct >= min) hit++; if (sc.pct > best) { best = sc.pct; bestL = L[i]; } }
        return '<div class="bn-wk-col' + (isT ? ' today' : '') + (fut ? ' fut' : '') + (!fut && sc.pct < min ? ' low' : '') + '" style="--k:' + i + '">' +
            '<div class="bn-wk-bar" title="' + DAYS[d.getDay()] + (fut ? '' : ' ' + sc.pct + '%') + '"><i data-sy="' + Math.max(.04, sc.pct / 100).toFixed(3) + '"></i></div><span>' + L[i] + '</span><em>' + (fut ? '' : sc.pct) + '</em></div>';
    }).join('');
    var avg = cnt ? Math.round(sum / cnt) : 0;
    return '<div class="bn-wk">' + cols + '</div>' +
        '<div class="bn-wk-sum"><div><b data-count="' + avg + '" data-suf="%">' + avg + '%</b><small>Week average</small></div>' +
        '<div><b>' + hit + '<span style="font-size:13px;color:var(--bn-dim)"> / ' + cnt + '</span></b><small>Days on target</small></div>' +
        '<div><b>' + (best < 0 ? '-' : bestL) + '</b><small>Best day</small></div></div>';
}

function streakRow(n, title, sub, flame) {
    var nm = nextMark(n), pm = prevMark(n), r = nm > pm ? (n - pm) / (nm - pm) : 0;
    return '<div class="bn-st"><div class="bn-st-n' + (flame && n > 0 ? ' flame' : '') + '"><span data-count="' + n + '">' + n + '</span></div>' +
        '<div class="bn-st-b"><strong>' + esc(title) + '</strong><div class="bn-bar thin"><i data-sx="' + clamp(r, 0, 1).toFixed(3) + '"></i></div><small>' + esc(sub) + ' · next mark at ' + nm + '</small></div></div>';
}
function streaksHTML() {
    var st = safe(function () { return calcStreaks(); }, { current: 0, best: 0 });
    var sc = safe(function () { return scrollCleanStreak(); }, 0);
    return streakRow(st.current, 'Habit streak', 'days at ' + safe(function () { return STREAK_MIN_PCT; }, 70) + '%+', true) +
        streakRow(sc, 'Zero scrolling', 'clean days', false) +
        '<div class="bn-sub">Best streak so far: <b style="color:#fff">' + st.best + ' ' + (st.best === 1 ? 'day' : 'days') + '</b></div>';
}

function quoteHTML() {
    var t = $('home-quote-text'), a = $('home-quote-author');
    var tx = t ? t.textContent.trim() : '', au = a ? a.textContent.trim() : '';
    if (!tx) return '<div class="bn-q-text" style="opacity:.6">Loading a quote…</div>';
    return '<div class="bn-q-text">' + esc(tx) + '</div>' + (au ? '<div class="bn-q-by">' + esc(au) + '</div>' : '');
}

function briefHTML() {
    var src = D.querySelector('#home-console .hud-brief');
    var inner = src ? src.innerHTML.trim() : '';
    if (!inner) return '<div class="bn-empty">All clear. Nothing needs your attention right now.</div>';
    return '<div class="bn-brief-body">' + inner + '</div>';
}

/* ---------- capture / top 3 / one line a day (own keys, own data) ---------- */
function inboxHTML() {
    var list = lsGet(INBOX_KEY, []);
    if (!list.length) return '';
    var shown = list.slice(0, SHOW_INBOX).map(function (it, i) {
        return '<div class="bn-ib' + (it.d ? ' done' : '') + '" style="--k:' + i + '"><button type="button" class="bn-ck' + (it.d ? ' on' : '') + '" data-act="ib-toggle" data-i="' + i + '" aria-label="Toggle">' + CHECK + '</button>' +
            '<span>' + esc(it.t) + '</span><button type="button" class="bn-x" data-act="ib-del" data-i="' + i + '" aria-label="Remove">×</button></div>';
    }).join('');
    var more = list.length > SHOW_INBOX ? '<div class="bn-foot">+' + (list.length - SHOW_INBOX) + ' more captured</div>' : '';
    return shown + more;
}
function top3Key() { return 'bento_top3_' + isoOf(new Date()); }
function top3HTML() {
    var list = lsGet(top3Key(), []), dn = list.filter(function (x) { return x.d; }).length;
    var rows = list.map(function (it, i) {
        return '<div class="bn-t3-r' + (it.d ? ' done' : '') + '" style="--k:' + i + '"><button type="button" class="bn-ck' + (it.d ? ' on' : '') + '" data-act="t3-toggle" data-i="' + i + '" aria-label="Toggle">' + CHECK + '</button>' +
            '<span>' + esc(it.t) + '</span><button type="button" class="bn-x" data-act="t3-del" data-i="' + i + '" aria-label="Remove">×</button></div>';
    }).join('');
    var add = list.length < 3 ? '<div class="bn-add"><input id="bn-t3-in" type="text" maxlength="90" placeholder="' + (list.length ? 'Another one that matters' : 'The one thing that must happen today') + '" aria-label="Add a top 3 item"><button type="button" class="bn-btn sm" data-act="t3-add">Add</button></div>' : '';
    return { html: '<div class="bn-t3">' + rows + '</div>' + add, note: '<b>' + dn + '/' + list.length + '</b>' };
}
function lineHistHTML() {
    var out = [], now = sod(new Date());
    for (var i = 1; i <= 21 && out.length < 3; i++) {
        var d = new Date(now); d.setDate(now.getDate() - i);
        var v = lsGetRaw('bento_line_' + isoOf(d));
        if (v) out.push('<div style="--k:' + out.length + '"><b>' + DAYS[d.getDay()].slice(0, 3).toUpperCase() + ' ' + d.getDate() + '</b>' + esc(v) + '</div>');
    }
    return out.length ? '<div class="bn-hist">' + out.join('') + '</div>' : '';
}

/* =====================================================
   3. PAINTING (diffed, animated on tab entry, quiet on live updates)
===================================================== */
function settle(root, soft) {
    var nodes = root.querySelectorAll('[data-off],[data-sx],[data-sy],[data-ty]');
    if (!nodes.length) return;
    function apply(n) {
        if (n.hasAttribute('data-off')) n.style.strokeDashoffset = n.getAttribute('data-off');
        if (n.hasAttribute('data-sx')) n.style.transform = 'scaleX(' + n.getAttribute('data-sx') + ')';
        if (n.hasAttribute('data-sy')) n.style.transform = 'scaleY(' + n.getAttribute('data-sy') + ')';
        if (n.hasAttribute('data-ty')) n.style.transform = 'translateY(' + n.getAttribute('data-ty') + '%)';
    }
    var i;
    if (soft || calm()) {
        for (i = 0; i < nodes.length; i++) { nodes[i].style.transition = 'none'; apply(nodes[i]); }
        void root.offsetWidth;
        for (i = 0; i < nodes.length; i++) nodes[i].style.transition = '';
    } else {
        requestAnimationFrame(function () { requestAnimationFrame(function () { for (var j = 0; j < nodes.length; j++) apply(nodes[j]); }); });
        setTimeout(function () { for (var k = 0; k < nodes.length; k++) apply(nodes[k]); }, 120);
    }
}
function countUp(root, soft) {
    var nodes = root.querySelectorAll('[data-count]');
    for (var i = 0; i < nodes.length; i++) (function (n) {
        var to = +n.getAttribute('data-count') || 0, suf = n.getAttribute('data-suf') || '';
        if (soft || calm() || !to) { n.textContent = to + suf; return; }
        var t0 = performance.now(), dur = 950; n.textContent = '0' + suf;
        (function f(t) {
            var p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
            n.textContent = Math.round(to * e) + suf;
            if (p < 1) requestAnimationFrame(f);
        })(t0);
        setTimeout(function () { n.textContent = to + suf; }, dur + 250);
    })(nodes[i]);
}
function paint(id, html, soft, force) {
    var dyn = S.dyn[id]; if (!dyn) return;
    if (!force && soft && S.cache[id] === html) return;
    dyn.classList.toggle('bn-still', !!soft);
    dyn.innerHTML = html; S.cache[id] = html;
    settle(dyn, soft); countUp(dyn, soft);
}
function note(id, html) { var n = S.grid && S.grid.querySelector('#bn-' + id + ' .bn-nt'); if (n && n.innerHTML !== html) n.innerHTML = html; }

function render(soft) {
    if (!S.built) return;
    soft = !!soft;
    var today = isoOf(new Date());
    if (S.lastDay && S.lastDay !== today) soft = false;   // a new day: redraw everything with the entry animation
    S.lastDay = today;
    var rows = safe(readRows, []);
    paint('hero', safe(function () { return heroHTML(rows); }, ''), soft);
    paint('habits', safe(function () { return habitsHTML(rows); }, ''), soft);
    note('habits', habitsNote(rows));
    paint('water', safe(waterHTML, ''), soft);
    paint('month', safe(monthHTML, ''), soft);
    paint('week', safe(weekHTML, ''), soft);
    paint('streaks', safe(streaksHTML, ''), soft);
    paint('brief', safe(briefHTML, ''), soft);
    updateQuote(true);
    paintInbox(soft); paintTop3(soft); paintLineHist(soft);
    tickClock();
    celebrate(rows);
}

/* a habit that just turned done gets the pop / burst / row sweep */
function celebrate(rows) {
    var now = {}, i;
    rows.forEach(function (r, k) { now[r.hid || ('r' + k)] = r.on ? 'on' : r.exc ? 'exc' : r.bad ? 'bad' : 'open'; });
    if (S.prevHab) {
        var wins = 0;
        for (var key in now) {
            if (S.prevHab[key] && S.prevHab[key] !== now[key] && (now[key] === 'on' || now[key] === 'exc')) {
                var row = S.grid.querySelector('.bn-hab[data-hid="' + key + '"]');
                if (row && !calm()) { row.classList.add('just'); (function (r) { setTimeout(function () { r.classList.remove('just'); }, 900); })(row); }
                wins++;
            }
        }
        if (wins) buzz(14);
    }
    S.prevHab = now;
}

/* quote: mirrored from the old quote box, with a soft swap when it changes */
function updateQuote(init) {
    var dyn = S.dyn.quote; if (!dyn) return;
    var html = quoteHTML();
    if (html === S.cache.quote) return;
    var first = !S.cache.quote;
    S.cache.quote = html;
    if (first || init === true && !S.qSwap || calm()) { dyn.innerHTML = html; return; }
    dyn.classList.add('swap');
    clearTimeout(S.qT);
    S.qT = setTimeout(function () { dyn.innerHTML = S.cache.quote; dyn.classList.remove('swap'); S.qSwap = false; }, 220);
}

function paintInbox(soft) { var h = inboxHTML(); var d = S.dyn.capture; if (!d) return; d.classList.toggle('bn-still', !!soft); if (d.innerHTML !== h) d.innerHTML = h; }
function paintTop3(soft) {
    var d = S.dyn.top3; if (!d) return;
    var t = top3HTML(), keep = D.activeElement && D.activeElement.id === 'bn-t3-in' ? D.activeElement.value : null;
    if (S.cache.top3 === t.html && keep === null) { note('top3', t.note); return; }
    d.classList.toggle('bn-still', !!soft);
    d.innerHTML = t.html; S.cache.top3 = t.html; note('top3', t.note);
    if (keep !== null) { var inp = $('bn-t3-in'); if (inp) { inp.value = keep; inp.focus(); } }
}
function paintLineHist(soft) {
    var d = S.dyn.linehist; if (!d) return;
    var h = lineHistHTML(); if (S.cache.linehist === h) return;
    d.classList.toggle('bn-still', !!soft); d.innerHTML = h; S.cache.linehist = h;
}

/* live clock in the hero, only while Home is on screen */
function tickClock() {
    var t = $('bn-clock-t'), home = $('tab-home');
    if (!t || !home || !home.classList.contains('active') || D.hidden) return;
    var now = new Date();
    t.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    if (S.lastDay && S.lastDay !== isoOf(now)) render(false);
}

/* =====================================================
   4. BUILD
===================================================== */
function card(id, cls, ico, label, extra, body) {
    return '<section class="bn-card bn-' + cls + '" id="bn-' + id + '" style="--i:' + (card.n++) + '"><div class="bn-hd"><span class="bn-ico" aria-hidden="true">' + ico + '</span><span class="bn-lb">' + label + '</span><span class="bn-nt">' + (extra || '') + '</span></div>' + body + '</section>';
}
function embers() {
    var s = '<div class="bn-embers" aria-hidden="true">', i;
    for (i = 0; i < 18; i++) {
        s += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--s:' + (2 + Math.random() * 4).toFixed(1) + 'px;--d:' + (5 + Math.random() * 6).toFixed(1) + 's;--w:-' + (Math.random() * 9).toFixed(1) + 's;--dx:' + ((Math.random() - .5) * 90).toFixed(0) + 'px"></i>';
    }
    return s + '</div>';
}
function chipsHTML() { return CHIPS.map(function (c) { return '<button type="button" class="bn-chip" data-act="chip" data-t="' + esc(c) + '">' + esc(c) + '</button>'; }).join(''); }

function build() {
    var home = $('tab-home');
    if (!home || $('bento')) return false;
    var grid = D.createElement('div');
    grid.id = 'bento'; grid.setAttribute('role', 'region'); grid.setAttribute('aria-label', 'Today dashboard');
    card.n = 0;
    var hasMic = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    grid.innerHTML =
        card('hero', 'hero', '✦', 'Today', '', embers() + '<div class="bn-dyn"></div>') +
        card('capture', 'capture', '🧠', 'Clear your head', 'one thought per line',
            '<div class="bn-cap-box"><textarea id="bn-cap" rows="3" maxlength="600" placeholder="tomorrow: plan the gym split&#10;send the report before 5&#10;order vitamins" aria-label="Capture your thoughts, one per line"></textarea></div>' +
            '<div class="bn-cap-row">' + (hasMic ? '<button type="button" class="bn-btn ghost bn-mic" data-act="mic" aria-label="Dictate">🎤</button>' : '') +
            '<div class="bn-chips">' + chipsHTML() + '</div><button type="button" class="bn-btn" data-act="sort">Sort it →</button></div><div class="bn-inbox bn-dyn" data-slot="capture"></div>') +
        card('habits', 'habits', '🔁', 'Today console', '', '<div class="bn-dyn"></div>') +
        card('water', 'water', '💧', 'Water', '', '<div class="bn-dyn"></div>') +
        card('month', 'month', '📈', 'This month', '', '<div class="bn-dyn"></div>') +
        card('week', 'week', '📊', 'The week in numbers', 'Mon → Sun', '<div class="bn-dyn"></div>') +
        card('streaks', 'streaks', '🔥', 'Streaks', '', '<div class="bn-dyn"></div>') +
        card('quote', 'quote', '❝', 'Fuel', '', '<span class="bn-q-mark" aria-hidden="true">“</span><div class="bn-dyn"></div>' +
            '<div class="bn-q-btns"><button type="button" class="bn-btn sm" data-act="q-new">New quote</button><button type="button" class="bn-btn ghost sm" data-act="q-day">Quote of the day</button></div><div id="bn-qp-slot"></div>') +
        card('top3', 'top3', '◎', 'Top 3', '', '<div class="bn-dyn"></div>') +
        card('brief', 'brief', '✺', 'Briefing', '', '<div class="bn-dyn"></div>') +
        card('line', 'line', '✎', 'One line a day', '<span class="bn-saved" id="bn-saved">SAVED</span>',
            '<textarea id="bn-line-in" rows="2" maxlength="280" placeholder="What is worth remembering about today?" aria-label="One line about today"></textarea><div class="bn-dyn" data-slot="linehist"></div>');

    var anchor = $('home-exc');
    if (anchor && anchor.parentNode === home) home.insertBefore(grid, anchor.nextSibling); else home.insertBefore(grid, home.firstChild);
    S.grid = grid; S.dyn = {};
    ['hero', 'habits', 'water', 'month', 'week', 'streaks', 'quote', 'top3', 'brief'].forEach(function (id) { S.dyn[id] = grid.querySelector('#bn-' + id + ' > .bn-dyn'); });
    S.dyn.capture = grid.querySelector('[data-slot="capture"]');
    S.dyn.linehist = grid.querySelector('[data-slot="linehist"]');

    /* the existing quote player moves in here; its ids and handlers come with it */
    var qp = home.querySelector('.qp-wrap'), slot = $('bn-qp-slot');
    if (qp && slot) slot.appendChild(qp);

    var ta = $('bn-line-in'); if (ta) ta.value = lsGetRaw('bento_line_' + isoOf(new Date()));
    bind(grid);
    S.built = true;
    R.classList.add('bento-on');
    return true;
}

/* =====================================================
   5. EVENTS
===================================================== */
function ripple(b, e) {
    if (!b.classList.contains('bn-btn') || calm()) return;
    var r = b.getBoundingClientRect(), x = e && e.clientX ? e.clientX - r.left : r.width / 2, y = e && e.clientY ? e.clientY - r.top : r.height / 2;
    b.style.setProperty('--bx', (x / r.width * 100).toFixed(0) + '%'); b.style.setProperty('--by', (y / r.height * 100).toFixed(0) + '%');
    b.classList.remove('rip'); void b.offsetWidth; b.classList.add('rip');
    setTimeout(function () { b.classList.remove('rip'); }, 600);
}
function addLines(text) {
    var lines = String(text).split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length) return 0;
    var list = lsGet(INBOX_KEY, []);
    lines.slice().reverse().forEach(function (t) { list.unshift({ t: t.slice(0, 120), d: false, ts: Date.now() }); });
    lsSet(INBOX_KEY, list.slice(0, MAX_INBOX));
    return lines.length;
}
function toggleMic(btn) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, ta = $('bn-cap');
    if (!SR || !ta) return;
    if (S.rec) { try { S.rec.stop(); } catch (e) { } return; }
    try {
        var rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false; rec.continuous = false;
        rec.onresult = function (ev) {
            var t = ''; for (var i = ev.resultIndex; i < ev.results.length; i++) t += ev.results[i][0].transcript;
            ta.value = (ta.value && !/\n$/.test(ta.value) ? ta.value + '\n' : ta.value) + t.trim();
        };
        rec.onend = function () { S.rec = null; btn.classList.remove('on'); };
        rec.onerror = function () { S.rec = null; btn.classList.remove('on'); };
        S.rec = rec; btn.classList.add('on'); rec.start();
    } catch (e) { S.rec = null; btn.classList.remove('on'); }
}
function t3Add() {
    var inp = $('bn-t3-in'); if (!inp) return;
    var v = inp.value.trim(); if (!v) { inp.focus(); return; }
    var list = lsGet(top3Key(), []); if (list.length >= 3) return;
    list.push({ t: v.slice(0, 90), d: false }); lsSet(top3Key(), list);
    paintTop3(false);
    var n = $('bn-t3-in'); if (n) n.focus();
}
function onClick(e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!b || !S.grid.contains(b)) return;
    var a = b.getAttribute('data-act'), i = +b.getAttribute('data-i');
    ripple(b, e);
    if (a === 'habit') { var hid = b.getAttribute('data-hid'); if (typeof todayAct === 'function') todayAct(hid); }
    else if (a === 'water') { if (typeof decWaterAdd === 'function') decWaterAdd(+b.getAttribute('data-ml')); }
    else if (a === 'q-new') { if (typeof generateHomeQuote === 'function') { S.qSwap = true; generateHomeQuote(); } }
    else if (a === 'q-day') { if (typeof qotdOpen === 'function') qotdOpen(true); }
    else if (a === 'start-date') { if (typeof editStartDate === 'function') editStartDate(); }
    else if (a === 'chip') { var ta = $('bn-cap'); if (ta) { ta.value += (ta.value && !/\n$/.test(ta.value) ? '\n' : '') + b.getAttribute('data-t'); ta.focus(); } }
    else if (a === 'mic') toggleMic(b);
    else if (a === 'sort') {
        var cap = $('bn-cap'), n = cap ? addLines(cap.value) : 0;
        if (n) { cap.value = ''; say('Captured ' + n + (n > 1 ? ' thoughts.' : ' thought.'), 'info'); buzz(10); paintInbox(false); }
        else if (cap) cap.focus();
    }
    else if (a === 'ib-toggle') { var L = lsGet(INBOX_KEY, []); if (L[i]) { L[i].d = !L[i].d; lsSet(INBOX_KEY, L); paintInbox(true); } }
    else if (a === 'ib-del') { var L2 = lsGet(INBOX_KEY, []); L2.splice(i, 1); lsSet(INBOX_KEY, L2); paintInbox(true); }
    else if (a === 't3-add') t3Add();
    else if (a === 't3-toggle') {
        var T = lsGet(top3Key(), []);
        if (T[i]) { T[i].d = !T[i].d; lsSet(top3Key(), T); paintTop3(true); if (T[i].d) { buzz(12); if (T.length === 3 && T.every(function (x) { return x.d; })) say('Top 3 done. Take their soul.', 'win'); } }
    }
    else if (a === 't3-del') { var T2 = lsGet(top3Key(), []); T2.splice(i, 1); lsSet(top3Key(), T2); paintTop3(true); }
}
function onKey(e) {
    if (e.target && e.target.id === 'bn-t3-in' && e.key === 'Enter') { e.preventDefault(); t3Add(); }
    else if (e.target && e.target.id === 'bn-cap' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); var b = S.grid.querySelector('[data-act="sort"]'); if (b) b.click(); }
}
function onInput(e) {
    if (!e.target || e.target.id !== 'bn-line-in') return;
    var v = e.target.value;
    clearTimeout(S.lineT);
    S.lineT = setTimeout(function () {
        lsSetRaw('bento_line_' + isoOf(new Date()), v.trim());
        var s = $('bn-saved'); if (s) { s.classList.add('show'); setTimeout(function () { s.classList.remove('show'); }, 1400); }
    }, 450);
}
/* spotlight follows the pointer; desktop cards also tilt a few degrees */
function onMove(e) {
    if (e.pointerType === 'touch' || S.raf) return;
    var c = e.target.closest ? e.target.closest('.bn-card') : null; if (!c) return;
    var cx = e.clientX, cy = e.clientY;
    S.raf = requestAnimationFrame(function () {
        S.raf = 0;
        var r = c.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
        c.style.setProperty('--mx', x.toFixed(0) + 'px'); c.style.setProperty('--my', y.toFixed(0) + 'px');
        if (!calm() && r.height < 420) {
            c.style.setProperty('--ry', ((x / r.width - .5) * 4.5).toFixed(2) + 'deg');
            c.style.setProperty('--rx', ((.5 - y / r.height) * 4.5).toFixed(2) + 'deg');
        }
    });
}
function onLeave(e) { var c = e.currentTarget; c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); c.style.setProperty('--mx', '50%'); c.style.setProperty('--my', '-40%'); }

function bind(grid) {
    grid.addEventListener('click', onClick);
    grid.addEventListener('keydown', onKey);
    grid.addEventListener('input', onInput);
    grid.addEventListener('pointermove', onMove, { passive: true });
    var cards = grid.querySelectorAll('.bn-card');
    for (var i = 0; i < cards.length; i++) cards[i].addEventListener('pointerleave', onLeave);
}

/* =====================================================
   6. HOOKS INTO THE EXISTING APP
===================================================== */
function hook() {
    var orig = window.renderHomePage;
    if (typeof orig === 'function' && !orig.__bn) {
        var w = function () {
            var r = orig.apply(this, arguments);
            try { S.lastWrap = Date.now(); render(!!window.__homeSoft); } catch (e) { console.warn('bento render', e); }
            return r;
        };
        w.__bn = 1; window.renderHomePage = w;
    }
    /* fallback: if the wrap is ever bypassed, a change to the old console still refreshes the cards */
    var con = $('home-console');
    if (con && window.MutationObserver && !S.obs) {
        S.obs = new MutationObserver(function () {
            if (Date.now() - S.lastWrap < 300) return;
            clearTimeout(S.obsT); S.obsT = setTimeout(function () { render(true); }, 60);
        });
        S.obs.observe(con, { childList: true });
    }
    /* quote: the old code swaps the text itself, we just mirror it */
    var hq = $('hero-quote');
    if (hq && window.MutationObserver && !S.obsQ) {
        S.obsQ = new MutationObserver(function () { clearTimeout(S.qObsT); S.qObsT = setTimeout(function () { updateQuote(false); }, 40); });
        S.obsQ.observe(hq, { childList: true, subtree: true, characterData: true });
    }
}

function rebuild() {
    var g = $('bento');
    if (g) {
        var qp = g.querySelector('.qp-wrap'), home = $('tab-home');
        if (qp && home) home.appendChild(qp);
        g.parentNode.removeChild(g);
    }
    R.classList.remove('bento-on');
    S.built = false; S.cache = {}; S.prevHab = null; S.qCache = '';
    init();
}

function init() {
    try {
        if (!build()) return;
        hook();
        render(false);
        if (!S.clock) S.clock = setInterval(tickClock, 1000);
        D.addEventListener('visibilitychange', function () {
            R.classList.toggle('bn-paused', D.hidden);
            if (!D.hidden) { tickClock(); if (S.lastDay && S.lastDay !== isoOf(new Date())) render(false); }
        });
    } catch (e) {
        /* anything goes wrong: show the old homepage again */
        console.warn('bento init failed, old Home restored', e);
        R.classList.remove('bento-on');
    }
}

window.bento = { version: 1, render: function () { render(false); }, rebuild: rebuild };
if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
