// hisaab-kit 4
// The page Hisaab makes at /@handle/<name>/: one player that runs through every work,
// and a window for watching a single one.
(function () {
  var W = window.REEL || [];
  var $ = function (q, el) { return (el || document).querySelector(q); };
  var frame = function (w) {
    if (w.kind === 'youtube') return 'https://www.youtube.com/embed/' + w.youtubeId + '?autoplay=1&rel=0' + (w.start ? '&start=' + w.start : '');
    if (w.kind === 'vimeo') return 'https://player.vimeo.com/video/' + w.vimeoId + '?autoplay=1' + (w.start ? '#t=' + w.start + 's' : '');
    if (w.kind === 'soundcloud') return w.widgetUrl.replace('visual=false', 'visual=true').replace('show_artwork=false', 'show_artwork=true') + '&auto_play=true';
    return '';
  };

  // ---- a page with a last day closes itself ----
  var main = $('main'), until = main && main.dataset.until;
  if (until && window.parent === window) { var d = new Date(), t = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    if (t > until) { main.textContent = ''; var p = document.createElement('div'); p.className = 'py-32 text-center'; var h = document.createElement('h1'); h.className = 'text-2xl font-semibold text-white'; h.textContent = 'This page has ended'; var a0 = document.createElement('a'); a0.className = 'inline-block mt-6 text-accent'; a0.href = main.dataset.home; a0.textContent = 'See all the work'; p.append(h, a0); main.append(p); return; } }

  // ---- his name stays in sight once the top has gone by ----
  var bar = $('#bar'), hero = $('#hero');
  if (bar && hero && window.IntersectionObserver) new IntersectionObserver(function (e) { var on = !e[0].isIntersecting; bar.classList.toggle('on', on); bar.setAttribute('aria-hidden', !on); bar.querySelectorAll('a').forEach(function (a) { a.tabIndex = on ? 0 : -1; }); }).observe(hero);

  // ---- one work, in a window ----
  var box = $('#watch'), from = null, players = [];
  function close() { $('#watch-v').textContent = ''; box.classList.add('hidden'); box.classList.remove('flex'); if (from) from.focus(); }
  document.querySelectorAll('[data-watch]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault(); from = a; players.forEach(function (p) { p.pause(); });
      var w = W[+a.dataset.watch], u = frame(w), el = document.createElement(u ? 'iframe' : w.kind === 'direct_audio' ? 'audio' : 'video');
      el.style.cssText = 'width:100%;height:' + (w.kind === 'direct_audio' ? 'auto' : '100%') + ';border:0';
      if (u) { el.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; el.allowFullscreen = true; } else { el.controls = true; el.autoplay = true; }
      el.src = u || w.src; $('#watch-v').textContent = ''; $('#watch-v').append(el);
      $('#watch-t').textContent = [w.title, w.role].filter(Boolean).join(' · ');
      box.classList.remove('hidden'); box.classList.add('flex'); $('#watch-x').focus();
    });
  });
  $('#watch-x').onclick = close;
  box.onclick = function (e) { if (e.target === box) close(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !box.classList.contains('hidden')) close(); });

  // ---- a row that slides ----
  document.querySelectorAll('[data-strip]').forEach(function (root) {
    var el = $('.strip', root), a = $('.sl', root), b = $('.sr', root);
    var see = function () { var end = el.scrollWidth - el.clientWidth; a.disabled = el.scrollLeft < 8; b.disabled = el.scrollLeft > end - 8; a.parentNode.style.visibility = end > 8 ? '' : 'hidden'; };
    var move = function (d) { el.scrollBy({ left: d * el.clientWidth * .8, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    a.onclick = function () { move(-1); }; b.onclick = function () { move(1); }; el.addEventListener('scroll', see, { passive: true }); addEventListener('resize', see); see();
  });

  // ---- the player ----
  var got = {};
  function script(u) { return got[u] = got[u] || new Promise(function (ok, no) { var s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); }); }
  var ytApi = null;
  function youtube() { return ytApi = ytApi || new Promise(function (ok, no) { window.onYouTubeIframeAPIReady = ok; script('https://www.youtube.com/iframe_api').catch(no); }); }

  document.querySelectorAll('[data-player]').forEach(function (root) {
    var list = (window.REEL_PLAYERS[+root.dataset.player] || []).map(function (i) { return W[i]; });
    if (!list.length) return;
    var stage = $('.reel-stage', root), poster = $('.poster', root), veil = $('.veil', root), vd = $('.vd', root), au = $('.au', root), sc = $('.sc', root), ytBox = $('.yt', root), vmBox = $('.vm', root);
    // The coloured wave is as wide as the whole one, and shows only as far as the film has played.
    var seek = $('.seek', root), wv2 = $('.wv2', root), fit = function () { wv2.style.width = seek.clientWidth + 'px'; }; fit(); addEventListener('resize', fit);
    var n = 0, on = false, started = false, busy = false, turn = 0, api = null, yt = null, vm = null, wg = null, loud = 1;

    var kinds = {
      direct_video: function (w) { return media(vd, w); },
      direct_audio: function (w) { return media(au, w); },
      youtube: function (w, me) {
        return youtube().then(function () {
          var a = { play: function () { yt.playVideo(); }, pause: function () { yt.pauseVideo(); }, at: function () { return yt.getCurrentTime ? yt.getCurrentTime() : 0; }, len: function () { return yt.getDuration ? yt.getDuration() : 0; }, to: function (s) { yt.seekTo(s, true); }, vol: function (v) { if (yt.setVolume) yt.setVolume(v * 100); } };
          if (yt) { yt.loadVideoById({ videoId: w.youtubeId, startSeconds: w.start }); return a; }
          return new Promise(function (ok) {
            var d = document.createElement('div'); ytBox.append(d);
            yt = new YT.Player(d, { width: '100%', height: '100%', videoId: w.youtubeId, playerVars: { controls: 0, rel: 0, playsinline: 1, start: w.start || 0 },
              events: {
                onReady: function () { ok(a); },
                onStateChange: function (e) { if (list[n].kind !== 'youtube') return; if (e.data === 1) set(true); else if (e.data === 2 && !busy) set(false); else if (e.data === 0) next(1); },
                onError: function () { if (list[n].kind === 'youtube') stuck(); }
              } });
          });
        });
      },
      vimeo: function (w) {
        return script('https://player.vimeo.com/api/player.js').then(function () {
          if (vm) { vm.destroy(); vmBox.textContent = ''; }
          vm = new Vimeo.Player(vmBox, { id: +w.vimeoId, controls: false, responsive: false, width: 1280 });
          var now = 0, len = 0; vm.on('timeupdate', function (d) { now = d.seconds; len = d.duration; }); vm.on('play', function () { set(true); }); vm.on('ended', function () { next(1); });
          return vm.ready().then(function () { return vm.setCurrentTime(w.start || 0).catch(function () {}); }).then(function () { return { play: function () { vm.play().catch(function () { set(false); }); }, pause: function () { vm.pause(); }, at: function () { return now; }, len: function () { return len; }, to: function (s) { vm.setCurrentTime(s); }, vol: function (v) { vm.setVolume(v).catch(function () {}); } }; });
        });
      },
      soundcloud: function (w) {
        return script('https://w.soundcloud.com/player/api.js').then(function () { return new Promise(function (ok) {
          // The widget can only be driven once it is a SoundCloud player.
          sc.onload = function () {
            wg = SC.Widget(sc); var now = 0, len = 0;
            wg.bind(SC.Widget.Events.READY, function () { wg.getDuration(function (d) { len = d / 1000; }); ok({ play: function () { wg.play(); if (w.start) setTimeout(function () { wg.seekTo(w.start * 1000); }, 300); }, pause: function () { wg.pause(); }, at: function () { return now; }, len: function () { return len; }, to: function (s) { wg.seekTo(s * 1000); }, vol: function (v) { wg.setVolume(v * 100); } }); });
            wg.bind(SC.Widget.Events.PLAY_PROGRESS, function (e) { now = e.currentPosition / 1000; }); wg.bind(SC.Widget.Events.FINISH, function () { next(1); });
          };
          sc.src = w.widgetUrl;
        }); });
      }
    };
    function media(el, w) {
      el.src = w.src; el.currentTime = w.start || 0; el.onended = function () { next(1); }; el.onerror = function () { if (list[n] === w) stuck(); };
      return Promise.resolve({ play: function () { el.play().then(function () { set(true); }).catch(function () { set(false); }); }, pause: function () { el.pause(); }, at: function () { return el.currentTime || 0; }, len: function () { return el.duration || 0; }, to: function (s) { el.currentTime = s; }, vol: function (v) { el.volume = Math.max(0, Math.min(1, v)); } });
    }
    function set(v) { on = v; $('.i1', root).classList.toggle('hidden', v); $('.i2', root).classList.toggle('hidden', !v); }
    // A film that cannot play here still gets its link, and the reel goes on.
    function stuck() { var me = turn; poster.hidden = false; $('.sub', root).textContent = 'This one only plays on its own site'; $('.out', root).classList.remove('hidden'); setTimeout(function () { if (me === turn) next(1); }, 6000); }
    function show() {
      var w = list[n]; $('.now', root).textContent = w.title; $('.sub', root).textContent = [w.role, w.who].filter(Boolean).join(' · ');
      var o = $('.out', root); o.href = w.url; o.classList.add('hidden'); $('.bar', root).style.width = 0;
      root.querySelectorAll('.reel-row').forEach(function (r, i) { r.setAttribute('aria-current', i === n); if (i === n && r.parentNode.scrollHeight > r.parentNode.clientHeight) r.parentNode.scrollTop = r.offsetTop - r.parentNode.offsetTop - 60; });
      poster.src = w.cover;
    }
    function load(i) {
      var me = ++turn, w; if (api) api.pause(); api = null; n = (i + list.length) % list.length; w = list[n]; busy = true; show();
      stage.classList.remove('wait'); $('.go', root).hidden = true; $('.go', root).style.display = 'none';
      ytBox.style.display = w.kind === 'youtube' ? '' : 'none'; vmBox.style.display = w.kind === 'vimeo' ? '' : 'none'; vd.hidden = w.kind !== 'direct_video';
      poster.hidden = w.kind === 'youtube' || w.kind === 'vimeo' || w.kind === 'direct_video';
      kinds[w.kind](w).then(function (a) { if (me !== turn) return; api = a; busy = false; loud = 1; a.vol(1); a.play(); veil.classList.remove('on'); }).catch(function () { if (me === turn) { busy = false; veil.classList.remove('on'); stuck(); } });
    }
    function next(d) { if (busy && d === 1) return; if (n + d >= list.length) { stop(); return; } busy = true; veil.classList.add('on'); setTimeout(function () { load(Math.max(0, n + d)); }, 450); }
    // At the end it goes back to the start and waits.
    function stop() { turn++; if (api) api.pause(); api = null; set(false); started = false; busy = false; n = 0; show(); poster.hidden = false; stage.classList.add('wait'); $('.go', root).hidden = false; $('.go', root).style.display = ''; }
    function play() { if (!started) { started = true; players.forEach(function (p) { if (p !== self) p.pause(); }); load(n); } else if (api) { if (on) { api.pause(); set(false); } else { api.play(); } } }
    var self = { pause: function () { if (on && api) { api.pause(); set(false); } } }; players.push(self);

    $('.go', root).onclick = play; $('.play', root).onclick = play;
    $('.next', root).onclick = function () { busy = false; started = true; next(1); }; $('.prev', root).onclick = function () { busy = false; started = true; next(-1); };
    root.querySelectorAll('.reel-row').forEach(function (r) { r.onclick = function () { started = true; load(+r.dataset.n); }; });
    $('.full', root).onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else if (stage.requestFullscreen) stage.requestFullscreen(); };
    $('.seek', root).onclick = function (e) { if (!api) return; var r = this.getBoundingClientRect(), s = span(); if (s) api.to((list[n].start || 0) + s * (e.clientX - r.left) / r.width); };
    function span() { var w = list[n], l = api ? api.len() : 0; if (w.play) return l ? Math.min(w.play, l - w.start) : w.play; return l ? l - w.start : 0; }
    setInterval(function () {
      if (!api || !on || busy) return; var s = span(), t = api.at() - (list[n].start || 0); if (!s) return;
      $('.bar', root).style.width = Math.max(0, Math.min(100, t / s * 100)) + '%';
      // A shorter cut fades out over its last second and a half.
      if (list[n].play) { var left = s - t; if (left < 1.5) { loud = Math.max(0, left / 1.5); api.vol(loud); } else if (loud < 1) { loud = 1; api.vol(1); } if (left <= 0.1) next(1); }
    }, 200);
    if (list.some(function (w) { return w.kind === 'youtube'; })) youtube().catch(function () {});
  });

  // In the Hisaab preview the page reloads after every change. Stay where he was.
  if (window.parent !== window) { try { var k = 'y' + location.pathname; addEventListener('scroll', function () { sessionStorage.setItem(k, scrollY); }); addEventListener('load', function () { setTimeout(function () { scrollTo(0, +sessionStorage.getItem(k) || 0); }, 150); }); } catch (e) {} }
})();
