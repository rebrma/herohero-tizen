/* HLS.js owns the master playlist, demuxing, alternate audio and MSE buffers. */
window.TVStream = (function () {
  'use strict';
  function create(video, mediaUrl, handlers) {
    var hls = null, closed = false, parsed = false, wanted = null;
    var startupTimer, choices = [], actual = null;
    function emit(name, value) {
      if (!closed && handlers && typeof handlers[name] === 'function') handlers[name](value);
    }
    function dimensions(level) {
      return { height: level.height, width: level.width, bitrate: level.bitrate || 0 };
    }
    function levels() {
      return choices.map(function (entry) { return dimensions(entry); });
    }
    function updateChoices() {
      var sorted = [];
      hls.levels.forEach(function (level, index) {
        if (level.height > 0 && level.width > 0) {
          sorted.push({index: index, width: level.width, height: level.height, bitrate: level.bitrate || 0});
        }
      });
      sorted.sort(function (a, b) { return b.height - a.height || b.width - a.width || b.bitrate - a.bitrate; });
      choices = sorted.filter(function (level, index) {
        return index === 0 || sorted[index - 1].height !== level.height;
      });
    }
    function select(height) {
      return height == null ? choices[0] : choices.find(function (entry) { return entry.height === height; });
    }
    function choose(height) {
      if (closed) return false;
      var entry = select(height);
      if (!entry) return false;
      wanted = height == null ? null : height;
      if (hls.manualLevel !== entry.index) hls.currentLevel = entry.index;
      return true;
    }
    function active() {
      return actual ? dimensions(actual) : null;
    }
    function loaded() {
      clearTimeout(startupTimer);
    }
    function destroy() {
      if (closed) return;
      closed = true;
      loaded();
      video.removeEventListener('loadeddata', loaded);
      if (hls) hls.destroy();
      hls = null;
      choices = [];
      actual = null;
    }
    function fail(reason) {
      if (closed) return;
      destroy();
      if (handlers && handlers.onFatal) handlers.onFatal(reason);
    }
    function start() {
      if (closed) return;
      var Hls = window.Hls;
      if (!Hls || !Hls.isSupported()) return fail('mse-unavailable');
      try {
        hls = new Hls({ autoStartLoad: false, capLevelToPlayerSize: false, enableWorker: false,
          backBufferLength: 20, maxBufferLength: 20, maxMaxBufferLength: 60, debug: false });
        var events = Hls.Events;
        hls.on(events.MEDIA_ATTACHED, function () { if (!closed) hls.loadSource(mediaUrl); });
        hls.on(events.MANIFEST_PARSED, function () {
          if (closed || parsed) return;
          parsed = true;
          updateChoices();
          var best = choices[0];
          if (best) {
            hls.startLevel = best.index;
            hls.loadLevel = best.index;
          }
          emit('onLevels', levels());
          if (closed) return;
          hls.startLoad();
          emit('onReady');
        });
        hls.on(events.LEVEL_LOADED, function (_, data) {
          if (data.details) emit('onPlaylist', !!data.details.live);
        });
        hls.on(events.LEVELS_UPDATED, function () {
          if (closed || !parsed) return;
          updateChoices();
          var entry = select(wanted) || choices[0];
          if (entry && hls.manualLevel !== entry.index) hls.nextLevel = entry.index;
          emit('onLevels', levels());
        });
        hls.on(events.LEVEL_SWITCHED, function (_, data) {
          if (closed) return;
          var level = hls.levels[data.level];
          actual = level && level.height > 0 ? dimensions(level) : null;
          emit('onQuality', active());
        });
        hls.on(events.ERROR, function (_, data) {
          if (data.fatal) fail(data.type || 'hls-error');
        });
        video.addEventListener('loadeddata', loaded);
        startupTimer = setTimeout(function () { fail('startup-timeout'); }, 35000);
        hls.attachMedia(video);
      } catch (_) { fail('mse-init'); }
    }
    Promise.resolve().then(start);
    return {levels: levels, choose: choose, active: active, destroy: destroy};
  }
  return {create: create};
}());
