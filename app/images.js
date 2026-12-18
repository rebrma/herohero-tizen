/* Use Herohero's published thumbnail widths only on plain CDN URLs. */
(function () {
  'use strict';
  const maxSources = 18, maxTransfers = 4;
  const records = new WeakMap(), visible = new Set(), loaded = new Set(), pending = new Map();
  let frame = 0;
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      const img = entry.target, record = records.get(img);
      if (!record) return;
      record.ratio = entry.intersectionRatio;
      if (img.isConnected && record.ratio > 0) visible.add(img);
      else visible.delete(img);
    });
    refresh();
  }, {threshold:[0, 0.001, 0.25, 0.5, 0.75, 1]});

  function refresh() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function stopTransfer(img) {
    const job = pending.get(img);
    if (!job) return;
    clearTimeout(job.timer);
    img.removeEventListener('load', job.done);
    img.removeEventListener('error', job.done);
    pending.delete(img);
  }
  function unload(img) {
    stopTransfer(img);
    if (loaded.delete(img)) img.removeAttribute('src');
  }
  function sourceFor(img, raw) {
    let url;
    try { url = new URL(raw); } catch (_) { return raw; }
    const host = url.hostname;
    const widths = host === 'assets.herohero.co' ? [96,192,320,480,640,800,1200,1600,1900] :
      (host === 'vpplayer.tech' || host.endsWith('.vpplayer.tech') ? [300,400,560,720,960] : null);
    if (!widths || url.username || url.password || (url.search && !/^\?width=\d+$/.test(url.search))) return raw;
    const size = img.clientWidth;
    if (!size) return raw;
    const width = widths.find(n => n >= size) || widths[widths.length - 1];
    url.searchParams.set('width', String(width));
    return url.href;
  }
  function start(img) {
    const record = records.get(img);
    function done(event) {
      if (event && !img.complete) return;
      stopTransfer(img);
      if (!event || !img.naturalWidth) {
        record.failed = true;
        unload(img);
      }
      refresh();
    }
    const timer = setTimeout(done, 15000);
    pending.set(img, {done:done, timer:timer});
    img.addEventListener('load', done);
    img.addEventListener('error', done);
    loaded.add(img);
    img.src = sourceFor(img, record.url);
  }
  function update() {
    frame = 0;
    const overlay = ['player','subscription','postDetail'].map(id => document.getElementById(id))
      .find(node => node && !node.hidden);
    const candidates = [];
    if (!document.hidden) visible.forEach(function (img) {
      const record = records.get(img);
      if (!img.isConnected || record.failed || (overlay && !overlay.contains(img)) ||
          img.closest('[hidden],[aria-hidden="true"]')) return;
      candidates.push(img);
    });
    const focus = document.activeElement;
    // Keep a focused card when the visible grid exceeds the decoder budget.
    const focusedCard = focus && focus.closest('a,button,[tabindex]');
    function rank(img) {
      return (focusedCard && focusedCard.contains(img) ? 2 : 0) + records.get(img).ratio;
    }
    if (candidates.length > maxSources) candidates.sort((a,b) => rank(b) - rank(a));
    const wanted = new Set(candidates.slice(0, maxSources));
    loaded.forEach(img => { if (!wanted.has(img)) unload(img); });
    wanted.forEach(img => {
      if (!loaded.has(img) && pending.size < maxTransfers) start(img);
    });
  }
  function bind(img, url) {
    if (!img) return;
    const old = records.get(img);
    const valid = typeof url === 'string' && /^https:\/\//i.test(url);
    if (old && valid && url === old.url) return;
    unload(img);
    if (!valid) {
      observer.unobserve(img);
      records.delete(img);
      visible.delete(img);
      img.removeAttribute('src');
      return;
    }
    if (!old && img.hasAttribute('src')) img.removeAttribute('src');
    records.set(img, {url:url, ratio:old ? old.ratio : 0, failed:false});
    img.decoding = 'async';
    observer.observe(img);
    refresh();
  }
  function removed(img) {
    if (!records.has(img) || img.isConnected) return;
    unload(img);
    visible.delete(img);
    observer.unobserve(img);
  }
  function eachImage(node, callback) {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'IMG') callback(node);
    else node.querySelectorAll('img').forEach(callback);
  }
  const changes = new MutationObserver(function (mutations) {
    mutations.forEach(function (mutation) {
      if (mutation.type !== 'childList') return;
      mutation.removedNodes.forEach(node => eachImage(node, removed));
      mutation.addedNodes.forEach(node => eachImage(node, img => {
        if (records.has(img) && img.isConnected) observer.observe(img);
      }));
    });
    refresh();
  });
  changes.observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['hidden','aria-hidden']});
  document.addEventListener('focusin', refresh);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) loaded.forEach(unload);
    refresh();
  });
  window.TVImages = {bind:bind, refresh:refresh};
}());
