// hisaab-kit 5
// The page Hisaab makes at /@handle/<name>/: a work opens large on the same sheet, and Next goes on to the one after it.
(function () {
  var W = window.REEL || [];
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var frame = function (w) {
    if (w.kind === 'youtube') return 'https://www.youtube.com/embed/' + w.youtubeId + '?autoplay=1&rel=0&playsinline=1' + (w.start ? '&start=' + w.start : '') + (w.play ? '&end=' + (w.start + w.play) : '');
    if (w.kind === 'vimeo') return 'https://player.vimeo.com/video/' + w.vimeoId + '?autoplay=1' + (w.start ? '#t=' + w.start + 's' : '');
    if (w.kind === 'soundcloud') return w.widgetUrl.replace('visual=false', 'visual=true').replace('show_artwork=false', 'show_artwork=true') + '&auto_play=true';
    return '';
  };

  // ---- a page with a last day closes itself ----
  var main = $('main'), until = main && main.dataset.until;
  if (until && window.parent === window) { var d = new Date(), t = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    if (t > until) { main.textContent = ''; var p = document.createElement('div'); p.className = 'gone'; var h = document.createElement('h1'); h.textContent = 'This page has ended'; var a0 = document.createElement('a'); a0.className = 'u'; a0.href = main.dataset.home; a0.textContent = 'See all the work'; p.append(h, a0); main.append(p); return; } }

  // ---- one work, large ----
  var box = $('#watch'), from = null, n = 0, all = W.map(function (w, i) { return i; }).filter(function (i) { return W[i].plays && $('[data-watch="' + i + '"]'); });
  function close() { $('#watch-v').textContent = ''; box.classList.remove('on'); document.documentElement.style.overflow = ''; if (from) from.focus({ preventScroll: true }); }
  function show(i) {
    n = all.indexOf(i); var w = W[i], u = frame(w), el = document.createElement(u ? 'iframe' : w.kind === 'direct_audio' ? 'audio' : 'video');
    if (u) { el.title = w.title; el.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; el.allowFullscreen = true; }
    else { el.controls = true; el.autoplay = true; el.playsInline = true; el.onloadedmetadata = function () { if (w.start) el.currentTime = w.start; }; if (w.play) el.ontimeupdate = function () { if (el.currentTime >= w.start + w.play) { el.pause(); el.ontimeupdate = null; } }; }
    el.src = u || w.src; $('#watch-v').textContent = ''; $('#watch-v').append(el);
    var b = document.createElement('b'); b.textContent = w.title; $('#watch-t').textContent = ''; $('#watch-t').append(b, [w.role, w.year].filter(Boolean).join(', '));
    var x = $('#watch-n'), nx = all[n + 1]; x.style.display = nx === undefined ? 'none' : ''; if (nx !== undefined) x.textContent = 'Next: ' + W[nx].title;
    box.classList.add('on'); document.documentElement.style.overflow = 'hidden';
  }
  document.querySelectorAll('[data-watch]').forEach(function (a) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); from = a; show(+a.dataset.watch); $('#watch-x').focus(); }); });
  $('#watch-n').onclick = function () { if (all[n + 1] !== undefined) show(all[n + 1]); };
  $('#watch-x').onclick = close;
  document.addEventListener('keydown', function (e) { if (!box.classList.contains('on')) return; if (e.key === 'Escape') close();
    // The page behind it cannot be reached with Tab.
    if (e.key === 'Tab') { var l = ['#watch-n', '#watch-x'].map(function (q) { return $(q); }).filter(function (b) { return b.style.display !== 'none'; }), k = l.indexOf(document.activeElement); e.preventDefault(); l[(k + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); } });

  // ---- YouTube keeps a sharper picture for most films, but not for all ----
  document.querySelectorAll('img[data-big]').forEach(function (i) { if (!/img\.youtube\.com.*hqdefault/.test(i.src)) return; var x = new Image(); x.onload = function () { if (x.naturalWidth > 480) i.src = x.src; }; x.src = i.src.replace('hqdefault', 'maxresdefault'); });

  // In the Hisaab preview the page reloads after every change. Stay where he was.
  if (window.parent !== window) { try { var k = 'y' + location.pathname; addEventListener('scroll', function () { sessionStorage.setItem(k, scrollY); }); addEventListener('load', function () { setTimeout(function () { scrollTo(0, +sessionStorage.getItem(k) || 0); }, 150); }); } catch (e) {} }
})();
