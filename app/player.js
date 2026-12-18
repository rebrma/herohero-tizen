/* Playback uses the URL returned for the selected post in this session. */
window.TVPlayer = (function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  var panel = el('player'), video = el('video'), surface = el('samsungPlayer');
  var controls = el('controls'), toggle = el('toggle'), message = el('playerMessage');
  var av = window.webapis && window.webapis.avplay;
  var engine = '', serial = 0, returnFocus, hideTimer, playing = false, audioOnly = false;
  var timeline = window.createTVTimeline(seekTo,show);
  var avLive = false, nextQualityCheck = 0;
  var stream = null, chosenHeight = null;
  var options = {}, resumeAt = 0, pendingSeek = null, lastSeconds = 0, lastDuration = 0;
  var declaredLive = false, ended = false, htmlLive = false, playlistKnown = true, lastProgressAt = 0, mount = 0;
  function report(reason) {
    if (!options.onPosition || ended || pendingSeek || resumeAt > 0 || !playlistKnown ||
        avLive || htmlLive || !Number.isFinite(lastDuration) || lastDuration <= 0 ||
        (lastSeconds <= 0 && reason !== 'seek' && reason !== 'ended')) return;
    if (reason === 'progress' && Date.now() - lastProgressAt < 5000) return;
    lastProgressAt = Date.now();
    try { options.onPosition(reason === 'ended' ? lastDuration : lastSeconds,lastDuration,reason); } catch (_) {}
  }
  function observed(seconds, duration) {
    if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(seconds)) return;
    lastDuration = duration;
    if (resumeAt > 0 || pendingSeek || ended || seconds <= 0) return;
    lastSeconds = seconds;
    report('progress');
  }
  function rememberForFallback() {
    // A renderer failure may reset its clocks before the error callback.
    if (!resumeAt && !avLive && !htmlLive) resumeAt = lastSeconds;
  }
  function confirmed(target, actual) {
    if (!pendingSeek || pendingSeek.target !== target || !Number.isFinite(actual) || Math.abs(actual - target) > 3) return;
    resumeAt = 0;
    pendingSeek = null;
    lastSeconds = actual;
    report('seek');
  }
  function finish() {
    report('ended');
    ended = true;
  }
  var qualityList = document.createElement('div');
  qualityList.id = 'qualityMenu';
  qualityList.hidden = true;
  qualityList.setAttribute('role','group');
  qualityList.setAttribute('aria-label','Rozlišení videa');
  controls.appendChild(qualityList);

  function hideQuality(restoreFocus) {
    qualityList.hidden = true;
    el('qualityChoice').setAttribute('aria-expanded','false');
    if (restoreFocus) el('qualityChoice').focus();
    show();
  }
  function showChoices() {
    if (!stream) return;
    var levels = stream.levels().filter(function (level) {return level.height > 0;});
    if (!levels.length) return;
    qualityList.textContent = '';
    var heights = Array.from(new Set(levels.map(function(level){return level.height;}))).sort(function(a,b){return b-a;});
    var options = [null].concat(heights.slice(1));
    var selected;
    options.forEach(function (height) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = height === null ? 'Nejvyšší (' + heights[0] + 'p)' : height + 'p';
      button.setAttribute('aria-pressed',String(height === chosenHeight));
      if (height === chosenHeight) selected = button;
      button.onclick = function () {
        stream.choose(height);
        chosenHeight = height;
        el('qualityChoice').textContent = 'Kvalita · ' + (height ? height + 'p' : 'Nejvyšší');
        hideQuality(true);
      };
      qualityList.appendChild(button);
    });
    qualityList.hidden = false;
    el('qualityChoice').setAttribute('aria-expanded','true');
    (selected || qualityList.firstElementChild).focus();
    clearTimeout(hideTimer);
  }
  el('qualityChoice').onclick = showChoices;
  function showResolution(force) {
    if (!force && (controls.hidden || Date.now() < nextQualityCheck)) return;
    nextQualityCheck = Date.now() + 2000;
    var width = video.videoWidth, height = video.videoHeight;
    if (engine === 'av' && !audioOnly) {
      try {
        var track = av.getCurrentStreamInfo().find(function (t) { return t.type === 'VIDEO'; });
        var data = track && JSON.parse(track.extra_info || '{}');
        width = Number(data && (data.Width || data.width));
        height = Number(data && (data.Height || data.height));
      } catch (_) { width = height = 0; }
    }
    el('qualityInfo').textContent = !audioOnly && width > 0 && height > 0 ? width + ' × ' + height : '';
  }
  function updateAvTime(ms) {
    var length = 0;
    try { length = av.getDuration(); } catch (_) {}
    if (avLive) resumeAt = 0;
    if (pendingSeek && pendingSeek.accepted) confirmed(pendingSeek.target,ms / 1000);
    observed(ms / 1000,length / 1000);
    timeline.update(ms, length, avLive, true);
    showResolution(false);
  }
  function updateHtmlTime() {
    showResolution(false);
    if (!stream && playlistKnown && video.duration === Infinity) htmlLive = true;
    if (htmlLive) resumeAt = 0;
    observed(video.currentTime,video.duration);
    timeline.update(video.currentTime * 1000, video.duration * 1000, htmlLive, video.seekable.length > 0);
  }
  function show() {
    clearTimeout(hideTimer);
    var wasHidden = controls.hidden;
    controls.hidden = false;
    if (wasHidden) { toggle.focus(); showResolution(true); }
    if (playing && !audioOnly && !timeline.editing() && qualityList.hidden) hideTimer = setTimeout(function () { controls.hidden = true; }, 5000);
  }
  function state(isPlaying) {
    playing = isPlaying;
    toggle.textContent = isPlaying ? 'Pozastavit' : 'Přehrát';
    show();
  }
  function reset() {
    var old = engine;
    ++mount;
    pendingSeek = null;
    htmlLive = declaredLive;
    lastDuration = 0;
    playlistKnown = true;
    engine = '';
    if (stream) { stream.destroy(); stream = null; }
    chosenHeight = null;
    qualityList.hidden = true;
    el('qualityChoice').hidden = true;
    el('qualityChoice').setAttribute('aria-expanded','false');
    el('qualityChoice').textContent = 'Kvalita · Nejvyšší';
    if (old === 'av') {
      try { av.stop(); } catch (_) {}
      try { av.close(); } catch (_) {}
    }
    video.onerror = video.onplaying = video.onpause = video.ontimeupdate = video.onended = null;
    video.onloadedmetadata = video.ondurationchange = video.onprogress = video.oncanplay = video.onseeked = null;
    avLive = false;
    nextQualityCheck = 0;
    el('qualityInfo').textContent = '';
    timeline.update(0,0,false,false);
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.hidden = surface.hidden = true;
    clearTimeout(hideTimer);
    playing = false;
  }
  function close() {
    if (panel.hidden) return;
    report('close');
    var callback = options.onClose;
    options = {};
    serial++;
    reset();
    panel.hidden = true;
    document.body.classList.remove('playback');
    if (typeof callback === 'function') { try { callback(); } catch (_) {} }
    if (returnFocus && document.contains(returnFocus)) returnFocus.focus();
  }
  function error() {
    state(false);
    el('playerWeb').hidden = !el('playerWeb').hasAttribute('href');
    message.textContent = 'Tento záznam se nepodařilo přehrát. Zkus ho otevřít na webu Herohero.';
  }
  function open(media, title, source, webUrl, settings) {
    if (!panel.hidden) close();
    options = settings || {};
    declaredLive = media.live === true;
    resumeAt = Number.isFinite(options.startSeconds) && options.startSeconds > 0 ? options.startSeconds : 0;
    lastSeconds = 0;
    lastDuration = 0;
    lastProgressAt = 0;
    ended = false;
    var run = ++serial;
    reset();
    returnFocus = source;
    document.body.classList.add('playback');
    panel.hidden = false;
    var webLink = el('playerWeb');
    webLink.removeAttribute('href');
    webLink.hidden = true;
    if (webUrl) webLink.href = webUrl;
    el('nowPlaying').textContent = title;
    audioOnly = media.type === 'audio';
    message.textContent = 'Načítám přehrávání…';
    el('position').textContent = '';
    state(false);
    toggle.focus();
    function html(useStream) {
      if (run !== serial) return;
      reset();
      engine = 'html';
      video.hidden = false;
      var generation = mount, started = false, readyToStart = false;
      function current() { return run === serial && mount === generation && engine === 'html'; }
      function startVideo() {
        readyToStart = true;
        prepareHtml();
      }
      function prepareHtml() {
        if (!current()) return;
        updateHtmlTime();
        if (!readyToStart || !playlistKnown) return;
        if (resumeAt > 0 && !htmlLive) {
          if (video.readyState < 1 || !Number.isFinite(video.duration) || !video.duration || pendingSeek) return;
          var target = Math.min(resumeAt,Math.max(0,video.duration - 0.1));
          if (Math.abs(video.currentTime - target) > 0.1) {
            pendingSeek = {target:target};
            try { video.currentTime = target; } catch (_) { pendingSeek = null; }
            return;
          }
          resumeAt = 0;
        }
        if (started) return;
        started = true;
        video.play().catch(function (e) {
          if (!current() || e.name === 'AbortError') return;
          if (e.name === 'NotAllowedError') { message.textContent = 'Spusť pořad tlačítkem Přehrát.'; state(false); }
          else error();
        });
      }
      video.onseeked = function () {
        if (!current() || !pendingSeek) return;
        var target = pendingSeek.target;
        confirmed(target,video.currentTime);
        if (pendingSeek) {
          pendingSeek = null;
          message.textContent = 'Uloženou pozici se nepodařilo načíst.';
          if (resumeAt > 0) return;
        }
        prepareHtml();
      };
      video.onplaying = function () { if (!current()) return; ended = false; message.textContent = ''; state(true); };
      video.onpause = function () { if (current()) { if (!video.ended) report('pause'); state(false); } };
      video.onended = function () { if (current()) { finish(); state(false); } };
      video.ontimeupdate = video.onloadedmetadata = video.ondurationchange = video.onprogress = video.oncanplay = prepareHtml;
      video.onerror = function () { if (current()) error(); };
      if (useStream && window.TVStream) {
        playlistKnown = false;
        stream = window.TVStream.create(video,media.url,{
          onPlaylist: function (live) { if (current()) { playlistKnown = true; htmlLive = declaredLive || live; prepareHtml(); } },
          onLevels: function () { if(stream) el('qualityChoice').hidden = stream.levels().length < 2; },
          onReady: startVideo,
          onQuality: function () {showResolution(true);},
          onFatal: function () {
            if (run !== serial || !stream) return;
            rememberForFallback();
            reset();
            if (av) native(); else html(false);
          }
        });
        if (stream) return;
        if (av) { reset(); return native(); }
        playlistKnown = true;
      }
      video.src = media.url;
      startVideo();
    }
    if (!audioOnly && window.TVStream && /mpegurl|m3u8/i.test(media.mime + ' ' + media.url)) return html(true);
    if (!av || !(/mpegurl|m3u8|dash\+xml|\.mpd\b/i.test(media.mime || '') || /\.(m3u8|mpd)(?:$|[?#])/i.test(media.url))) return html();
    native();
    function native() {
    engine = 'av';
    var active = function () { return run === serial && engine === 'av'; };
    var fallback = function () { if (active()) { rememberForFallback(); html(false); } };
    try {
      av.open(media.url);
      if (!audioOnly) {
        try {
          av.setStreamingProperty('ADAPTIVE_INFO','STARTBITRATE=HIGHEST|SKIPBITRATE=HIGHEST');
        } catch (_) { /* Older models can play the same master with default adaptation. */ }
      }
      surface.hidden = false;
      av.setDisplayRect(0, 0, 1920, 1080);
      av.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX');
      av.setListener({
        onerror: fallback,
        onstreamcompleted: function () { if (active()) { finish(); close(); } },
        oncurrentplaytime: function (ms) { if (active()) { updateAvTime(ms); restoreAv(); } }
      });
      av.prepareAsync(function () {
        if (!active()) return;
        try {
          avLive = /^(true|1)$/i.test(String(av.getStreamingProperty('IS_LIVE')).trim());
        } catch (_) {}
        avLive = avLive || declaredLive;
        updateAvTime(0);
        try { av.play(); message.textContent = ''; state(true); restoreAv(); } catch (_) { fallback(); }
      }, fallback);
    } catch (_) { fallback(); }
    function restoreAv() {
      if (!active() || !playing || !resumeAt || pendingSeek || !lastDuration || avLive) return;
      var target = Math.min(resumeAt,Math.max(0,lastDuration - 0.1));
      avSeek(target,fallback);
    }
    }
  }
  function playPause() {
    try {
      if (engine === 'av') {
        var current = av.getState();
        if (current === 'PLAYING') { av.pause(); report('pause'); state(false); }
        if (current === 'PAUSED' || current === 'READY') { av.play(); state(true); }
      } else if (engine === 'html') {
        if (video.paused) video.play().catch(error);
        else video.pause();
      }
    } catch (_) { error(); }
  }
  function avSeek(target, failed) {
    var generation = mount;
    var request = {target:target,accepted:false};
    pendingSeek = request;
    function rejected() {
      if (generation !== mount || pendingSeek !== request) return;
      pendingSeek = null;
      failed();
    }
    try {
      av.seekTo(Math.round(target * 1000),function () {
        if (generation !== mount || pendingSeek !== request) return;
        request.accepted = true;
        try { confirmed(target,av.getCurrentTime() / 1000); } catch (_) {}
      },rejected);
    } catch (_) { rejected(); }
  }
  function seekTo(ms) {
    function failed() { message.textContent = 'Posun u tohoto pořadu není dostupný.'; }
    try {
      if (engine === 'av' && ['PLAYING', 'PAUSED'].indexOf(av.getState()) !== -1) {
        avSeek(ms / 1000,failed);
      } else if (engine === 'html' && video.seekable.length) {
        var ranges = video.seekable;
        var target = ms / 1000;
        for (var i = 0; i < ranges.length; i++) {
          if (target <= ranges.end(i) || i === ranges.length - 1) {
            target = Math.max(ranges.start(i), Math.min(ranges.end(i), target));
            pendingSeek = {target:target};
            video.currentTime = target;
            break;
          }
        }
      }
    } catch (_) { pendingSeek = null; failed(); }
  }
  toggle.onclick = playPause;
  el('rewind').onclick = function () { timeline.step(-10000); };
  el('forward').onclick = function () { timeline.step(10000); };
  el('closePlayer').onclick = close;
  panel.onmousemove = show;
  document.addEventListener('visibilitychange', function () { if (document.hidden && !panel.hidden) { report('hidden'); if (playing) playPause(); } });
  return { open: open, close: close, visible: function () { return !panel.hidden; },
    key: function (code, repeat) {
      if (!qualityList.hidden) {
        var item = document.activeElement;
        if (code === 10009 || code === 27) hideQuality(true);
        else if (code === 13 && qualityList.contains(item)) item.click();
        else if ((code === 37 || code === 38) && item.previousElementSibling) item.previousElementSibling.focus();
        else if ((code === 39 || code === 40) && item.nextElementSibling) item.nextElementSibling.focus();
        return true;
      }
      if (code === 10009 || code === 27) {
        if (timeline.cancel()) show();
        else close();
        return true;
      }
      if (code === 10252 || code === 415 || code === 19) {
        if (code === 10252 || (code === 415 && !playing) || (code === 19 && playing)) playPause();
        show(); return true;
      }
      if (code === 412 || code === 417) { timeline.step(code === 412 ? -10000 : 10000); return true; }
      var hidden = controls.hidden;
      show();
      if (hidden && [13,37,38,39,40].indexOf(code) !== -1) return true;
      if (code === 38 && !el('timeline').disabled) { el('timeline').focus(); return true; }
      if (code === 40 && document.activeElement === el('timeline')) { toggle.focus(); return true; }
      return timeline.key(code, repeat);
    }
  };
}());
