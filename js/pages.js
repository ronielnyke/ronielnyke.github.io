/* Renders page content from data.js. Every block only runs if its container exists on the page. */
(function () {
  'use strict';
  var P = window.PORTFOLIO;
  var $ = function (s) { return document.querySelector(s); };
  function fill(sel, arr, fn) { var el = $(sel); if (el) el.innerHTML = arr.map(fn).join(''); }

  // Typing effect
  var out = $('#typed');
  if (out) {
    var wi = 0, ci = 0, del = false;
    (function type() {
      var w = P.words[wi];
      ci += del ? -1 : 1;
      out.textContent = w.substring(0, ci);
      var t = del ? 45 : 95;
      if (!del && ci === w.length) { del = true; t = 1400; }
      else if (del && ci === 0) { del = false; wi = (wi + 1) % P.words.length; t = 350; }
      setTimeout(type, t);
    })();
  }

  // Owner photo: place owner.jpg (or .jpeg / .png / .webp) in the portfolio folder
  var img = $('#ownerImg'), st = $('#portrait');
  if (img && st) {
    var list = ['assets/owner.jpg', 'assets/owner.jpeg', 'assets/owner.png', 'assets/owner.webp', 'owner.jpg', 'owner.png'], k = 0;
    var next = function () { if (k < list.length) img.src = list[k++]; };
    img.addEventListener('load', function () { if (img.naturalWidth > 0) st.classList.add('has-photo'); });
    img.addEventListener('error', next);
    next();
  }

  // Tech marquee
  var mq = $('#marquee');
  if (mq) {
    var one = P.tech.map(function (t) { return '<span>' + t + '</span>'; }).join('');
    mq.innerHTML = '<div class="marquee-track">' + one + one + '</div>';
  }

  fill('#serviceList', P.services, function (s) {
    return '<div class="col-md-6 col-lg-3 reveal"><div class="glass svc tilt"><div class="ic">' + s[0] + '</div><h5>' + s[1] + '</h5><p>' + s[2] + '</p></div></div>';
  });
  fill('#skillList', P.skills, function (s) {
    return '<div class="col-md-6 reveal"><div class="glass skill"><div class="d-flex justify-content-between"><strong>' + s[0] + '</strong><span>' + s[1] + '%</span></div><div class="bar"><i data-w="' + s[1] / 100 + '"></i></div></div></div>';
  });
  fill('#focusList', P.focus, function (s) {
    return '<div class="col-md-6 col-lg-3 reveal"><div class="glass svc tilt"><div class="ic">' + s[0] + '</div><h5>' + s[1] + '</h5><p>' + s[2] + '</p></div></div>';
  });
  fill('#otherList', P.others, function (s) {
    return '<div class="col-md-6 col-lg-4 reveal"><div class="glass svc tilt"><div class="ic">' + s[0] + '</div><h5>' + s[1] + ' <span class="ver">' + s[2] + '</span></h5><p>' + s[3] + '</p></div></div>';
  });
  fill('#stepList', P.steps, function (s) {
    return '<div class="col-md-6 col-lg reveal"><div class="glass step tilt"><b>' + s[0] + '</b><h5>' + s[1] + '</h5><p>' + s[2] + '</p></div></div>';
  });
  fill('#whyList', P.why, function (s) {
    return '<div class="col-md-6 col-lg-3 reveal"><div class="glass why"><h6>' + s[0] + '</h6><p>' + s[1] + '</p></div></div>';
  });

  function thumb(p) {
    var chip = '<span class="chip' + (p.status === 'Live' ? '' : ' dev') + '"><i></i>' + (p.status || 'Live') + '</span>' + (p.badge ? '<span class="chip cl">' + p.badge + '</span>' : '');
    return '<div class="thumb ' + p.cls + '">' + chip + '<img class="logo" src="' + p.logo + '" alt="' + p.name + ' logo" onload="this.parentNode.classList.add(\'has-logo\')" onerror="this.remove()"><span>' + p.icon + '</span></div>';
  }
  var ver = function (p) { return p.ver ? '<span class="ver">' + p.ver + '</span>' : ''; };

  // Featured systems (home): only the ones that have a live link
  var live = P.projects.filter(function (p) { return p.url; });
  fill('#featured', live, function (p) {
    return '<div class="col-lg-4 reveal"><a class="glass mini tilt" href="' + p.url + '" target="_blank" rel="noopener">' + thumb(p) +
      '<div><h5>' + p.name + ' ' + ver(p) + '</h5><p>' + p.role + '</p><p class="text-info">' + p.host + '</p></div><span class="go">&#8599;</span></a></div>';
  });


  // Real numbers on the home page come straight from data.js
  var cnt = { cLive: live.length, cProj: P.projects.length + P.others.length, cCap: P.services.length, cTech: P.tech.length };
  Object.keys(cnt).forEach(function (id) { var el = document.getElementById(id); if (el) el.setAttribute('data-count', cnt[id]); });

  // Floating 3D glass tiles around the portrait: one per live system, each opens the real site
  var stage = $('#portrait .p-float');
  if (stage) {
    var cfg = [['-17%', '24%', 64, 150, 'rgba(99,102,241,.55)'], ['90%', '2%', 58, 120, 'rgba(236,72,153,.5)'], ['-14%', '88%', 60, 170, 'rgba(6,182,212,.5)'],
               ['88%', '54%', 68, 190, 'rgba(245,158,11,.6)'], ['76%', '91%', 56, 130, 'rgba(34,211,238,.5)'], ['30%', '-9%', 54, 100, 'rgba(56,189,248,.5)']];
    live.slice(0, cfg.length).forEach(function (p, i) {
      var c = cfg[i], a = document.createElement('a');
      a.className = 'tile3d'; a.href = p.url; a.target = '_blank'; a.rel = 'noopener'; a.title = p.name;
      a.setAttribute('aria-label', p.name + ' (opens in a new tab)');
      a.style.cssText = '--x:' + c[0] + ';--y:' + c[1] + ';--s:' + c[2] + 'px;--z:' + c[3] + 'px;--tg:' + c[4] + ';--in:' + (0.7 + i * 0.15).toFixed(2) + 's;--dur:' + (5.5 + i * 0.6).toFixed(1) + 's;--dl:0s';
      a.innerHTML = '<img src="' + p.logo + '" alt="">';
      stage.appendChild(a);
    });
  }

  // Systems search (like the search bar in the reference). Ctrl/Cmd + K, arrow keys, Enter and Esc all work.
  var qBox = $('#search'), qIn = $('#q'), qRes = $('#searchRes');
  if (qBox && qIn && qRes) {
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
    var kb = $('#kbdHint'); if (kb) kb.textContent = mac ? '\u2318 K' : 'Ctrl K';
    qIn.placeholder = window.innerWidth < 576 ? 'Search ' + P.projects.length + ' systems...' : 'Search ' + P.projects.length + ' systems... try "map", "login" or "receipt"';
    var hay = P.projects.map(function (p) { return (p.name + ' ' + p.role + ' ' + p.desc + ' ' + p.tags.join(' ') + ' ' + p.can.join(' ') + ' ' + (p.host || '')).toLowerCase(); });
    var shown = [], cur = 0;
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    function paint() {
      var q = qIn.value.trim().toLowerCase(), terms = q.split(/\s+/).filter(Boolean), out = '';
      shown = P.projects.map(function (p, i) { return { p: p, i: i }; }).filter(function (o) {
        return terms.every(function (t) { return hay[o.i].indexOf(t) > -1; });
      }).sort(function (a, b) {
        var an = terms.length && a.p.name.toLowerCase().indexOf(terms[0]) > -1 ? 0 : 1, bn = terms.length && b.p.name.toLowerCase().indexOf(terms[0]) > -1 ? 0 : 1;
        return an - bn || a.i - b.i;
      }).map(function (o) { return o.p; });
      if (cur >= shown.length) cur = 0;
      if (!shown.length) { qRes.innerHTML = '<div class="sr-empty">No system matches &ldquo;' + esc(qIn.value) + '&rdquo;. Try another word.</div>'; return; }
      out += '<div class="sr-label">' + (terms.length ? shown.length + ' result' + (shown.length > 1 ? 's' : '') : 'All systems') + '</div>';
      shown.forEach(function (p, i) {
        var ext = !!p.url;
        out += '<a class="sr-item' + (i === cur ? ' on' : '') + '" href="' + (ext ? p.url : 'projects.html') + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + ' data-i="' + i + '">' +
          '<img src="' + p.logo + '" alt=""><span><b>' + esc(p.name) + (p.ver ? ' <small style="display:inline">' + p.ver + '</small>' : '') + '</b><small>' + esc(p.role) + '</small></span><span class="go">' + (ext ? '&#8599;' : '&rarr;') + '</span></a>';
      });
      qRes.innerHTML = out;
    }
    function open() { qBox.classList.add('open'); paint(); }
    function close() { qBox.classList.remove('open'); }
    qIn.addEventListener('focus', open);
    qIn.addEventListener('input', function () { cur = 0; open(); });
    qIn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!qBox.classList.contains('open')) open();
        if (shown.length) { cur = (cur + (e.key === 'ArrowDown' ? 1 : shown.length - 1)) % shown.length; paint(); var on = qRes.querySelector('.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' }); }
      } else if (e.key === 'Enter') {
        var a = qRes.querySelector('.sr-item.on') || qRes.querySelector('.sr-item'); if (a) { e.preventDefault(); a.click(); }
      } else if (e.key === 'Escape') { close(); qIn.blur(); }
    });
    qRes.addEventListener('pointermove', function (e) {
      var a = e.target.closest ? e.target.closest('.sr-item') : null;
      if (a && +a.dataset.i !== cur) { cur = +a.dataset.i; Array.prototype.forEach.call(qRes.querySelectorAll('.sr-item'), function (n, k) { n.classList.toggle('on', k === cur); }); }
    });
    document.addEventListener('click', function (e) { if (!qBox.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); qIn.focus(); qIn.select(); }
    });
  }

  // Flip cards (systems page)
  fill('#projectList', P.projects, function (p) {
    var btn = p.url
      ? '<a class="btn btn-glow w-100 mt-auto" href="' + p.url + '" target="_blank" rel="noopener">Visit ' + p.host + ' &#8599;</a>'
      : '<span class="btn btn-outline-glow w-100 mt-auto disabled">Coming Soon</span>';
    var links = p.links.length ? '<div class="d-flex flex-wrap gap-2 mb-3">' + p.links.map(function (l) {
      return '<a class="btn btn-sm btn-outline-glow" href="' + l[1] + '" target="_blank" rel="noopener">' + l[0] + '</a>';
    }).join('') + '</div>' : '';
    return '<div class="col-md-6 col-xl-4 reveal"><div class="flip" tabindex="0"><div class="flip-in">' +
      '<div class="side front">' + thumb(p) + '<h3>' + p.name + ' ' + ver(p) + '</h3><p class="role">' + p.role + '</p><p>' + p.desc + '</p>' +
      '<div class="tags">' + p.tags.map(function (t) { return '<em>' + t + '</em>'; }).join('') + '</div>' + btn + '<span class="hint">&#8635; Flip to see what it can do</span></div>' +
      '<div class="side back"><h4>' + p.name + ' ' + ver(p) + '</h4><ul>' + p.can.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>' + links + btn + '</div>' +
      '</div></div></div>';
  });

  // Contact form (opens the visitor's email app)
  var form = $('#contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = $('#cName').value.trim(), m = $('#cEmail').value.trim(), msg = $('#cMsg').value.trim(), o = $('#formMsg');
      if (!n || !/^\S+@\S+\.\S+$/.test(m) || !msg) {
        o.className = 'mt-3 text-center text-danger';
        o.textContent = 'Please enter your name, a valid email and a message.';
        return;
      }
      window.location.href = 'mailto:' + P.owner.email + '?subject=' + encodeURIComponent('Portfolio message from ' + n) +
        '&body=' + encodeURIComponent(msg + '\n\nFrom: ' + n + ' (' + m + ')');
      o.className = 'mt-3 text-center text-info';
      o.textContent = 'Opening your email app... thank you!';
      form.reset();
    });
  }
})();
