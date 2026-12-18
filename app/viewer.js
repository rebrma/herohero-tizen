(function () {
  'use strict';
  var t = TVI18n.t;
  function el(id) { return document.getElementById(id); }
  var search = el('searchBox'), login = el('loginBox'), results = el('results'), status = el('status');
  var view, sequence = 0, authenticated = false, accountPending = false, accountRevision = 0;
  var lastSearch = [], searchTerm = '', nextCursor, provider = function () { return window.HeroAPI; };
  var feedItems = [], feedCursor = null, originPage = 'search', originIndex = 0, originScroll = 0;
  var selectedCreator, subscription = el('subscription');
  var detailPanel = el('postDetail'), selectedPost, postCard, postScroll = 0, playSequence = 0;
  var description = el('detailDescription'), expand = el('detailExpand');
  var subscriptionButton;
  function refreshImages() { if (window.TVImages) TVImages.refresh(); }
  function bindImage(image,url) {
    if (window.TVImages) TVImages.bind(image,url);
    else if (url && /^https:\/\//i.test(url)) image.src = url;
    else image.removeAttribute('src');
  }
  var shelves = window.createTVHome(function (post,card) {
    selectedCreator = {name:post.creator || post.subtitle || '',slug:post.slug};
    showDetail(post,card);
  },bindImage,refreshImages);
  function homePage() {
    change('home',t('home'));
    el('homeNav').focus();
    shelves.enter();
  }
  function profileURL(person) {
    var slug = person && person.slug;
    if (typeof slug !== 'string' || !slug || slug.length > 200 || /[\/?#\\\s]/.test(slug) || slug === '.' || slug === '..') return '';
    return 'https://herohero.co/' + encodeURIComponent(slug);
  }
  function say(value) { status.textContent = value; }
  function change(page, title) {
    ++sequence;
    if (!detailPanel.hidden) hideDetail(false);
    view = page;
    el('homeScreen').hidden = page !== 'home';
    el('heading').hidden = page === 'home';
    document.body.classList.toggle('homeView',page === 'home');
    el('heading').textContent = title;
    results.textContent = '';
    nextCursor = null;
    el('openPost').hidden = true;
    say('');
    search.hidden = page !== 'search';
    login.hidden = page !== 'account' || authenticated;
    el('logout').hidden = page !== 'account' || !authenticated;
    el('back').hidden = page !== 'posts';
    el('subscribe').hidden = page !== 'posts' || !profileURL(selectedCreator);
    var active = {home:'homeNav', search:'discover', posts:originPage === 'feed' ? 'library' : 'discover', feed:'library', account:'account'}[page];
    ['homeNav','library','discover','account'].forEach(function (id) {
      if (id === active) el(id).setAttribute('aria-current','page');
      else el(id).removeAttribute('aria-current');
    });
    window.scrollTo(0,0);
    refreshImages();
  }
  function accountChanged(value) {
    authenticated = value;
    el('account').textContent = value ? t('account') : t('signIn');
  }
  function addCards(items, people) {
    var first;
    items.forEach(function (item) {
      var card = document.createElement('button');
      card.className = 'card';
      var title = item.name || item.title || (people ? t('profile') : t('post'));
      if (item.image && /^https:\/\//i.test(item.image)) {
        var image = document.createElement('img');
        image.alt = '';
        bindImage(image,item.image);
        card.appendChild(image);
      }
      var name = document.createElement('strong');
      name.textContent = title;
      card.appendChild(name);
      var detail = [item.locked ? t('subscribersOnly') : '', item.subtitle].filter(Boolean).join(' · ');
      if (detail) {
        var small = document.createElement('small');
        small.textContent = detail;
        card.appendChild(small);
      }
      card.onclick = people ? function () {
        originPage = view;
        originIndex = Array.prototype.indexOf.call(results.children, card);
        originScroll = window.scrollY;
        posts(item);
      } : function () { showDetail(item, card); };
      results.appendChild(card);
      if (!first) first = card;
    });
    refreshImages();
    return first;
  }
  function discover(focusResults) {
    change('search',t('findCreators'));
    el('query').value = searchTerm;
    var first = addCards(lastSearch, true);
    (focusResults && first ? first : el('query')).focus();
  }
  search.onsubmit = async function (event) {
    event.preventDefault();
    var term = el('query').value.trim();
    if (!term) { say(t('searchMissing')); el('query').focus(); return; }
    var id = ++sequence;
    searchTerm = term;
    lastSearch = [];
    results.textContent = '';
    say(t('searching'));
    try {
      var items = await provider().search(term);
      if (id !== sequence) return;
      lastSearch = items;
      var first = addCards(items, true);
      say(first ? '' : t('searchEmpty'));
      if (first) first.focus();
    } catch (_) { if (id === sequence) say(t('searchError')); }
  };
  async function posts(person, cursor, keepFocus) {
    if (!cursor) {
      selectedCreator = person;
      change('posts',person.name || person.title || t('posts'));
      el('back').focus();
    }
    var id = ++sequence;
    var more = el('more');
    if (more) more.remove();
    say(t('loadingPosts'));
    function nextButton(label, next) {
      var button = document.createElement('button');
      button.id = 'more';
      button.textContent = label;
      button.onclick = function () { posts(person,next); };
      results.appendChild(button);
      return button;
    }
    try {
      var items = await provider().posts(person,cursor);
      if (id !== sequence) return;
      var first = addCards(items, false);
      say(!first && !cursor ? t('noPosts') : '');
      nextCursor = items.cursor;
      if (nextCursor && nextCursor !== cursor) nextButton(t('morePosts'),nextCursor);
      if (first && !keepFocus && subscription.hidden && detailPanel.hidden) first.focus();
    } catch (_) {
      if (id !== sequence) return;
      say(t('postsError'));
      var retry = nextButton(t('retry'),cursor);
      if (!keepFocus && subscription.hidden && detailPanel.hidden) retry.focus();
    }
  }
  function setExpanded(expanded) {
    description.classList.toggle('expanded',expanded);
    description.tabIndex = expanded ? 0 : -1;
    description.scrollTop = 0;
    expand.setAttribute('aria-expanded',String(expanded));
    expand.textContent = expanded ? t('collapse') : t('expand');
  }
  var postHistory, detailMedia;
  function loadDetailMedia(post, history) {
    if (detailMedia && Date.now() - detailMedia.time < 30000) return detailMedia.promise;
    var request = {time:Date.now()};
    detailMedia = request;
    request.promise = provider().media(post).then(function (media) {
      if (postHistory === history && detailMedia === request) {
        if (media) history.applyRemote(media.progressSeconds);
        showPlaybackChoices();
      }
      return media;
    }).catch(function (error) {
      if (detailMedia === request) {
        detailMedia = null;
        showPlaybackChoices();
      }
      throw error;
    });
    return request.promise;
  }
  function showPlaybackChoices() {
    var resume = !selectedPost.locked && postHistory.seconds > 0;
    el('detailPlay').textContent = resume ? t('resumeAt', {time:TVHistory.time(postHistory.seconds)}) : t('play');
    var alternate = resume && postHistory.alternate;
    var other = el('detailOther');
    other.hidden = !alternate;
    if (alternate) {
      el('detailPlay').textContent += postHistory.webFirst ? ' · web' : ' · TV';
      other.textContent = t('resumeAt', {time:TVHistory.time(alternate)}) + (postHistory.webFirst ? ' · TV' : ' · web');
    }
    el('detailStart').hidden = !resume;
  }
  function showDetail(post, card) {
    selectedPost = post;
    var history = postHistory = TVHistory.forPost(post);
    showPlaybackChoices();
    detailMedia = null;
    if (!post.locked) {
      if (!history.seconds) el('detailPlay').textContent = t('loadingPosition');
      loadDetailMedia(post,history).catch(function () {});
    }
    postCard = card;
    postScroll = window.scrollY;
    ++playSequence;
    document.body.classList.add('reading');
    detailPanel.hidden = false;
    detailPanel.scrollTop = 0;
    el('detailBack').textContent = view === 'home' ? t('backHome') : t('backPosts');
    el('detailTitle').textContent = post.title || t('post');
    var date = post.date ? new Date(post.date) : null;
    el('detailMeta').textContent = [post.creator || (selectedCreator && selectedCreator.name), date && !isNaN(date.getTime()) ? date.toLocaleDateString(TVI18n.language) : ''].filter(Boolean).join(' · ');
    var photo = el('detailImage');
    photo.hidden = !/^https:\/\//i.test(post.image || '');
    bindImage(photo, photo.hidden ? '' : post.image);
    refreshImages();
    description.textContent = post.description || '';
    description.hidden = !description.textContent.trim();
    setExpanded(false);
    expand.hidden = description.hidden || description.scrollHeight <= description.clientHeight + 1;
    el('detailPlay').hidden = !!post.locked;
    el('detailSubscribe').hidden = !post.locked || !profileURL(selectedCreator);
    var link = el('detailWeb');
    link.removeAttribute('href');
    if (/^https:\/\/herohero\.co\//.test(post.webUrl || '')) link.href = post.webUrl;
    link.hidden = !post.locked || !link.hasAttribute('href');
    el('detailStatus').textContent = post.locked ? t('creatorSubscribers') : '';
    var focus = [el('detailPlay'),el('detailSubscribe'),link,el('detailBack')].find(function (node) {return !node.hidden;});
    focus.focus();
  }
  function hideDetail(restoreFocus) {
    ++playSequence;
    detailPanel.hidden = true;
    document.body.classList.remove('reading');
    if (restoreFocus && postCard && document.contains(postCard)) {
      postCard.focus();
      window.scrollTo(0,postScroll);
    }
    refreshImages();
    if (restoreFocus && view === 'home') shelves.refreshHistory();
    postHistory = detailMedia = null;
    selectedPost = null;
    postCard = null;
  }
  el('detailBack').onclick = function () { hideDetail(true); };
  expand.onclick = function () {
    var open = expand.getAttribute('aria-expanded') !== 'true';
    setExpanded(open);
    if (open) description.focus();
  };
  el('detailPlay').onclick = function () { play(selectedPost,el('detailPlay')); };
  el('detailOther').onclick = function () { play(selectedPost,el('detailOther')); };
  el('detailStart').onclick = function () { play(selectedPost,el('detailStart')); };
  async function play(post, card) {
    var id = ++playSequence;
    var history = postHistory;
    var chosen = card.id === 'detailStart' ? 0 : card.id === 'detailOther' ? history.alternate : history.seconds || null;
    var fallback = el('detailWeb');
    var note = el('detailStatus');
    var webUrl = /^https:\/\/herohero\.co\//.test(post.webUrl || '') ? post.webUrl : '';
    fallback.hidden = true;
    if (webUrl) fallback.href = webUrl;
    function offerWeb() {
      fallback.hidden = !webUrl;
      if (webUrl) fallback.focus();
      else note.scrollIntoView({block:'nearest'});
    }
    note.textContent = t('opening');
    try {
      var media = await loadDetailMedia(post,history);
      if (id !== playSequence || detailPanel.hidden) return;
      if (!media || !/^https:\/\//i.test(media.url)) {
        note.textContent = t('noMedia');
        offerWeb();
        return;
      }
      note.textContent = '';
      window.TVPlayer.open(media, post.title || post.name || t('playback'),card,webUrl,{
        startSeconds:chosen === null ? history.seconds : chosen,
        onPosition:history.save,
        onClose:function () {
          if (selectedPost !== post || detailPanel.hidden) return;
          refreshImages();
          showPlaybackChoices();
          if (card.hidden) el('detailPlay').focus();
        }
      });
      refreshImages();
    } catch (_) {
      if (id === playSequence) { note.textContent = t('openError'); offerWeb(); }
    }
  }
  function feedButton(cursor, label) {
    var button = document.createElement('button');
    button.id = 'more';
    button.textContent = label;
    button.onclick = function () { loadFeed(cursor); };
    results.appendChild(button);
    return button;
  }
  async function loadFeed(cursor, keepFocus) {
    var id = ++sequence;
    var more = el('more');
    if (more) more.remove();
    say(t('loadingSubscriptions'));
    try {
      var items = await provider().feed(cursor);
      if (id !== sequence) return;
      var known = new Set(feedItems.map(function (item) { return item.id; }));
      var additions = items.filter(function (item) {
        if (known.has(item.id)) return false;
        known.add(item.id); return true;
      });
      feedItems = feedItems.concat(additions);
      var first = addCards(additions,true);
      feedCursor = items.cursor || null;
      var next = feedCursor ? feedButton(feedCursor,t('moreCreators')) : null;
      say(feedItems.length || next ? '' : t('noSubscriptions'));
      if (!keepFocus) (first || next || el('discover')).focus();
    } catch (_) {
      if (id !== sequence) return;
      say(t('subscriptionsError'));
      var retry = feedButton(cursor,t('retry'));
      if (!keepFocus) retry.focus();
    }
  }
  function feed(keepFocus) {
    change('feed',t('subscriptions'));
    feedItems = [];
    feedCursor = null;
    if (!authenticated) { say(t('signInSubscriptions')); el('account').focus(); return; }
    return loadFeed(null,keepFocus === true);
  }
  function backToCreators() {
    if (originPage === 'feed') {
      change('feed',t('subscriptions'));
      addCards(feedItems,true);
      if (feedCursor) feedButton(feedCursor,t('moreCreators'));
    } else discover(true);
    var card = results.children[originIndex];
    if (card) { card.focus(); window.scrollTo(0,originScroll); }
  }
  function account() {
    change('account', authenticated ? t('account') : t('accountLogin'));
    (authenticated ? el('logout') : el('email')).focus();
  }
  login.onsubmit = async function (event) {
    event.preventDefault();
    if (accountPending) return;
    var email = el('email'), secret = el('password');
    if (!email.validity.valid || !secret.value) {
      var field = email.validity.valid ? secret : email;
      say(t(field === secret ? 'enterPassword' : email.validity.valueMissing ? 'enterEmail' : 'invalidEmail'));
      field.focus();
      return;
    }
    accountPending = true;
    ++accountRevision;
    var id = sequence;
    say(t('signingIn'));
    var password = el('password').value;
    el('password').value = '';
    try {
      var ok = await window.HeroAuth.login(el('email').value.trim(),password);
      if (ok === false) throw new Error();
      login.reset();
      accountChanged(true);
      homePage();
    } catch (_) {
      if (id === sequence) {
        say(t('signInError'));
        el('password').focus();
      }
    } finally { accountPending = false; }
  };
  el('logout').onclick = async function () {
    if (accountPending) return;
    accountPending = true;
    try {
      await window.HeroAuth.logout();
      ++accountRevision;
      login.reset();
      search.reset();
      // A fresh document releases the previous account's cards, player
      // callbacks and pending UI requests. Each account keeps its own history.
      window.location.reload();
    } catch (_) { say(t('signOutError')); }
    finally { accountPending = false; }
  };
  el('homeNav').onclick = homePage;
  el('library').onclick = feed;
  el('discover').onclick = function () { discover(false); };
  el('account').onclick = account;
  el('language').onclick = function () {
    TVI18n.toggle();
    accountChanged(authenticated);
    if (view === 'search') {
      var draft = el('query').value;
      discover(false);
      el('query').value = draft;
    } else if (view === 'feed') feed(true);
    else if (view === 'posts') posts(selectedCreator,null,true);
    else if (view === 'account') account();
    else homePage();
    el('language').focus();
  };
  el('back').onclick = backToCreators;
  function closeSubscription() {
    subscription.hidden = true;
    document.body.classList.remove('subscribing');
    refreshImages();
    if (subscriptionButton) subscriptionButton.focus();
  }
  el('detailSubscribe').onclick = el('subscribe').onclick = function (event) {
    subscriptionButton = event.currentTarget;
    var url = profileURL(selectedCreator);
    if (!url) return;
    el('subTitle').textContent = t('subscriptionFor', {name:selectedCreator.name});
    el('subStatus').textContent = '';
    el('openProfile').href = url;
    el('profileAddress').textContent = url;
    var canvas = el('qrCode');
    canvas.hidden = false;
    try {
      var qr = qrcode(0,'M');
      qr.addData(url);
      qr.make();
      var count = qr.getModuleCount(), size = Math.floor(480 / (count + 8));
      canvas.width = canvas.height = size * (count + 8);
      var context = canvas.getContext('2d');
      context.fillStyle = 'white';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.fillStyle = 'black';
      for (var y = 0; y < count; y++) {
        for (var x = 0; x < count; x++) {
          if (qr.isDark(y,x)) context.fillRect((x + 4) * size,(y + 4) * size,size,size);
        }
      }
    } catch (_) {
      canvas.hidden = true;
      el('subStatus').textContent = t('useAddress');
    }
    subscription.hidden = false;
    document.body.classList.add('subscribing');
    refreshImages();
    el('done').focus();
  };
  el('closeSubscription').onclick = closeSubscription;
  el('done').onclick = function () { closeSubscription(); feed(); };
  el('detailWeb').onclick = el('openProfile').onclick = el('website').onclick = el('openPost').onclick = el('playerWeb').onclick = function (event) {
    if (!window.tizen) return;
    event.preventDefault();
    var control = new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', event.currentTarget.href);
    function failed() {
      if (subscription.hidden && !detailPanel.hidden) el('detailStatus').textContent = t('browserError');
      else if (subscription.hidden) say(t('browserError'));
      else el('subStatus').textContent = t('useQr');
    }
    try {
      tizen.application.launchAppControl(control, 'org.tizen.browser', null, function (e) {
        if (e.name !== 'NotFoundError') return failed();
        try { tizen.application.launchAppControl(control,null,null,failed); } catch (_) { failed(); }
      });
    } catch (_) { failed(); }
  };
  function move(code) {
    var scope = !subscription.hidden ? subscription : window.TVPlayer.visible() ? el('controls') : !detailPanel.hidden ? detailPanel : document.body;
    var current = document.activeElement;
    var rect = current.getBoundingClientRect();
    var vertical = code === 38 || code === 40;
    var dir = code === 37 || code === 38 ? -1 : 1;
    var best, score = Infinity;
    Array.prototype.forEach.call(scope.querySelectorAll('button, input, a[href], [tabindex="0"]'), function (candidate) {
      if (candidate === current || !candidate.offsetWidth || candidate.disabled) return;
      var r = candidate.getBoundingClientRect();
      var dx = (r.left + r.right - rect.left - rect.right) / 2;
      var dy = (r.top + r.bottom - rect.top - rect.bottom) / 2;
      var major = dir * (vertical ? dy : dx);
      if (major < 1) return;
      var overlap = vertical ? Math.min(r.right,rect.right) - Math.max(r.left,rect.left) : Math.min(r.bottom,rect.bottom) - Math.max(r.top,rect.top);
      if (!vertical && overlap <= 0) return;
      var cost = major + Math.abs(vertical ? dx : dy) * 2 + (overlap > 0 ? 0 : 5000);
      if (cost < score) { best = candidate; score = cost; }
    });
    if (best) best.focus();
  }
  document.addEventListener('keydown', function (e) {
    var code = e.keyCode;
    if (!subscription.hidden) {
      if (code === 10009 || code === 27) { e.preventDefault(); closeSubscription(); return; }
      if (code === 9) {
        e.preventDefault();
        var actions = [el('done'), el('openProfile'), el('closeSubscription')];
        actions[(actions.indexOf(document.activeElement) + (e.shiftKey ? 2 : 1)) % actions.length].focus();
        return;
      }
    }
    if (window.TVPlayer.visible() && window.TVPlayer.key(code, e.repeat)) { e.preventDefault(); return; }
    if (subscription.hidden && !window.TVPlayer.visible() && !detailPanel.hidden) {
      if (code === 10009 || code === 27) {
        e.preventDefault();
        if (document.activeElement === description && description.classList.contains('expanded')) {
          setExpanded(false); expand.focus();
        } else hideDetail(true);
        return;
      }
      if (document.activeElement === description && (code === 38 || code === 40)) {
        var before = description.scrollTop;
        description.scrollTop += (code === 38 ? -1 : 1) * Math.max(100, Math.floor(description.clientHeight * 0.65));
        if (Math.abs(description.scrollTop - before) > 0) { e.preventDefault(); return; }
      }
    }
    if (view === 'home' && detailPanel.hidden && subscription.hidden && !window.TVPlayer.visible() && shelves.key(code)) { e.preventDefault(); return; }
    if (code === 65376) {
      if (document.activeElement.tagName === 'INPUT') {
        var form = document.activeElement.form;
        if (document.activeElement.id === 'email') el('password').focus();
        else if (form) form.querySelector('button').focus();
      }
      return;
    }
    if ([37,38,39,40].indexOf(code) !== -1) {
      if (document.activeElement.tagName === 'INPUT' && (code === 37 || code === 39) && document.activeElement.value) return;
      e.preventDefault(); move(code);
    }
    if (code === 10009 || code === 27) {
      e.preventDefault();
      if (view === 'posts') backToCreators();
      else if (view !== 'home') homePage();
      else if (window.tizen) tizen.application.getCurrentApplication().exit();
    }
  });
  if (window.tizen && tizen.tvinputdevice) {
    ['MediaPlayPause','MediaPlay','MediaPause','MediaRewind','MediaFastForward'].forEach(function (key) {
      try { tizen.tvinputdevice.registerKey(key); } catch (_) {}
    });
  }
  TVI18n.ready.then(function () {
    if (!view) homePage();
    var startup = sequence;
    if (window.HeroAuth) window.HeroAuth.restore().then(function (value) {
      if (accountRevision) return;
      accountChanged(!!value);
      if (value && view === 'home' && sequence === startup && detailPanel.hidden) homePage();
      else if (value && view === 'account' && !accountPending) account();
      else if (value && view === 'feed') feed();
    }).catch(function () {});
  });
}());
