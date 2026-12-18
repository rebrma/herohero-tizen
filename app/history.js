/* Each account has its own TV history. Remember the last observed web value so a
   later change on the web can supersede an independent TV checkpoint. */
window.TVHistory = (function () {
  'use strict';
  var rowLimit = 12;
  function accountKey(account) { return 'hh.resume.v1.' + (account || 'guest'); }
  function records(key) {
    try {
      var rows = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(rows) ? rows.filter(function (r) { return r && typeof r.id === 'string'; }) : [];
    } catch (_) { return []; }
  }
  function forPost(post) {
    var key = accountKey(window.HeroAuth.userId);
    function entry() {
      return records(key).find(function (r) { return r.id === post.id; });
    }
    var record = entry() || {id:post.id};
    function put() {
      var rows = records(key).filter(function (r) { return r.id !== post.id; });
      rows.unshift(record);
      try { localStorage.setItem(key,JSON.stringify(rows.slice(0,500))); } catch (_) {}
    }
    function applyRemote(seconds) {
      var cloud = Math.max(0,Math.floor(Number(seconds) || 0));
      if (cloud === record.web) return;
      record.preferWeb = record.web !== undefined || record.seconds === undefined;
      record.web = cloud;
      if (record.seconds !== undefined || cloud) put();
    }
    function save(seconds, duration, reason) {
      if (!Number.isFinite(seconds) || !Number.isFinite(duration) || duration <= 0 || seconds < 0) return;
      var next = reason === 'ended' || duration - seconds < 1 ? 0 : Math.floor(seconds);
      if (next === record.seconds && !record.preferWeb) return;
      record.preferWeb = false;
      record.seconds = next;
      record.duration = Math.floor(duration);
      record.playedAt = Date.now();
      put();
    }
    return {
      get webFirst() { return record.preferWeb || record.seconds === undefined; },
      get seconds() { return (this.webFirst ? record.web : record.seconds) || 0; },
      get alternate() {
        var other = this.webFirst ? record.seconds : record.web;
        return other > 0 && this.seconds > 0 && Math.abs(other - this.seconds) >= 5 ? other : 0;
      },
      applyRemote:applyRemote,
      save: save
    };
  }
  // Keep only small numeric checkpoints in storage. Ask Herohero for current
  // titles, thumbnails and access rights, including for entries from older TVs.
  async function continueWatching() {
    var account = window.HeroAuth.userId;
    var cloud = [], cloudError;
    if (account) {
      try { cloud = await window.HeroAPI.inProgress(); }
      catch (error) { cloudError = error; }
    }
    var local = records(accountKey(account));
    var known = new Map(local.map(function (r) { return [r.id, r]; }));
    var posts = new Map(cloud.map(function (p) { return [p.id, p]; }));
    var played = local.filter(function (r) { return r.seconds > 0; })
      .sort(function (a,b) { return (b.playedAt || 0) - (a.playedAt || 0); })
      .slice(0,rowLimit);
    var missing = played.filter(function (r) { return !posts.has(r.id); });
    var next = 0, lookupError;
    async function fill() {
      while (next < missing.length && window.HeroAuth.userId === account) {
        var record = missing[next++];
        try {
          var post = await window.HeroAPI.postById(record.id);
          if (post) posts.set(record.id,post);
        } catch (error) { lookupError = error; }
      }
    }
    if (missing.length) await Promise.all([fill(),fill()]);
    if (window.HeroAuth.userId !== account) return [];
    var ids = new Set(played.map(function (r) { return r.id; }).concat(cloud.map(function (p) { return p.id; })));
    var row = [];
    ids.forEach(function (id) {
      var post = posts.get(id);
      if (!post || post.locked || row.length >= rowLimit) return;
      var record = known.get(id);
      var remote = Math.max(0, Math.floor(post.progressSeconds || 0));
      var seconds = remote;
      if (record && record.seconds !== undefined && !record.preferWeb &&
          (record.web === undefined || remote === record.web)) seconds = record.seconds;
      var duration = post.durationSeconds || (record && record.duration);
      if (seconds > 0 && (!duration || seconds < duration)) {
        row.push(Object.assign({},post,{progressSeconds:seconds,durationSeconds:duration}));
      }
    });
    if (!row.length && (cloudError || lookupError)) throw cloudError || lookupError;
    return row;
  }
  function time(seconds) {
    var n = Math.floor(seconds);
    var m = Math.floor(n / 60) % 60;
    return (n>=3600 ? Math.floor(n/3600) + ':' + String(m).padStart(2,'0') : String(m)) + ':' + String(n%60).padStart(2,'0');
  }
  return {forPost:forPost, time:time, continueWatching:continueWatching};
}());
