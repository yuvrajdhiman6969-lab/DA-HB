/* bento.js v3 — "Bento" homepage for Discipline OS (Stay Hard + Mark VII).
   v3 = performance + theme + Jarvis pass: sparks are a cheap sprite pass (about 30 particles at 24 fps), cards that are off screen
   pause their loops, one card at a time gets a glass sweep, a frame-rate governor steps effects down by itself on slow devices,
   colours follow the app theme (red for Stay Hard, blue and white for Mark VII), and a Jarvis card sits in the middle of the page.
   v2 notes follow.
   v2:
   v2 adds the effects pass: canvas sparks in the hero that react to your finger, a confetti / spark burst when a habit
   locks (and a bigger one when the whole day is perfect), scroll-in card reveals, a decoding date, a glowing ring head,
   a draw-on 14-day sparkline, a live ticker strip, an animated flame, a splashing water glass, a typewriter quote,
   magnetic buttons and a segmented day bar.
   Still additive and safe:
     - It wraps renderHomePage(), lets the old code run first, then READS the result (habit rows, quote, briefing)
       and draws it again as cards. Ticks, water, quotes and attendance still go through your original code.
     - The old Home blocks stay in the page, hidden by bento.css only after the grid is built. If this file fails,
       the old homepage shows.
     - New data uses its own keys only (bento_inbox, bento_top3_<date>, bento_line_<date>).
     - Honours Lite mode, the perf governor, prefers-reduced-motion, hidden tabs; the canvas only runs while the hero
       is on screen on the Home tab.
   Console:  bento.render()   bento.rebuild()   bento.version */
