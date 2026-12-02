/* Shared navbar, footer, active link and smooth page transitions */
(function () {
  'use strict';
  var P = window.PORTFOLIO, page = document.body.dataset.page;

  var items = P.nav.map(function (n) {
    return '<li class="nav-item"><a class="nav-link' + (n[2] === page ? ' active' : '') + '" href="' + n[1] + '">' + n[0] + '</a></li>';
  }).join('');
  document.getElementById('app-nav').innerHTML =
    '<nav class="navbar navbar-expand-lg navbar-dark fixed-top" id="topnav"><div class="container">' +
    '<a class="navbar-brand brand" href="index.html"><span class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/></svg></span><span>RNG<span class="dot">.</span></span></a>' +
    '<button class="navbar-toggler" id="navToggle" type="button" aria-expanded="false" aria-controls="nav" aria-label="Open menu"><span class="navbar-toggler-icon"></span></button>' +
    '<div class="collapse navbar-collapse" id="nav"><ul class="navbar-nav ms-auto gap-lg-2 align-items-lg-center"><li class="nav-ind" aria-hidden="true"></li>' + items +
    '<li class="nav-item d-flex align-items-center gap-2 ms-lg-2 mt-2 mt-lg-0"><button type="button" class="fx-btn" id="fxBtn" aria-label="Turn 3D effects on or off" title="3D effects on / off"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.200L16 19l2.200-.8z"/></svg></button><a class="btn btn-glow btn-sm" href="contact.html">Hire Me</a></li></ul></div></div></nav>';
  // Burger menu: handled here so it works instantly (does not wait for the Bootstrap CDN)
  var tg = document.getElementById('navToggle'), panel = document.getElementById('nav');
  function setMenu(open) {
    panel.classList.toggle('open', open);
    tg.setAttribute('aria-expanded', open ? 'true' : 'false');
    tg.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  tg.addEventListener('click', function () { setMenu(!panel.classList.contains('open')); });
  panel.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', function (e) {
    if (panel.classList.contains('open') && !e.target.closest('#topnav')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  window.addEventListener('resize', function () { if (window.innerWidth > 991) setMenu(false); });

  // Sliding highlight that glides to the hovered / active link (desktop)
  var ul = panel.querySelector('.navbar-nav'), ind = ul.querySelector('.nav-ind'), links = ul.querySelectorAll('.nav-link');
  function moveInd(a) {
    if (!a || window.innerWidth < 992) { ind.style.opacity = '0'; return; }
    var u = ul.getBoundingClientRect(), r = a.getBoundingClientRect();
    ind.style.width = r.width + 'px'; ind.style.height = r.height + 'px';
    ind.style.transform = 'translate3d(' + (r.left - u.left) + 'px,' + (r.top - u.top) + 'px,0)';
    ind.style.opacity = '1';
  }
  function home() { moveInd(ul.querySelector('.nav-link.active')); }
  Array.prototype.forEach.call(links, function (a) {
    a.addEventListener('mouseenter', function () { moveInd(a); });
    a.addEventListener('focus', function () { moveInd(a); });
  });
  ul.addEventListener('mouseleave', home);
  window.addEventListener('resize', home);
  window.addEventListener('load', home);
  home();
  ind.style.transition = 'none'; requestAnimationFrame(function () { requestAnimationFrame(function () { ind.style.transition = ''; }); });

  // 3D effects switch (remembered on this device)
  var root = document.documentElement;
  try { if (localStorage.getItem('rng-fx') === 'off') root.classList.add('no-fx'); } catch (e) {}
  var fxBtn = document.getElementById('fxBtn');
  if (fxBtn) fxBtn.addEventListener('click', function () {
    var off = root.classList.toggle('no-fx');
    try { localStorage.setItem('rng-fx', off ? 'off' : 'on'); } catch (e) {}
    window.dispatchEvent(new Event('fxchange'));
  });

  var pages = P.nav.map(function (n) { return '<li><a href="' + n[1] + '">' + n[0] + '</a></li>'; }).join('');
  var sys = P.projects.filter(function (p) { return p.url; }).map(function (p) {
    return '<li><a href="' + p.url + '" target="_blank" rel="noopener">' + p.name + '</a></li>';
  }).join('');
  document.getElementById('app-footer').innerHTML =
    '<footer class="foot"><div class="container"><div class="row g-4">' +
    '<div class="col-lg-4"><h6 class="brand">RNG<span class="dot">.</span></h6><p>' + P.owner.name + ' is a web developer from Lambunao, Iloilo who builds real, animated web systems with HTML, CSS, JavaScript, Bootstrap and Firebase.</p></div>' +
    '<div class="col-6 col-lg-2"><h6>Pages</h6><ul>' + pages + '</ul></div>' +
    '<div class="col-6 col-lg-3"><h6>Live Systems</h6><ul>' + sys + '</ul></div>' +
    '<div class="col-lg-3"><h6>Contact</h6><ul><li><a href="mailto:' + P.owner.email + '">' + P.owner.email + '</a></li><li>' + P.owner.school + '</li><li>' + P.owner.location + '</li><li><a href="' + P.owner.github + '" target="_blank" rel="noopener">GitHub: ' + P.owner.githubName + '</a></li><li><a href="' + P.owner.facebook + '" target="_blank" rel="noopener">Facebook: Roniel Nyke</a></li></ul></div>' +
    '</div><div class="copy"><p class="mb-1">Designed &amp; developed by <strong>' + P.owner.name + '</strong> - ' + P.owner.short + '</p>' +
    '<small>&copy; ' + new Date().getFullYear() + ' ' + P.owner.name + '. All rights reserved. &middot; <a href="LICENSE.txt" target="_blank" rel="noopener">License</a></small></div></div></footer>';

  // Page transitions
  document.body.classList.add('page-in');
  window.addEventListener('pageshow', function () { document.body.classList.remove('leaving'); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if (!/^(https?:|file:)$/.test(a.protocol) || a.origin !== location.origin) return;
    if (a.pathname === location.pathname) return;
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(function () { location.href = a.href; }, 380);
  });
})();
