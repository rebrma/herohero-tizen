/* Each shelf can load and retry independently. Keep the current row on screen
   while refreshing its positions after the viewer has closed a detail. */
window.createTVHome = function (openPost, bindImage, refreshImages) {
  'use strict';
  var t = TVI18n.t;
  var home = document.getElementById('homeScreen');
  var nav = document.getElementById('homeNav');
  var popular = document.getElementById('featuredRow'), recent = document.getElementById('continueRow');
  var rows = [recent,popular], requests = [0,0];

  function text(tag, value) {
    var element = document.createElement(tag);
    element.textContent = value;
    return element;
  }
  function card(post, history) {
    var button = document.createElement('button');
    button.className = 'homeCard';
    button.dataset.post = post.id;
    var art = document.createElement('span');
    art.className = 'episodeArt';
    if (post.image) {
      var image = document.createElement('img');
      image.alt = '';
      art.appendChild(image);
      bindImage(image,post.image);
    }
    var duration = Number(post.durationSeconds), elapsed = Number(post.progressSeconds);
    if (duration > 0) {
      var label = text('span',TVHistory.time(duration));
      label.className = 'episodeDuration';
      art.appendChild(label);
    }
    if (history && duration > 0 && elapsed > 0) {
      var progress = document.createElement('progress');
      progress.max = duration;
      progress.value = elapsed;
      progress.setAttribute('aria-label',t('played'));
      art.appendChild(progress);
    }
    var body = document.createElement('span');
    body.className = 'episodeInfo';
    body.appendChild(text('strong',post.title || t('post')));
    if (post.creator || post.subtitle) body.appendChild(text('small',post.creator || post.subtitle));
    button.appendChild(art);
    button.appendChild(body);
    button.onclick = function () { openPost(post,button); };
    return button;
  }
  function actions(row) { return Array.prototype.slice.call(row.querySelectorAll('button')); }
  function focusAt(row, index) {
    var buttons = actions(row);
    if (!buttons.length) return false;
    buttons[Math.max(0, Math.min(index, buttons.length - 1))].focus();
    return true;
  }
  async function load(row, keep) {
    var history = row === recent, index = history ? 0 : 1, generation = ++requests[index];
    if (!keep) {
      row.textContent = '';
      row.appendChild(text('p',t('loading')));
      row.scrollLeft = 0;
    }
    var list, problem = false;
    try {
      list = await (history ? TVHistory.continueWatching() : HeroAPI.featured());
      if (!Array.isArray(list)) throw new TypeError();
    } catch (_) { list = []; problem = true; }
    if (generation !== requests[index] || home.hidden) return;
    // Keep the originating card mounted while its detail owns focus.
    if (keep && !home.offsetWidth) return;
    var selected = document.activeElement;
    var hadFocus = row.contains(selected);
    var oldId = selected && selected.dataset.post, oldIndex = actions(row).indexOf(selected);
    var offset = row.scrollLeft;
    row.textContent = '';
    if (problem) {
      row.appendChild(text('p',history ? t('historyError') : t('popularError')));
      var retry = text('button',t('retry'));
      retry.onclick = function () { load(row,true); };
      row.appendChild(retry);
    } else if (list.length) {
      list.forEach(function (item) { row.appendChild(card(item,history)); });
    } else {
      row.appendChild(text('p', history ? t('noHistory') : t('noPopular')));
    }
    row.scrollLeft = offset;
    if (hadFocus) {
      var cards = actions(row);
      var same = oldId && cards.find(function (b) { return b.dataset.post === oldId; });
      if (same) same.focus();
      else if (!focusAt(row,oldIndex) && !focusAt(history ? popular : recent,oldIndex)) nav.focus();
    }
    refreshImages();
  }
  function key(code) {
    var active = document.activeElement, row = active && active.closest('.homeRail');
    if (!row) {
      if (code === 40 && active && active.closest('nav')) {
        focusAt(recent,0) || focusAt(popular,0);
        return true;
      }
      return false;
    }
    var i = actions(row).indexOf(active);
    if (code === 37 || code === 39) { focusAt(row,i + (code === 37 ? -1 : 1)); return true; }
    if (code === 40) { if (row === recent) focusAt(popular,i); return true; }
    if (code === 38) { if (row === recent || !focusAt(recent,i)) nav.focus(); return true; }
    return false;
  }
  return {
    enter: function () { rows.forEach(function (row) { load(row,false); }); },
    refreshHistory: function () { return load(recent,true); },
    key:key
  };
};