(function () {
'use strict';
var D = document, R = D.documentElement;
var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var MARKS = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 300, 365, 500, 1000];
var CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8"/></svg>';
var CHIPS = ['plan tomorrow', 'drink 3L water', 'revise 90 min', 'call home sat 10am'];
var MOTTOS = ['No excuses', 'Do the work', 'Earn the day', 'Discipline over motivation', 'Be uncommon'];
var PAL_HARD = ['#ffd08a', '#ffa854', '#ff6a3d', '#ff4a2e', '#e32b25', '#ffffff'];       // Stay Hard: ember
var PAL_M7 = ['#dff6ff', '#8ce1ff', '#00bfff', '#46a8ff', '#185ce1', '#ffffff'];          // Mark VII: ice and cyan
function isM7() { return R.getAttribute('data-theme') === 'mark7'; }
function pal() { return isM7() ? PAL_M7 : PAL_HARD; }
var INBOX_KEY = 'bento_inbox', MAX_INBOX = 60, SHOW_INBOX = 6;

var S = {
    built: false, grid: null, dyn: {}, cache: {}, prevHab: null, prevPerfect: null, lastWrap: 0, lastDay: '',
    raf: 0, clock: 0, rec: null, lineT: 0, obs: null, obsQ: null, obsT: 0, io: null, revN: 0, revT: 0, armT: 0,
    typeI: 0, splash: 0, heroVis: true, ctx: null
};

/* ---------- tiny helpers ---------- */
function $(id) { return D.getElementById(id); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function isoOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function safe(fn, fb) { try { var v = fn(); return v == null ? fb : v; } catch (e) { return fb; } }
function calm() {
    try { if (typeof fxCalm === 'function' && fxCalm()) return true; } catch (e) { }
    return R.classList.contains('fx-lite') || R.classList.contains('fx-mid') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function lsGet(k, fb) { try { var v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); } catch (e) { return fb; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
function lsGetRaw(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
function lsSetRaw(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { } }
function buzz(ms) { try { if (!calm() && navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }
function say(msg, kind) { try { if (typeof toast === 'function') toast(msg, kind || 'info'); } catch (e) { } }
function nextMark(n) { for (var i = 0; i < MARKS.length; i++) if (MARKS[i] > n) return MARKS[i]; return n + 100; }
function prevMark(n) { var p = 0; for (var i = 0; i < MARKS.length; i++) { if (MARKS[i] <= n) p = MARKS[i]; else break; } return p; }
function sod(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function homeActive() { var h = $('tab-home'); return !!(h && h.classList.contains('active')); }
function stripEmoji(name) {
    var em = '', rest = String(name || '');
    try {
        var m = new RegExp('^((?:\\p{Extended_Pictographic}\\uFE0F?\\u200D?)+)\\s*([\\s\\S]*)$', 'u').exec(rest);
        if (m) { em = m[1]; rest = m[2]; }
    } catch (e) { }
    return { em: em, text: rest || name };
}

/* =====================================================
   1. READERS
===================================================== */
function readRows() {
    var out = [], nodes = D.querySelectorAll('#home-console .th-row');
    for (var i = 0; i < nodes.length; i++) {
        var r = nodes[i], cl = r.classList, nm = r.querySelector('.th-name'), st = r.querySelector('.th-st');
        out.push({
            hid: r.getAttribute('data-hid') || '', rest: cl.contains('rest'), on: cl.contains('on'), bad: cl.contains('bad'), exc: cl.contains('exc'),
            name: nm ? nm.textContent : '', st: st ? st.textContent : ''
        });
    }
    return out;
}
function scoreOf(d) {
    var s = safe(function () { return dayHabitScore(d); }, { done: 0, possible: 0 });
    return { done: s.done, possible: s.possible, pct: s.possible ? clamp(Math.round(Math.max(0, s.done) / s.possible * 100), 0, 100) : 0 };
}
/* one snapshot per render so cards share the same numbers (and calcStreaks runs once) */
function snapshot(rows) {
    var now = new Date(), today = sod(now), c = { now: now, today: today, rows: rows };
    c.score = scoreOf(today);
    c.streak = safe(function () { return calcStreaks(); }, { current: 0, best: 0 });
    c.scroll = safe(function () { return scrollCleanStreak(); }, 0);
    c.min = safe(function () { return STREAK_MIN_PCT; }, 70);
    c.tot = 0; c.dn = 0; c.open = null;
    rows.forEach(function (r) { if (r.rest) return; c.tot++; if (r.on || r.exc) c.dn++; else if (!c.open && !r.bad) c.open = r; });
    c.perfect = c.tot > 0 && c.dn === c.tot;
    c.dayN = safe(function () { return Math.floor((today - sod(parseISO(getStartISO()))) / 864e5) + 1; }, 0);
    c.ny = new Date(now.getFullYear() + 1, 0, 1);
    c.left = Math.round((c.ny - today) / 864e5);
    return c;
}

/* =====================================================
   2. CARD HTML
===================================================== */
function heroHTML(c) {
    var now = c.now, sc = c.score;
    var y0 = new Date(now.getFullYear(), 0, 1), span = Math.round((c.ny - y0) / 864e5);
    var yPct = clamp((Math.round((c.today - y0) / 864e5) + 1) / span, 0, 1);
    var h = now.getHours();
    var hi = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 21 ? 'Good evening' : 'Late night';
    var tag = R.getAttribute('data-theme') === 'goggins' ? 'Stay hard.' : 'All systems online.';
    var nm = c.open ? stripEmoji(c.open.name).text : '';
    if (nm.length > 24) nm = nm.slice(0, 23) + '…';
    var pills = '<span class="bn-pill"><i>' + (c.streak.current > 0 ? '🔥' : '⚡') + '</i>' + (c.streak.current > 0 ? c.streak.current + '-day streak' : 'Start your streak') + '</span>' +
        '<span class="bn-pill"><i>' + (c.open ? '▶' : '✔') + '</i>' + (c.open ? 'Next: ' + esc(nm) : (c.tot ? 'All locked in' : 'Nothing due')) + '</span>';
    var off = (326.7 * (1 - sc.pct / 100)).toFixed(1);
    var head = sc.pct > 0 ? '<g class="bn-ring-head" data-rot="' + (sc.pct * 3.6).toFixed(1) + '"><circle cx="112" cy="60" r="4.8"/></g>' : '';
    return '<div class="bn-hero-top"><span class="bn-wd">' + DAYS[now.getDay()] + '</span>' +
        '<span class="bn-clock"><i class="bn-live"></i><span id="bn-clock-t">--:--:--</span></span></div>' +
        '<div class="bn-hero-mid"><div style="min-width:0"><div class="bn-date" aria-label="' + MON[now.getMonth()] + ' ' + now.getDate() + '"><span class="m" data-scr="' + MON[now.getMonth()] + '">' + MON[now.getMonth()] + '</span><span class="d" data-scr="' + now.getDate() + '">' + now.getDate() + '</span></div>' +
        '<div class="bn-greet">' + hi + '. ' + tag + '</div><div class="bn-chips2">' + pills + '</div></div>' +
        '<div class="bn-ring' + (sc.pct >= 100 ? ' full' : '') + '" role="img" aria-label="Today ' + sc.pct + ' percent done">' +
        '<svg viewBox="0 0 120 120"><circle class="bn-ring-tk" cx="60" cy="60" r="44"/><circle class="bn-ring-bg" cx="60" cy="60" r="52"/>' +
        '<circle class="bn-ring-fg" cx="60" cy="60" r="52" data-off="' + off + '"/>' + head + '</svg>' +
        '<div class="bn-ring-in"><b><span data-count="' + sc.pct + '">' + sc.pct + '</span><small>%</small></b><span>today</span></div></div></div>' +
        '<div class="bn-hero-bot"><div class="bn-hero-row"><span><b>' + c.left + '</b> days to ' + c.ny.getFullYear() + '</span><span>' + (c.dayN >= 1 ? 'Day <b>' + c.dayN + '</b> · ' : '') + MON[now.getMonth()] + ' ' + now.getFullYear() + '</span></div>' +
        '<div class="bn-bar"><i data-sx="' + yPct.toFixed(3) + '"></i></div>' +
        '<div class="bn-hero-row"><button class="bn-link" data-act="start-date">Change start date</button><span><b>' + c.dn + '/' + c.tot + '</b> locked</span></div></div>';
}

function habitsHTML(c) {
    var rows = c.rows;
    if (!rows.length) return '<div class="bn-empty">Loading today…</div>';
    var seg = '', nextDone = false;
    var html = rows.map(function (r, i) {
        var p = stripEmoji(r.name), cls = r.rest ? 'rest' : r.on ? 'on' : r.exc ? 'exc' : r.bad ? 'bad' : '';
        if (!r.rest && !r.on && !r.exc && !r.bad && !nextDone) { cls = 'next'; nextDone = true; }
        seg += '<i class="' + (r.rest ? 'rest' : r.on ? 'on' : r.exc ? 'exc' : r.bad ? 'bad' : '') + '" style="--k:' + i + '"></i>';
        var inner = '<span class="bn-ck">' + CHECK + '</span><span class="bn-em">' + esc(p.em || '•') + '</span><span class="bn-hn">' + esc(p.text) + '</span><span class="bn-hs">' + esc(cls === 'next' ? 'NEXT' : r.st) + '</span>';
        if (r.rest || !r.hid) return '<div class="bn-hab ' + cls + '" style="--k:' + i + '">' + inner + '</div>';
        return '<button type="button" class="bn-hab ' + cls + '" style="--k:' + i + '" data-act="habit" data-hid="' + esc(r.hid) + '" aria-label="' + esc(p.text) + ', ' + esc(r.st) + '">' + inner + '</button>';
    }).join('');
    return '<div class="bn-seg" aria-hidden="true">' + seg + '</div><div class="bn-habs">' + html + '</div>' +
        '<div class="bn-foot">Tap a row to cycle it. Gym, classes and scrolling cycle through their own states.</div>';
}

function waterHTML() {
    var goal = safe(function () { return WATER_GOAL_ML; }, 3000);
    var ml = safe(function () { return typeof waterToday === 'function' ? waterToday() : waterMl(localStorage.getItem(habitKeyFor(sod(new Date()), 'water'))); }, 0);
    var now = new Date(), hr = now.getHours() + now.getMinutes() / 60;
    var exp = Math.round(goal * Math.min(1, Math.max(0, (hr - 7) / 15)) / 250) * 250, gap = exp - ml;
    var done = ml >= goal, late = !done && gap >= 500;
    var fmt = function (v) { return safe(function () { return waterFmt(v); }, (v / 1000) + 'L'); };
    var status = done ? 'Goal reached' : late ? fmt(gap) + ' behind pace' : 'On pace';
    var n = Math.max(1, Math.round(goal / 500)), full = Math.floor(ml / 500), dots = '';
    for (var i = 0; i < n; i++) dots += '<i class="' + (i < full ? 'on' : '') + '"></i>';
    var empty = (100 - clamp(ml / goal, 0, 1) * 100).toFixed(1);
    var btns = typeof decWaterAdd === 'function'
        ? '<div class="bn-w-btns"><button type="button" class="bn-btn sm" data-act="water" data-ml="250">+250</button><button type="button" class="bn-btn sm" data-act="water" data-ml="500">+500</button><button type="button" class="bn-btn ghost sm" data-act="water" data-ml="-250" aria-label="Undo 250 millilitres">Undo</button></div>' : '';
    return '<div class="bn-w-body"><div class="bn-glass" role="img" aria-label="' + fmt(ml) + ' of ' + fmt(goal) + '"><div class="bn-liquid" data-ty="' + empty + '"></div><i class="bn-bub"></i><i class="bn-bub"></i><i class="bn-bub"></i><i class="bn-bub"></i><i class="bn-rip"></i></div>' +
        '<div class="bn-w-read"><div class="bn-big">' + fmt(ml) + '<small>/ ' + fmt(goal) + '</small></div><div class="bn-dots">' + dots + '</div>' +
        '<div class="bn-sub ' + (done ? 'ok' : late ? 'late' : '') + '">' + esc(status) + '</div></div></div>' + btns;
}

function sparkHTML(vals) {
    var W = 100, H = 100, P = 8, n = vals.length, xs = [], ys = [], i;
    for (i = 0; i < n; i++) { xs.push(n > 1 ? i * W / (n - 1) : W / 2); ys.push(H - P - clamp(vals[i], 0, 100) / 100 * (H - P * 2)); }
    var d = 'M' + xs[0].toFixed(2) + ',' + ys[0].toFixed(2);
    for (i = 1; i < n; i++) { var cx = ((xs[i - 1] + xs[i]) / 2).toFixed(2); d += ' C' + cx + ',' + ys[i - 1].toFixed(2) + ' ' + cx + ',' + ys[i].toFixed(2) + ' ' + xs[i].toFixed(2) + ',' + ys[i].toFixed(2); }
    var area = d + ' L' + W + ',' + H + ' L0,' + H + ' Z';
    return '<div class="bn-sparkw"><svg class="bn-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Last ' + n + ' days"><line class="bn-spark-g" x1="0" x2="' + W + '" y1="50" y2="50"/>' +
        '<path class="bn-spark-a" d="' + area + '"/><path class="bn-spark-l" d="' + d + '"/></svg>' +
        '<i class="bn-spark-d" style="left:' + (xs[n - 1] / W * 100).toFixed(2) + '%;top:' + (ys[n - 1] / H * 100).toFixed(2) + '%"></i></div>';
}
function monthHTML(c) {
    var now = c.now, y = now.getFullYear(), m = now.getMonth();
    var ms = safe(function () { return habitMonthStats(y, m); }, { done: 0, possible: 0 });
    var mp = ms.possible ? clamp(Math.round(Math.max(0, ms.done) / ms.possible * 100), 0, 100) : 0;
    var dim = new Date(y, m + 1, 0).getDate(), mn = safe(function () { return MONTH_NAMES[m]; }, MON[m]);
    var vals = [];
    for (var i = 13; i >= 0; i--) { var d = new Date(c.today); d.setDate(c.today.getDate() - i); vals.push(i === 0 ? c.score.pct : scoreOf(d).pct); }
    return '<div class="bn-big"><span data-count="' + mp + '" data-suf="%">' + mp + '%</span></div>' + sparkHTML(vals) +
        '<div class="bn-mrow"><span>' + esc(mn) + '</span><span>Day <b>' + now.getDate() + '</b>/' + dim + '</span></div>' +
        '<div class="bn-sub">Last 14 days, one point per day.</div>';
}

function weekHTML(c) {
    var now = c.today, L = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    var days = safe(function () { return weekDaysOf(now); }, null);
    if (!days) { days = []; var mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7)); for (var q = 0; q < 7; q++) { var x = new Date(mon); x.setDate(mon.getDate() + q); days.push(x); } }
    var sum = 0, cnt = 0, hit = 0, best = -1, bestL = '-';
    var cols = days.map(function (d, i) {
        var fut = sod(d) > now, sc = fut ? { pct: 0 } : scoreOf(sod(d)), isT = sod(d).getTime() === now.getTime();
        if (!fut) { sum += sc.pct; cnt++; if (sc.pct >= c.min) hit++; if (sc.pct > best) { best = sc.pct; bestL = L[i]; } }
        return '<div class="bn-wk-col' + (isT ? ' today' : '') + (fut ? ' fut' : '') + (!fut && sc.pct < c.min ? ' low' : '') + '" style="--k:' + i + '">' +
            '<div class="bn-wk-bar" title="' + DAYS[d.getDay()] + (fut ? '' : ' ' + sc.pct + '%') + '"><i data-sy="' + Math.max(.05, sc.pct / 100).toFixed(3) + '"></i></div><span>' + L[i] + '</span><em>' + (fut ? '' : sc.pct) + '</em></div>';
    }).join('');
    var avg = cnt ? Math.round(sum / cnt) : 0;
    return '<div class="bn-wk">' + cols + '</div>' +
        '<div class="bn-wk-sum"><div><b data-count="' + avg + '" data-suf="%">' + avg + '%</b><small>Average</small></div>' +
        '<div><b>' + hit + '<span style="font-size:13px;color:var(--bn-dim)"> / ' + cnt + '</span></b><small>On target</small></div>' +
        '<div><b>' + (best < 0 ? '-' : bestL) + '</b><small>Best day</small></div></div>';
}

var FLAME = '<svg class="bn-fl%OUT%" viewBox="0 0 48 64" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path class="f1" d="M24 2C26 14 41 20 41 39a17 17 0 0 1-34 0C7 28 14 24 16 15c4 6 6 8 8 8C22 15 22 8 24 2z"/><path class="f2" d="M24 29c1 6 9 8 9 16a9 9 0 0 1-18 0c0-5 4-6 5-10 2 2 3 3 4 3z"/></svg>';
function streakRow(n, title, sub, flame) {
    var nm = nextMark(n), pm = prevMark(n), r = nm > pm ? (n - pm) / (nm - pm) : 0;
    return '<div class="bn-st"><div class="bn-st-n' + (flame ? '' : ' plain') + '">' + (flame ? FLAME.replace('%OUT%', n > 0 ? '' : ' out') : '') + '<span data-count="' + n + '">' + n + '</span></div>' +
        '<div class="bn-st-b"><strong>' + esc(title) + '</strong><div class="bn-bar thin"><i data-sx="' + clamp(r, 0, 1).toFixed(3) + '"></i></div><small>' + esc(sub) + ' · next mark at ' + nm + '</small></div></div>';
}
function streaksHTML(c) {
    return streakRow(c.streak.current, 'Habit streak', 'days at ' + c.min + '%+', true) +
        streakRow(c.scroll, 'Zero scrolling', 'clean days', false) +
        '<div class="bn-sub">Best streak so far: <b style="color:#fff">' + c.streak.best + ' ' + (c.streak.best === 1 ? 'day' : 'days') + '</b></div>';
}

function briefHTML() {
    var src = D.querySelector('#home-console .hud-brief'), inner = src ? src.innerHTML.trim() : '';
    return inner ? '<div class="bn-brief-body">' + inner + '</div>' : '<div class="bn-empty">All clear. Nothing needs your attention right now.</div>';
}

function tickerHTML(c) {
    var tag = R.getAttribute('data-theme') === 'goggins' ? 'Stay <b>hard</b>' : 'Mark <b>VII</b> online';
    var items = [tag];
    if (c.dayN >= 1) items.push('Day <b>' + c.dayN + '</b>');
    items.push('<b>' + c.left + '</b> days to ' + c.ny.getFullYear());
    items.push('Streak <b>' + c.streak.current + '</b>');
    items.push('Today <b>' + c.score.pct + '%</b>');
    items.push('<em>' + MOTTOS[c.today.getDate() % MOTTOS.length] + '</em>');
    var one = items.map(function (t) { return '<span>' + t + '</span>'; }).join('');
    var grp = one + one;
    return grp + grp;
}

/* ---------- capture / top 3 / one line a day (own keys, own data) ---------- */
function inboxHTML() {
    var list = lsGet(INBOX_KEY, []);
    if (!list.length) return '';
    var shown = list.slice(0, SHOW_INBOX).map(function (it, i) {
        return '<div class="bn-ib' + (it.d ? ' done' : '') + '" style="--k:' + i + '"><button type="button" class="bn-ck' + (it.d ? ' on' : '') + '" data-act="ib-toggle" data-i="' + i + '" aria-label="Toggle">' + CHECK + '</button>' +
            '<span>' + esc(it.t) + '</span><button type="button" class="bn-x" data-act="ib-del" data-i="' + i + '" aria-label="Remove">×</button></div>';
    }).join('');
    return shown + (list.length > SHOW_INBOX ? '<div class="bn-foot">+' + (list.length - SHOW_INBOX) + ' more captured</div>' : '');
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
   3. EFFECTS: settle / count-up / scramble / reveal
===================================================== */
function settle(root, soft) {
    var nodes = root.querySelectorAll('[data-off],[data-sx],[data-sy],[data-ty],[data-rot]');
    var sp = root.querySelectorAll('.bn-sparkw'), i;
    function apply(n) {
        if (n.hasAttribute('data-off')) n.style.strokeDashoffset = n.getAttribute('data-off');
        if (n.hasAttribute('data-sx')) n.style.transform = 'scaleX(' + n.getAttribute('data-sx') + ')';
        if (n.hasAttribute('data-sy')) n.style.transform = 'scaleY(' + n.getAttribute('data-sy') + ')';
        if (n.hasAttribute('data-ty')) n.style.transform = 'translateY(' + n.getAttribute('data-ty') + '%)';
        if (n.hasAttribute('data-rot')) n.style.transform = 'rotate(' + n.getAttribute('data-rot') + 'deg)';
    }
    if (!nodes.length && !sp.length) return;
    if (soft || calm()) {
        for (i = 0; i < nodes.length; i++) { nodes[i].style.transition = 'none'; apply(nodes[i]); }
        for (i = 0; i < sp.length; i++) sp[i].classList.add('go');
        void root.offsetWidth;
        for (i = 0; i < nodes.length; i++) nodes[i].style.transition = '';
    } else {
        requestAnimationFrame(function () { requestAnimationFrame(function () { for (var j = 0; j < nodes.length; j++) apply(nodes[j]); for (var k = 0; k < sp.length; k++) sp[k].classList.add('go'); }); });
        setTimeout(function () { for (var j = 0; j < nodes.length; j++) apply(nodes[j]); for (var k = 0; k < sp.length; k++) sp[k].classList.add('go'); }, 140);
    }
}
function countUp(root, soft) {
    var nodes = root.querySelectorAll('[data-count]');
    for (var i = 0; i < nodes.length; i++) (function (n) {
        var to = +n.getAttribute('data-count') || 0, suf = n.getAttribute('data-suf') || '';
        if (soft || calm() || !to) { n.textContent = to + suf; return; }
        var t0 = performance.now(), dur = 1100; n.textContent = '0' + suf;
        (function f(t) {
            var p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
            n.textContent = Math.round(to * e) + suf;
            if (p < 1) requestAnimationFrame(f);
        })(t0);
        setTimeout(function () { n.textContent = to + suf; }, dur + 250);
    })(nodes[i]);
}
/* date "decodes" into place like a HUD readout */
function scramble(root, soft) {
    var nodes = root.querySelectorAll('[data-scr]');
    for (var i = 0; i < nodes.length; i++) (function (n, idx) {
        var txt = n.getAttribute('data-scr');
        if (soft || calm()) { n.textContent = txt; return; }
        var chars = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ#%&', t0 = performance.now(), dur = 700 + txt.length * 110, delay = 250 + idx * 140;
        n.textContent = txt.replace(/./g, '·');
        (function f(t) {
            var p = clamp((t - t0 - delay) / dur, 0, 1), k = Math.floor(p * (txt.length + 1)), out = '';
            if (t - t0 < delay) { requestAnimationFrame(f); return; }
            for (var j = 0; j < txt.length; j++) out += j < k ? txt.charAt(j) : chars.charAt(Math.floor(Math.random() * chars.length));
            n.textContent = out;
            if (p < 1) requestAnimationFrame(f); else n.textContent = txt;
        })(t0);
        setTimeout(function () { n.textContent = txt; }, delay + dur + 300);
    })(nodes[i], i);
}
function paint(id, html, soft, force) {
    var dyn = S.dyn[id]; if (!dyn) return;
    if (!force && soft && S.cache[id] === html) return;
    dyn.classList.toggle('bn-still', !!soft);
    dyn.innerHTML = html; S.cache[id] = html;
    settle(dyn, soft); countUp(dyn, soft);
    if (id === 'hero') scramble(dyn, soft);
}
function note(id, html) { var n = S.grid && S.grid.querySelector('#bn-' + id + ' .bn-nt'); if (n && n.innerHTML !== html) n.innerHTML = html; }

/* cards rise in one after another; anything below the fold waits until you scroll to it */
function revealCard(c) {
    var now = Date.now(); if (now - S.revT > 260) S.revN = 0; S.revT = now;
    var delay = Math.min(S.revN++, 6) * 80;
    setTimeout(function () { c.classList.remove('bn-pre'); c.classList.add('bn-in'); setTimeout(function () { c.classList.add('bn-done'); }, 1300); }, delay);
}
function armReveal() {
    if (!S.grid || calm() || !window.IntersectionObserver) return;
    var now = Date.now(); if (now - S.armT < 1800) return; S.armT = now;
    if (!S.io) S.io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { S.io.unobserve(en.target); revealCard(en.target); } }); }, { threshold: .06, rootMargin: '0px 0px -4% 0px' });
    var cards = S.grid.querySelectorAll('.bn-card');
    for (var i = 0; i < cards.length; i++) { cards[i].classList.remove('bn-in', 'bn-done'); cards[i].classList.add('bn-pre'); S.io.observe(cards[i]); }
    setTimeout(function () { var cs = S.grid ? S.grid.querySelectorAll('.bn-card.bn-pre') : []; for (var j = 0; j < cs.length; j++) { var r = cs[j].getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight && homeActive()) revealCard(cs[j]); } }, 1600);   // safety net
}

/* =====================================================
   4. CANVAS: hero sparks + burst overlay
===================================================== */
/* Sparks: one small pre-drawn glow sprite stamped about 30 times per frame at 24 fps. No gradients and no shadows per frame,
   so it costs a fraction of the old version. Colour follows the theme (ember or ice). */
var FX = { cv: null, c: null, p: [], run: false, last: 0, w: 0, h: 0, dpr: 1, acc: 0, pct: 0, px: 0, py: 0, pm: 0, spr: null, sprKey: '' };
var FX_MAX = 34, FX_STEP = 41;                         // particle cap, ms per frame (about 24 fps)
function fxSprite() {
    var key = isM7() ? 'm' : 'h';
    if (FX.spr && FX.sprKey === key) return FX.spr;
    var sp = D.createElement('canvas'); sp.width = sp.height = 48; var g = sp.getContext('2d');
    var col = isM7() ? [120, 215, 255] : [255, 170, 90], gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.18, 'rgba(' + col.join(',') + ',.95)'); gr.addColorStop(.5, 'rgba(' + col.join(',') + ',.22)'); gr.addColorStop(1, 'rgba(' + col.join(',') + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 48, 48);
    FX.spr = sp; FX.sprKey = key; return sp;
}
function lvl() { return R.classList.contains('bn-l2') ? 2 : R.classList.contains('bn-l1') ? 1 : 0; }
function fxOK() { return !calm() && lvl() === 0 && !D.hidden && homeActive() && S.heroVis && !!FX.cv; }
function fxResize() {
    if (!FX.cv) return;
    var r = FX.cv.getBoundingClientRect(); if (!r.width) return;
    FX.dpr = 1;                                          // sparks are soft, a 1x canvas looks identical and costs a quarter
    FX.w = Math.round(r.width); FX.h = Math.round(r.height);
    if (FX.cv.width !== FX.w || FX.cv.height !== FX.h) { FX.cv.width = FX.w; FX.cv.height = FX.h; }
}
function fxSpawn(x, y, up) {
    if (FX.p.length >= FX_MAX) return;
    var l = rnd(1.5, 3.1);
    FX.p.push({ x: x, y: y, vx: rnd(-12, 12), vy: -rnd(up ? 60 : 24, up ? 140 : 78), l: l, L: l, s: rnd(5, 12), ph: rnd(0, 6.28) });
}
function fxLoop(t) {
    if (!FX.run) return;
    if (!fxOK()) { FX.run = false; if (FX.c) FX.c.clearRect(0, 0, FX.w, FX.h); return; }
    var dt = t - FX.last;
    if (dt < FX_STEP) { requestAnimationFrame(fxLoop); return; }
    FX.last = t; dt = Math.min(dt, 80) / 1000;
    var c = FX.c, i, p, spr = fxSprite();
    c.clearRect(0, 0, FX.w, FX.h);
    FX.acc += (7 + FX.pct * .16) * dt;
    while (FX.acc >= 1) { FX.acc--; fxSpawn(rnd(0, FX.w), FX.h + 4, false); }
    if (t - FX.pm < 140) fxSpawn(FX.px + rnd(-8, 8), FX.py + rnd(-6, 8), true);
    c.globalCompositeOperation = 'lighter';
    for (i = FX.p.length - 1; i >= 0; i--) {
        p = FX.p[i]; p.l -= dt;
        if (p.l <= 0) { FX.p.splice(i, 1); continue; }
        p.x += (p.vx + Math.sin(p.y * .035 + p.ph) * 14) * dt; p.y += p.vy * dt;
        var k = p.l / p.L, a = Math.min(1, k * 1.8) * (.65 + .35 * Math.sin(t * .012 + p.ph)), z = p.s * (.55 + .45 * k);
        c.globalAlpha = a; c.drawImage(spr, p.x - z, p.y - z, z * 2, z * 2);
    }
    c.globalAlpha = 1;
    requestAnimationFrame(fxLoop);
}
function fxKick() {
    if (fxOK()) { if (!FX.run) { FX.run = true; FX.last = performance.now(); fxResize(); requestAnimationFrame(fxLoop); } }
    else if (FX.run) FX.run = false;
}
function fxPointer(e) {
    if (!FX.cv) return;
    var r = FX.cv.getBoundingClientRect(); FX.px = e.clientX - r.left; FX.py = e.clientY - r.top; FX.pm = performance.now();
    if (!FX.run) fxKick();
}

var B = { cv: null, c: null, p: [], run: false, last: 0, w: 0, h: 0 };
function burstEnsure() {
    if (B.cv) return true;
    var cv = D.createElement('canvas'); cv.id = 'bn-burst'; cv.setAttribute('aria-hidden', 'true'); D.body.appendChild(cv);
    B.cv = cv; B.c = cv.getContext('2d'); return !!B.c;
}
function burst(x, y, n, o) {
    if (calm() || !burstEnsure()) return;
    o = o || {};
    if (lvl() >= 1) n = Math.ceil(n * .5);
    B.w = innerWidth; B.h = innerHeight; B.cv.width = B.w; B.cv.height = B.h;
    var spread = o.spread == null ? 6.283 : o.spread, base = o.angle == null ? 0 : o.angle, sp = o.speed || 1, i;
    for (i = 0; i < n; i++) {
        var a = base + (Math.random() - .5) * spread, v = rnd(140, 460) * sp;
        B.p.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: rnd(620, 900), l: rnd(.8, 1.5), L: 1.5, s: rnd(2, 5.2), r: rnd(0, 6.28), vr: rnd(-9, 9), col: pal()[Math.floor(Math.random() * 6)], sq: Math.random() < .55 });
        B.p[B.p.length - 1].L = B.p[B.p.length - 1].l;
    }
    if (!B.run) { B.run = true; B.last = performance.now(); requestAnimationFrame(burstLoop); }
}
function burstLoop(t) {
    var dt = Math.min(50, t - B.last) / 1000; B.last = t;
    var c = B.c, i, p;
    c.clearRect(0, 0, B.w, B.h);
    for (i = B.p.length - 1; i >= 0; i--) {
        p = B.p[i]; p.l -= dt;
        if (p.l <= 0) { B.p.splice(i, 1); continue; }
        p.vy += p.g * dt; p.vx *= (1 - 1.6 * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        c.globalAlpha = Math.min(1, p.l / p.L * 1.8); c.fillStyle = p.col;
        if (p.sq) { c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillRect(-p.s, -p.s * .5, p.s * 2, p.s); c.restore(); }
        else { c.beginPath(); c.arc(p.x, p.y, p.s * .7, 0, 6.283); c.fill(); }
    }
    c.globalAlpha = 1;
    if (B.p.length) requestAnimationFrame(burstLoop); else { B.run = false; c.clearRect(0, 0, B.w, B.h); }
}
function centerOf(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

/* =====================================================
   5. RENDER
===================================================== */
function render(soft) {
    if (!S.built) return;
    soft = !!soft;
    var today = isoOf(new Date());
    if (S.lastDay && S.lastDay !== today) soft = false;
    S.lastDay = today;
    if (!soft) armReveal();
    var rows = safe(readRows, []), c = snapshot(rows);
    S.ctx = c; FX.pct = c.score.pct;
    paint('hero', safe(function () { return heroHTML(c); }, ''), soft);
    paint('habits', safe(function () { return habitsHTML(c); }, ''), soft);
    note('habits', '<b>' + c.dn + '/' + c.tot + '</b> locked');
    paint('water', safe(waterHTML, ''), soft);
    paint('month', safe(function () { return monthHTML(c); }, ''), soft);
    paint('week', safe(function () { return weekHTML(c); }, ''), soft);
    paint('streaks', safe(function () { return streaksHTML(c); }, ''), soft);
    paint('brief', safe(briefHTML, ''), soft);
    var tk = safe(function () { return tickerHTML(c); }, '');
    if (S.cache.ticker !== tk && S.tkIn) { S.tkIn.innerHTML = tk; S.cache.ticker = tk; }
    updateQuote();
    paintInbox(soft); paintTop3(soft); paintLineHist(soft);
    tickClock();
    afterWater();
    celebrate(rows, c);
    fxKick();
}

/* a habit that just turned done: pop, sweep, sparks. A perfect day: fireworks. */
function celebrate(rows, c) {
    var now = {}, wins = [];
    rows.forEach(function (r, k) { now[r.hid || ('r' + k)] = r.on ? 'on' : r.exc ? 'exc' : r.bad ? 'bad' : 'open'; });
    if (S.prevHab) {
        for (var key in now) if (S.prevHab[key] && S.prevHab[key] !== now[key] && (now[key] === 'on' || now[key] === 'exc')) wins.push(key);
        wins.forEach(function (key) {
            var row = S.grid.querySelector('.bn-hab[data-hid="' + key + '"]');
            if (!row || calm()) return;
            row.classList.add('just'); setTimeout(function () { row.classList.remove('just'); }, 950);
            var ck = row.querySelector('.bn-ck'); if (ck) { var p = centerOf(ck); burst(p.x, p.y, 26, { speed: .9 }); }
        });
        if (wins.length) buzz(16);
    }
    if (S.prevPerfect === false && c.perfect) {
        var hero = $('bn-hero'), ring = S.grid.querySelector('.bn-ring');
        if (hero) { hero.classList.add('flash'); setTimeout(function () { hero.classList.remove('flash'); }, 1300); }
        var p2 = ring ? centerOf(ring) : { x: innerWidth / 2, y: 160 };
        burst(p2.x, p2.y, 90, { speed: 1.25 });
        setTimeout(function () { burst(innerWidth * .2, innerHeight * .75, 50, { angle: -1.2, spread: 1.1, speed: 1.5 }); burst(innerWidth * .8, innerHeight * .75, 50, { angle: -1.95, spread: 1.1, speed: 1.5 }); }, 260);
        say('Perfect day. Every habit locked. Stay hard.', 'win'); buzz([30, 40, 30]);
    }
    S.prevHab = now; S.prevPerfect = c.perfect;
}
function afterWater() {
    if (Date.now() - S.splash > 1400) return;
    var g = S.grid.querySelector('.bn-glass'); if (!g || calm()) return;
    g.classList.add('splash'); setTimeout(function () { g.classList.remove('splash'); }, 950);
    var p = centerOf(g); burst(p.x, p.y - 20, 14, { angle: -1.57, spread: 1.4, speed: .75 });
    S.splash = 0;
}

/* quote: mirrored from the old quote box; new quotes type themselves out */
function readQuote() {
    var t = $('home-quote-text'), a = $('home-quote-author');
    return { tx: t ? t.textContent.trim() : '', au: a ? a.textContent.trim() : '' };
}
function updateQuote() {
    var d = S.dyn.quote; if (!d) return;
    var q = readQuote(), key = q.tx + '|' + q.au;
    if (key === S.cache.quote) return;
    S.cache.quote = key; clearInterval(S.typeI);
    if (!q.tx) { d.innerHTML = '<div class="bn-q-text" style="opacity:.6">Loading a quote…</div>'; return; }
    var by = q.au ? '<div class="bn-q-by">' + esc(q.au) + '</div>' : '';
    if (calm() || D.hidden || !homeActive()) { d.innerHTML = '<div class="bn-q-text">' + esc(q.tx) + '</div>' + by; return; }
    d.innerHTML = '<div class="bn-q-text typing"></div>' + (q.au ? '<div class="bn-q-by" style="opacity:0">' + esc(q.au) + '</div>' : '');
    var el = d.firstChild, i = 0, step = Math.max(1, Math.ceil(q.tx.length / 80));
    S.typeI = setInterval(function () {
        i += step; el.textContent = q.tx.slice(0, i);
        if (i >= q.tx.length) { clearInterval(S.typeI); el.classList.remove('typing'); el.textContent = q.tx; var b = d.querySelector('.bn-q-by'); if (b) b.style.opacity = 1; }
    }, 24);
}

function paintInbox(soft) { var h = inboxHTML(), d = S.dyn.capture; if (!d) return; d.classList.toggle('bn-still', !!soft); if (d.innerHTML !== h) d.innerHTML = h; }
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
function tickClock() {
    var t = $('bn-clock-t');
    fxKick();
    if (!t || !homeActive() || D.hidden || !S.heroVis) return;
    var now = new Date();
    t.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    if (S.lastDay && S.lastDay !== isoOf(now)) render(false);
}

/* =====================================================
   6. BUILD
===================================================== */
function card(id, cls, ico, label, extra, body) {
    return '<section class="bn-card bn-' + cls + '" id="bn-' + id + '" style="--i:' + (card.n++) + '"><i class="bn-bd" aria-hidden="true"></i><div class="bn-hd"><span class="bn-ico" aria-hidden="true">' + ico + '</span><span class="bn-lb">' + label + '</span><span class="bn-nt">' + (extra || '') + '</span></div>' + body + '</section>';
}
/* ---------- Jarvis card: the real Jarvis (jarvis.js) drives it, this only mirrors its state and sends it commands ---------- */
var JV_CMDS = [['What is left today', 'what is left today'], ['Brief me', 'brief me'], ['How am I doing', 'how am i doing'], ['Next class', 'next class']];
var JV_STATES = { off: 'Standby', wake: 'Say "Jarvis"', listen: 'Listening', think: 'Thinking', speak: 'Speaking' };
var MIC_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
var GRID_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18c2.5-7 13.5-7 16 0"/><circle cx="6" cy="17" r="1.4"/><circle cx="12" cy="11.5" r="1.4"/><circle cx="18" cy="17" r="1.4"/></svg>';
function jarvisBody() {
    var bars = '', eq = '', i;
    for (i = 0; i < 15; i++) bars += '<i></i>';
    for (i = 0; i < 7; i++) eq += '<rect class="eq" x="' + (43 + i * 5.2) + '" y="50" width="3" height="20" rx="1.5" style="animation-delay:-' + ((i * 37 % 11) / 10) + 's"/>';
    var orb = '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<circle class="r1" cx="60" cy="60" r="57" stroke-width="4" stroke-dasharray="1 4.97"/>' +
        '<circle class="r2" cx="60" cy="60" r="50" stroke-width="2" stroke-dasharray="70 22 6 6 6 47"/>' +
        '<circle class="r3" cx="60" cy="60" r="44" stroke-width="6" stroke-dasharray="17 6"/>' +
        '<path class="hx" d="M60 24 91 42v36L60 96 29 78V42Z"/><path class="hx in" d="M60 31 85 45.5v29L60 89 35 74.5v-29Z"/>' + eq + '</svg>';
    return '<div class="bn-jv"><button type="button" class="jo" data-act="jv-talk" aria-label="Talk to Jarvis">' + orb + '</button>' +
        '<div style="min-width:0;flex:1"><div class="bn-jv-state" id="bn-jv-state">Standby</div><div class="bn-jv-reply" id="bn-jv-reply">Tap the core and speak.</div><div class="bn-jv-heard" id="bn-jv-heard"></div><div class="bn-wave" aria-hidden="true">' + bars + '</div></div></div>';
}
function jvSync() {
    var root = $('jv-root'), card = $('bn-jarvis'); if (!card) return;
    var st = root ? (root.getAttribute('data-state') || 'off') : 'off';
    if (card.getAttribute('data-st') !== st) card.setAttribute('data-st', st);
    var t = $('bn-jv-state'); if (t) { var label = root ? (JV_STATES[st] || 'Standby') : 'Loading'; if (t.textContent !== label) t.textContent = label; }
    var n = $('bn-jv-note'); if (n) { var nt = !root ? 'loading' : st === 'off' ? 'standby' : 'online'; if (n.textContent !== nt) n.textContent = nt; }
}
function jvText() {
    var rep = $('jv-reply'), hd = $('jv-heard'), r = $('bn-jv-reply'), h = $('bn-jv-heard');
    var rt = rep ? rep.textContent.trim() : '', ht = hd ? hd.textContent.trim() : '';
    if (r && rt && r.textContent !== rt) r.textContent = rt;
    if (h && h.textContent !== ht) h.textContent = ht ? '“' + ht.replace(/^[“"]|[”"]$/g, '') + '”' : '';
}
function jvBind() {
    var root = $('jv-root');
    if (!root) { if ((S.jvTries = (S.jvTries || 0) + 1) < 60) setTimeout(jvBind, 700); return; }
    if (S.jvObs) return;
    jvSync(); jvText();
    if (window.MutationObserver) {
        S.jvObs = new MutationObserver(jvSync); S.jvObs.observe(root, { attributes: true, attributeFilter: ['data-state'] });
        var rep = $('jv-reply'), hd = $('jv-heard'), mo = new MutationObserver(jvText);
        if (rep) mo.observe(rep, { childList: true, characterData: true, subtree: true });
        if (hd) mo.observe(hd, { childList: true, characterData: true, subtree: true });
    }
}
function chipsHTML() { return CHIPS.map(function (c) { return '<button type="button" class="bn-chip" data-act="chip" data-t="' + esc(c) + '">' + esc(c) + '</button>'; }).join(''); }
var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    '<linearGradient id="bnRingGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0"/><stop offset=".55"/><stop offset="1"/></linearGradient>' +
    '<linearGradient id="bnSparkLine" x1="0" y1="0" x2="1" y2="0"><stop offset="0"/><stop offset=".6"/><stop offset="1"/></linearGradient>' +
    '<linearGradient id="bnSparkFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-opacity=".42"/><stop offset="1" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="bnFlameA" x1="0" y1="1" x2="0" y2="0"><stop offset="0"/><stop offset=".55"/><stop offset="1"/></linearGradient>' +
    '<linearGradient id="bnFlameB" x1="0" y1="1" x2="0" y2="0"><stop offset="0"/><stop offset="1"/></linearGradient></defs></svg>';

function build() {
    var home = $('tab-home');
    if (!home || $('bento')) return false;
    var grid = D.createElement('div');
    grid.id = 'bento'; grid.setAttribute('role', 'region'); grid.setAttribute('aria-label', 'Today dashboard');
    card.n = 0;
    var hasMic = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    grid.innerHTML = DEFS + '<div class="bn-ticker" aria-hidden="true"><div class="bn-tk-in" id="bn-tk"></div></div>' +
        card('hero', 'hero', '✦', 'Today', '', '<canvas class="bn-fx" aria-hidden="true"></canvas><div class="bn-heat" aria-hidden="true"></div><div class="bn-dyn"></div>') +
        card('capture', 'capture', '🧠', 'Clear your head', 'one thought per line',
            '<div class="bn-cap-box"><textarea id="bn-cap" rows="3" maxlength="600" placeholder="tomorrow: plan the gym split&#10;send the report before 5&#10;order vitamins" aria-label="Capture your thoughts, one per line"></textarea></div>' +
            '<div class="bn-cap-row">' + (hasMic ? '<button type="button" class="bn-btn ghost bn-mic" data-act="mic" aria-label="Dictate">🎤</button>' : '') +
            '<div class="bn-chips">' + chipsHTML() + '</div><button type="button" class="bn-btn" data-act="sort">Sort it →</button></div><div class="bn-inbox bn-dyn" data-slot="capture"></div>') +
        card('habits', 'habits', '🔁', 'Today console', '', '<div class="bn-dyn"></div>') +
        card('jarvis', 'jarvis', '🎙', 'Jarvis', '<span id="bn-jv-note">AI assistant</span>', jarvisBody()) +
        card('reading', 'reading', '📖', 'Reading', '', '<div class="v31-read v31-home"></div>') +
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
    S.grid = grid; S.dyn = {}; S.tkIn = $('bn-tk');
    ['hero', 'habits', 'water', 'month', 'week', 'streaks', 'quote', 'top3', 'brief'].forEach(function (id) { S.dyn[id] = grid.querySelector('#bn-' + id + ' > .bn-dyn'); });
    S.dyn.capture = grid.querySelector('[data-slot="capture"]');
    S.dyn.linehist = grid.querySelector('[data-slot="linehist"]');

    var qp = home.querySelector('.qp-wrap'), slot = $('bn-qp-slot');
    if (qp && slot) slot.appendChild(qp);
    var ta = $('bn-line-in'); if (ta) ta.value = lsGetRaw('bento_line_' + isoOf(new Date()));

    FX.cv = grid.querySelector('.bn-fx'); FX.c = FX.cv ? FX.cv.getContext('2d') : null; FX.p = [];
    if (!FX.c) FX.cv = null;
    var hero = $('bn-hero');
    if (hero && window.IntersectionObserver) new IntersectionObserver(function (es) { S.heroVis = es[0].isIntersecting; fxKick(); }, { threshold: 0 }).observe(hero);
    if (hero && window.ResizeObserver) new ResizeObserver(function () { fxResize(); }).observe(hero);

    bind(grid);
    S.built = true;
    R.classList.add('bento-on');
    return true;
}

/* =====================================================
   7. EVENTS
===================================================== */
function ripple(b, e) {
    if (!b.classList.contains('bn-btn') || calm()) return;
    var r = b.getBoundingClientRect(), x = e && e.clientX ? e.clientX - r.left : r.width / 2, y = e && e.clientY ? e.clientY - r.top : r.height / 2;
    b.style.setProperty('--bx', (x / r.width * 100).toFixed(0) + '%'); b.style.setProperty('--by', (y / r.height * 100).toFixed(0) + '%');
    b.classList.remove('rip'); void b.offsetWidth; b.classList.add('rip');
    setTimeout(function () { b.classList.remove('rip'); }, 650);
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
    if (a === 'jv-talk') { var m = $('jv-mic'); if (m) m.click(); else say('Jarvis is still loading.', 'info'); }
    else if (a === 'jv-cmd') { var cmd = b.getAttribute('data-t'); if (window.__jarvis && typeof __jarvis.run === 'function') __jarvis.run(cmd); else { var m2 = $('jv-mic'); if (m2) m2.click(); } }
    else if (a === 'ring') { if (typeof window.openSectionsRing === 'function') window.openSectionsRing(); else say('The sections menu is not loaded yet.', 'info'); }
    else if (a === 'habit') { if (typeof todayAct === 'function') todayAct(b.getAttribute('data-hid')); }
    else if (a === 'water') { if (typeof decWaterAdd === 'function') { var ml = +b.getAttribute('data-ml'); if (ml > 0) S.splash = Date.now(); decWaterAdd(ml); } }
    else if (a === 'q-new') { if (typeof generateHomeQuote === 'function') generateHomeQuote(); }
    else if (a === 'q-day') { if (typeof qotdOpen === 'function') qotdOpen(true); }
    else if (a === 'start-date') { if (typeof editStartDate === 'function') editStartDate(); }
    else if (a === 'chip') { var ta = $('bn-cap'); if (ta) { ta.value += (ta.value && !/\n$/.test(ta.value) ? '\n' : '') + b.getAttribute('data-t'); ta.focus(); } }
    else if (a === 'mic') toggleMic(b);
    else if (a === 'sort') {
        var cap = $('bn-cap'), n = cap ? addLines(cap.value) : 0;
        if (n) { cap.value = ''; say('Captured ' + n + (n > 1 ? ' thoughts.' : ' thought.'), 'info'); buzz(10); paintInbox(false); var p = centerOf(b); burst(p.x, p.y, 14, { speed: .7 }); }
        else if (cap) cap.focus();
    }
    else if (a === 'ib-toggle') { var L = lsGet(INBOX_KEY, []); if (L[i]) { L[i].d = !L[i].d; lsSet(INBOX_KEY, L); paintInbox(true); if (L[i].d) { var q = centerOf(b); burst(q.x, q.y, 14, { speed: .6 }); } } }
    else if (a === 'ib-del') { var L2 = lsGet(INBOX_KEY, []); L2.splice(i, 1); lsSet(INBOX_KEY, L2); paintInbox(true); }
    else if (a === 't3-add') t3Add();
    else if (a === 't3-toggle') {
        var T = lsGet(top3Key(), []);
        if (T[i]) {
            T[i].d = !T[i].d; lsSet(top3Key(), T); paintTop3(true);
            if (T[i].d) { buzz(12); var q2 = centerOf(b); burst(q2.x, q2.y, 18, { speed: .8 }); if (T.length === 3 && T.every(function (x) { return x.d; })) { say('Top 3 done. Take their soul.', 'win'); burst(innerWidth / 2, innerHeight * .4, 70, { speed: 1.2 }); } }
        }
    }
    else if (a === 't3-del') { var T2 = lsGet(top3Key(), []); T2.splice(i, 1); lsSet(top3Key(), T2); paintTop3(true); }
}
function onKey(e) {
    if (e.target && e.target.id === 'bn-t3-in' && e.key === 'Enter') { e.preventDefault(); t3Add(); }
    else if (e.target && e.target.id === 'bn-cap' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); var b = S.grid.querySelector('[data-act="sort"]'); if (b) b.click(); }
}
function onInput(e) {
    if (!e.target || e.target.id !== 'bn-line-in') return;
    var v = e.target.value; clearTimeout(S.lineT);
    S.lineT = setTimeout(function () {
        lsSetRaw('bento_line_' + isoOf(new Date()), v.trim());
        var s = $('bn-saved'); if (s) { s.classList.add('show'); setTimeout(function () { s.classList.remove('show'); }, 1400); }
    }, 450);
}
function onMove(e) {
    var c = e.target.closest ? e.target.closest('.bn-card') : null; if (!c) return;
    if (c.id === 'bn-hero') fxPointer(e);
    if (e.pointerType === 'touch' || S.raf) return;
    var cx = e.clientX, cy = e.clientY, tg = e.target;
    S.raf = requestAnimationFrame(function () {
        S.raf = 0;
        var r = c.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
        c.style.setProperty('--mx', x.toFixed(0) + 'px'); c.style.setProperty('--my', y.toFixed(0) + 'px');
        if (!calm() && r.height < 440) {
            c.style.setProperty('--ry', ((x / r.width - .5) * 5).toFixed(2) + 'deg');
            c.style.setProperty('--rx', ((.5 - y / r.height) * 5).toFixed(2) + 'deg');
        }
        var btn = tg.closest ? tg.closest('.bn-btn') : null;      // magnetic buttons
        if (btn && !calm()) { var br = btn.getBoundingClientRect(); btn.style.setProperty('--tx', ((cx - br.left - br.width / 2) * .16).toFixed(1) + 'px'); btn.style.setProperty('--ty2', ((cy - br.top - br.height / 2) * .22).toFixed(1) + 'px'); }
    });
}
function onOut(e) {
    var b = e.target.closest ? e.target.closest('.bn-btn') : null;
    if (b && !(e.relatedTarget && b.contains(e.relatedTarget))) { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty2', '0px'); }
}
function onLeave(e) { var c = e.currentTarget; c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); c.style.setProperty('--mx', '50%'); c.style.setProperty('--my', '-40%'); if (c.id === 'bn-hero') FX.pm = 0; }

function bind(grid) {
    grid.addEventListener('click', onClick);
    grid.addEventListener('keydown', onKey);
    grid.addEventListener('input', onInput);
    grid.addEventListener('pointermove', onMove, { passive: true });
    grid.addEventListener('pointerout', onOut);
    var cards = grid.querySelectorAll('.bn-card');
    for (var i = 0; i < cards.length; i++) cards[i].addEventListener('pointerleave', onLeave);
}

/* =====================================================
   7b. PERFORMANCE: pause what is off screen, one glass sweep at a time, and a frame-rate governor
===================================================== */
/* cards that are not on screen get .bn-off, which pauses their looping animation (see bento.css section 15) */
function visObserve() {
    if (!window.IntersectionObserver || !S.grid) return;
    if (S.visIO) S.visIO.disconnect();
    S.visIO = new IntersectionObserver(function (es) {
        es.forEach(function (en) { en.target.classList.toggle('bn-off', !en.isIntersecting); en.target.classList.toggle('bn-vis', en.isIntersecting); });
    }, { rootMargin: '120px 0px 120px 0px' });
    var cards = S.grid.querySelectorAll('.bn-card');
    for (var i = 0; i < cards.length; i++) S.visIO.observe(cards[i]);
}
/* instead of eleven cards each running their own endless shine, one visible card shines every few seconds */
function sweepTick() {
    if (calm() || lvl() >= 1 || D.hidden || !homeActive() || !S.grid) return;
    var vis = S.grid.querySelectorAll('.bn-card.bn-vis:not(.sweep):not(.bn-pre)');
    if (!vis.length) return;
    var c = vis[Math.floor(Math.random() * vis.length)];
    c.classList.add('sweep'); setTimeout(function () { c.classList.remove('sweep'); }, 1700);
}
/* governor: measures the real frame rate for about two seconds the first time Home is visible in a session.
   Under 44 fps it switches the heavy effects off (level 1), under 26 fps it stops all looping motion (level 2).
   The level is remembered, so the next visit starts light straight away. bento.fx(0|1|2) sets it by hand,
   bento.fx('auto') clears it, and localStorage bn_gov = off disables the measuring. */
function setLevel(n, persist) {
    n = Math.max(0, Math.min(2, n | 0));
    R.classList.toggle('bn-l1', n >= 1); R.classList.toggle('bn-l2', n >= 2);
    if (persist) lsSetRaw('bn_lvl', n ? String(n) : '');
    fxKick();
}
function govMeasure() {
    if (S.govDone) return;
    if (!homeActive() || D.hidden) { setTimeout(govMeasure, 2500); return; }
    S.govDone = true;
    var t0 = performance.now(), start = t0 + 900, end = t0 + 3000, n = 0, hid = false;
    function f(t) {
        if (D.hidden) hid = true;
        if (t >= start) n++;
        if (t < end) requestAnimationFrame(f); else done();
    }
    function done() {
        if (hid || !homeActive()) { S.govDone = false; setTimeout(govMeasure, 5000); return; }
        var fps = n / ((end - start) / 1000), cur = lvl(), want = fps < 26 ? 2 : fps < 44 ? 1 : 0;
        S.fps = Math.round(fps);
        if (want > cur) { setLevel(want, true); S.govDone = false; setTimeout(govMeasure, 3500); }          // measure again at the lighter level
        else if (fps >= 56 && cur > 0 && !S.govRaised) { S.govRaised = true; setLevel(cur - 1, true); }    // doing great: try one step richer next time
    }
    requestAnimationFrame(f);
}
function govStart() {
    if (lsGetRaw('bn_gov') === 'off') return;
    var saved = +lsGetRaw('bn_lvl') || 0; if (saved) setLevel(saved, false);
    setTimeout(govMeasure, 1200);
}

/* =====================================================
   8. HOOKS INTO THE EXISTING APP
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
    var con = $('home-console');
    if (con && window.MutationObserver && !S.obs) {
        S.obs = new MutationObserver(function () {
            if (Date.now() - S.lastWrap < 300) return;
            clearTimeout(S.obsT); S.obsT = setTimeout(function () { render(true); }, 60);
        });
        S.obs.observe(con, { childList: true });
    }
    var hq = $('hero-quote');
    if (hq && window.MutationObserver && !S.obsQ) {
        S.obsQ = new MutationObserver(function () { clearTimeout(S.qObsT); S.qObsT = setTimeout(updateQuote, 60); });
        S.obsQ.observe(hq, { childList: true, subtree: true, characterData: true });
    }
}
function rebuild() {
    var g = $('bento');
    if (g) { var qp = g.querySelector('.qp-wrap'), home = $('tab-home'); if (qp && home) home.appendChild(qp); g.parentNode.removeChild(g); }
    R.classList.remove('bento-on'); S.built = false; S.cache = {}; S.prevHab = null; S.prevPerfect = null; S.armT = 0;
    init();
}
function init() {
    try {
        if (!build()) return;
        hook();
        render(false);
        visObserve(); jvBind(); govStart();
        if (!S.sweepT) S.sweepT = setInterval(sweepTick, 3000);
        if (window.MutationObserver && !S.themeObs) S.themeObs = new MutationObserver(function () { S.cache = {}; FX.spr = null; render(false); }), S.themeObs.observe(R, { attributes: true, attributeFilter: ['data-theme'] });
        if (!S.clock) S.clock = setInterval(tickClock, 1000);
        D.addEventListener('visibilitychange', function () {
            R.classList.toggle('bn-paused', D.hidden);
            if (!D.hidden) { tickClock(); if (S.lastDay && S.lastDay !== isoOf(new Date())) render(false); }
        });
        window.addEventListener('resize', function () { clearTimeout(S.rsT); S.rsT = setTimeout(fxResize, 200); });
    } catch (e) {
        console.warn('bento init failed, old Home restored', e);
        R.classList.remove('bento-on');
    }
}
window.bento = {
    version: 3, render: function () { render(false); }, rebuild: rebuild,
    fx: function (n) { if (n === 'auto') { lsSetRaw('bn_lvl', ''); S.govDone = false; setLevel(0, false); govMeasure(); } else setLevel(+n || 0, true); return lvl(); },
    fps: function () { return S.fps; }
};
if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
