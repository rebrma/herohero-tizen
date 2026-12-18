/* Each shelf can load and retry independently. Keep the current row on screen
   while refreshing its positions after the viewer has closed a detail. */
window.createTVHome = function (openPost, bindImage, refreshImages) {
  'use strict';
  var t = TVI18n.t;
  var home = document.getElementById('homeScreen');
  var nav = document.getElementById('homeNav');
  var popular = document.getElementById('featuredRow'), recent = document.getElementById('continueRow');
  var featuredStatus = document.getElementById('featuredStatus');
  var historyRequest = 0, browse;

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
  function focusEpisode(row, index) {
    var cards = row.querySelectorAll('.homeCard');
    if (!cards.length) return focusAt(row,0);
    cards[Math.max(0, Math.min(index,cards.length - 1))].focus();
    return true;
  }
  async function loadHistory(keep) {
    var generation = ++historyRequest;
    if (!keep) {
      recent.textContent = '';
      recent.appendChild(text('p',t('loading')));
      recent.scrollLeft = 0;
    }
    var list, problem = false;
    try {
      list = await TVHistory.continueWatching();
      if (!Array.isArray(list)) throw new TypeError();
    } catch (_) { list = []; problem = true; }
    if (generation !== historyRequest || home.hidden || (keep && !home.offsetWidth)) return;
    var active = document.activeElement, hadFocus = recent.contains(active);
    var oldId = active && active.dataset.post, oldIndex = actions(recent).indexOf(active);
    var offset = recent.scrollLeft;
    recent.textContent = '';
    if (problem) {
      recent.appendChild(text('p',t('historyError')));
      var retry = text('button',t('retry'));
      retry.onclick = function () { loadHistory(true); };
      recent.appendChild(retry);
    } else if (list.length) {
      list.forEach(function (item) { recent.appendChild(card(item,true)); });
    } else recent.appendChild(text('p',t('noHistory')));
    recent.scrollLeft = offset;
    if (hadFocus) {
      var same = oldId && actions(recent).find(function (b) { return b.dataset.post === oldId; });
      if (same) same.focus();
      else if (!focusAt(recent,oldIndex) && !focusEpisode(popular,oldIndex)) nav.focus();
    }
    refreshImages();
  }

  function pageButton(direction, label) {
    var button = text('button',label);
    button.id = direction < 0 ? 'featuredPrevious' : 'featuredMore';
    button.className = 'shelfPage';
    button.onclick = function () { button.focus(); turn(direction); };
    return button;
  }
  function displayPage(page, focus) {
    popular.textContent = '';
    if (browse.index > 0) popular.appendChild(pageButton(-1,t('previousEpisodes')));
    if (!page.items.length) popular.appendChild(text('p',t('noPopular')));
    page.items.forEach(function (item) { popular.appendChild(card(item,false)); });
    if (page.next) popular.appendChild(pageButton(1,t('moreEpisodes')));
    popular.scrollLeft = 0;
    if (focus) focusEpisode(popular,focus < 0 ? page.items.length - 1 : 0);
    refreshImages();
  }
  async function fetchPage(state, index, after) {
    var stored = state.pages[index];
    if (stored && stored.items) return stored;
    // A feed can change between requests. Skip repeated entries and stop a cursor loop.
    var cursor = after, visited = new Set();
    do {
      visited.add(cursor);
      var list = await HeroAPI.featured(cursor);
      if (state !== browse || home.hidden) return null;
      var local = new Set();
      var items = list.filter(function (post) {
        if (!post || !post.id || local.has(post.id)) return false;
        local.add(post.id);
        return !state.owner.has(post.id) || state.owner.get(post.id) === index;
      });
      var next = list.cursor || null;
      if (visited.has(next) || state.pages.some(function (page,i) { return i <= index && page.after === next; })) next = null;
      // Bound the number of HTTP requests per key press even if the feed only returns duplicates.
      if (items.length || !next || visited.size >= 3) return {after:after, next:next, items:items};
      cursor = next;
    } while (true);
  }
  async function turn(direction) {
    var state = browse;
    if (!state || state.busy) return;
    var current = state.pages[state.index];
    var target = state.index + direction;
    if (target < 0 || (direction > 0 && current && !current.next)) return;
    var after = state.pages[target] ? state.pages[target].after : current && current.next;
    var anchor = document.activeElement;
    state.busy = true;
    popular.setAttribute('aria-busy','true');
    featuredStatus.textContent = t('loading');
    try {
      var page = await fetchPage(state,target,after || null);
      if (!page || state !== browse || home.hidden) return;
      var focus = popular.contains(anchor) && anchor === document.activeElement && !!home.offsetWidth;
      // Leave the active page and its detail card intact when the user navigates away while loading.
      if (current && !focus && anchor !== document.activeElement) return;
      if (!page.items.length && current && direction > 0) {
        current.next = page.next;
        featuredStatus.textContent = t(page.next ? 'noNewEpisodes' : 'noMoreEpisodes');
        var more = document.getElementById('featuredMore');
        if (more && !page.next) {
          if (focus && anchor === more) focusEpisode(popular,current.items.length - 1);
          more.remove();
        } else if (more) more.textContent = t('moreEpisodes');
        return;
      }
      state.index = target;
      page.items.forEach(function (item) { state.owner.set(item.id,target); });
      state.pages[target] = page;
      // Keep neighbouring pages for immediate reverse navigation, and only cursors/IDs for older pages.
      state.pages.forEach(function (entry,i) { if (Math.abs(i - target) > 1) entry.items = null; });
      featuredStatus.textContent = '';
      displayPage(page,focus ? direction : 0);
    } catch (_) {
      if (state !== browse || home.hidden) return;
      featuredStatus.textContent = t(current ? 'moreEpisodesError' : 'popularError');
      var action = document.getElementById(direction < 0 ? 'featuredPrevious' : 'featuredMore');
      if (!action) {
        popular.textContent = '';
        action = pageButton(direction,t('retry'));
        popular.appendChild(action);
      } else action.textContent = t('retry');
    } finally {
      if (state === browse) {
        state.busy = false;
        popular.removeAttribute('aria-busy');
        if (featuredStatus.textContent === t('loading')) featuredStatus.textContent = '';
      }
    }
  }
  function key(code) {
    var active = document.activeElement, row = active && active.closest('.homeRail');
    if (!row) {
      if (code === 40 && active && active.closest('nav')) {
        focusEpisode(recent,0) || focusEpisode(popular,0);
        return true;
      }
      return false;
    }
    var i = actions(row).indexOf(active);
    var cards = row.querySelectorAll('.homeCard'), column = Array.prototype.indexOf.call(cards,active);
    if (code === 37 || code === 39) {
      if (row === popular && cards.length) {
        if (code === 39 && active === cards[cards.length - 1] && document.getElementById('featuredMore')) { turn(1); return true; }
        if (code === 37 && active === cards[0] && document.getElementById('featuredPrevious')) { turn(-1); return true; }
      }
      focusAt(row,i + (code === 37 ? -1 : 1));
      return true;
    }
    if (code === 40) { if (row === recent) focusEpisode(popular,column); return true; }
    if (code === 38) { if (row === recent || !focusEpisode(recent,column)) nav.focus(); return true; }
    return false;
  }
  return {
    enter: function () {
      browse = {index:-1, pages:[], owner:new Map(), busy:false};
      popular.textContent = '';
      popular.scrollLeft = 0;
      loadHistory(false);
      turn(1);
    },
    refreshHistory: function () { return loadHistory(true); },
    key:key
  };
};

