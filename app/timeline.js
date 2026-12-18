/* Time values shared with AVPlay and HTMLMediaElement are in milliseconds. */
window.createTVTimeline = function (onSeek, showControls) {
  'use strict';
  var slider = document.getElementById('timeline');
  var label = document.getElementById('position');
  var hint = document.getElementById('seekPreview');
  var thumb = document.getElementById('timeThumb');
  var fill = document.getElementById('timeFill');
  var latest = 0, duration = 0, preview = null, held = 0, live = false;
  function clock(ms) {
    var s = Math.floor(ms / 1000);
    return Math.floor(s / 3600) + ':' + ('0' + Math.floor(s / 60) % 60).slice(-2) + ':' + ('0' + s % 60).slice(-2);
  }
  function draw() {
    var chosen = preview === null ? latest : preview;
    var pct = duration ? Math.min(100, 100 * chosen / duration) + '%' : '0%';
    fill.style.width = thumb.style.left = pct;
    label.textContent = clock(latest) + (live ? ' · Živě' : duration ? ' / ' + clock(duration) : ' · Délka není k dispozici');
    slider.setAttribute('aria-valuenow', String(Math.floor(chosen / 1000)));
    slider.setAttribute('aria-valuetext', clock(chosen));
    hint.hidden = preview === null && (document.activeElement !== slider || slider.disabled);
    if (!hint.hidden) hint.textContent = preview === null ? '◀ ▶ Vyber čas' : 'Přejít na ' + clock(preview) + '   ·   OK potvrdit   ·   Zpět zrušit';
  }
  function cancel() {
    var editing = preview !== null;
    preview = null;
    held = 0;
    draw();
    return editing;
  }
  function commit(value) {
    preview = null;
    held = 0;
    onSeek(Math.max(0, Math.min(value, Math.max(0, duration - 1))));
    draw();
    showControls();
  }
  function update(ms, total, isLive, seekable) {
    latest = Number.isFinite(ms) && ms > 0 ? ms : 0;
    live = !!isLive;
    duration = !live && Number.isFinite(total) && total > 0 ? total : 0;
    var enabled = !!duration && seekable !== false;
    slider.disabled = document.getElementById('rewind').disabled = document.getElementById('forward').disabled = !enabled;
    slider.setAttribute('aria-valuemax', String(Math.floor(duration / 1000)));
    if (!enabled) preview = null;
    if (preview !== null) preview = Math.min(duration, preview);
    draw();
  }
  slider.onfocus = function () { showControls(); draw(); };
  slider.onblur = function () { if (cancel()) showControls(); };
  slider.onkeyup = function () { held = 0; };
  slider.onclick = function (event) {
    if (slider.disabled) return;
    if (!event.detail) {
      if (preview !== null) commit(preview);
      return;
    }
    var rect = slider.firstElementChild.getBoundingClientRect();
    commit(duration * (event.clientX - rect.left) / rect.width);
  };
  return {
    update: update, cancel: cancel,
    editing: function () { return preview !== null; },
    step: function (ms) { if (!slider.disabled) commit(latest + ms); },
    key: function (code, repeat) {
      if (document.activeElement !== slider || slider.disabled) return false;
      if (code === 37 || code === 39) {
        held = repeat ? held + 1 : 0;
        var jump = held >= 9 ? Math.max(60000, duration / 100) : held >= 3 ? 30000 : 10000;
        var base = preview === null ? latest : preview;
        preview = Math.max(0, Math.min(duration, base + (code === 37 ? -jump : jump)));
        draw(); showControls(); return true;
      }
      if (code === 13 && preview !== null) { commit(preview); return true; }
      return false;
    }
  };
};
