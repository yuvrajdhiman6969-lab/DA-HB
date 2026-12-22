/* drawer.js v1 — the sections drawer opens only when you ask for it.
   Background: a script in index.html ("DASHBOARD LAYOUT: permanent left sidebar on wide screens") adds the class "open" to
   the drawer on load, after every tab switch, every 15 seconds and whenever the window is resized past 1024px.
   That script is left exactly as it is. This file just remembers whether YOU asked for the drawer (the three-lines
   button, or anything that calls openDrawer()) and quietly takes the "open" class back off if something else added it.
   On phones nothing changes: there the old script never forced the drawer open.
   Console:  drawerGuard.state()   drawerGuard.pin(true)  (pin(true) puts the old permanent sidebar back, together with removing drawer.css) */
(function () {
'use strict';
var D = document;
var G = { intent: false, pinned: false, undone: 0 };

function drawer() { return D.getElementById('drawer'); }

/* --- remember when the user (or the app on purpose) opens or closes the drawer --- */
function wrap(name, intent) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__dg) return;
    var w = function () {
        G.intent = intent;
        var r = orig.apply(this, arguments);
        return r;
    };
    w.__dg = true;
    window[name] = w;
}

/* --- take back an "open" that nobody asked for --- */
function onClass() {
    var d = drawer();
    if (!d || G.pinned || G.intent) return;
    if (d.classList.contains('open')) {
        d.classList.remove('open');
        d.setAttribute('aria-hidden', 'true');
        G.undone++;
    }
}

/* --- the menu button and the dim layer may also toggle the drawer without going through window.openDrawer
       (for example from inline onclick that resolved the function earlier): keep intent in sync with the real state --- */
function syncIntent() {
    var d = drawer();
    if (!d) return;
    var btn = D.getElementById('menu-btn');
    if (btn) btn.addEventListener('click', function () { G.intent = !d.classList.contains('open'); }, true);
    var ov = D.getElementById('drawer-overlay');
    if (ov) ov.addEventListener('click', function () { G.intent = false; }, true);
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') G.intent = false; }, true);
}

function init() {
    var d = drawer();
    if (!d) return;
    wrap('openDrawer', true);
    wrap('closeDrawer', false);
    syncIntent();
    new MutationObserver(onClass).observe(d, { attributes: true, attributeFilter: ['class'] });
    onClass();   // it may already have been opened before this file ran
}

window.drawerGuard = {
    state: function () { var d = drawer(); return { open: !!(d && d.classList.contains('open')), intent: G.intent, pinned: G.pinned, undone: G.undone }; },
    pin: function (on) { G.pinned = !!on; }
};

if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', init); else init();
})();
