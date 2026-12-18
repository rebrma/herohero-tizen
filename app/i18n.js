/* Interface strings only. Titles, descriptions and names come from the creator. */
window.TVI18n = (function () {
  'use strict';
  var messages = {
    menu: ['Nabídka', 'Menu'],
    home: ['Domů', 'Home'],
    subscriptions: ['Moje odběry', 'My subscriptions'],
    search: ['Hledat', 'Search'],
    signIn: ['Přihlásit se', 'Sign in'],
    signOut: ['Odhlásit se', 'Sign out'],
    openWeb: ['Otevřít web ↗', 'Open website ↗'],
    switchLanguage: ['English', 'Čeština'],
    switchLanguageLabel: ['Přepnout jazyk na angličtinu', 'Switch language to Czech'],
    continueWatching: ['Pokračovat ve sledování', 'Continue watching'],
    popular: ['Oblíbené epizody', 'Popular episodes'],
    backArrow: ['← Zpět', '← Back'],
    findCreators: ['Hledat tvůrce', 'Find creators'],
    subscription: ['Předplatné', 'Subscription'],
    queryLabel: ['Jméno nebo název pořadu', 'Creator or show name'],
    queryHint: ['Zadej hledaný název', 'Enter a name'],
    email: ['E-mail', 'Email'],
    password: ['Heslo', 'Password'],
    enterEmail: ['Zadej e-mail.', 'Enter your email.'],
    invalidEmail: ['Zadej platnou e-mailovou adresu.', 'Enter a valid email address.'],
    enterPassword: ['Zadej heslo.', 'Enter your password.'],
    openPost: ['Otevřít příspěvek na webu ↗', 'Open post on the web ↗'],
    backPosts: ['← Zpět na příspěvky', '← Back to posts'],
    backHome: ['← Zpět domů', '← Back to Home'],
    play: ['Přehrát', 'Play'],
    playFromStart: ['Přehrát od začátku', 'Play from the beginning'],
    description: ['Popis příspěvku', 'Post description'],
    expand: ['Celý popis', 'Show full description'],
    collapse: ['Sbalit popis', 'Show less'],
    qrLabel: ['QR kód profilu', 'Creator profile QR code'],
    subscribeHelp: ['Načti QR kód telefonem. Na profilu Herohero zvol Předplatit a použij stejný účet jako v televizi.', 'Scan the QR code with your phone. On the creator’s Herohero profile, choose Subscribe and use the same account as on your TV.'],
    refreshSubscriptions: ['Hotovo · obnovit odběry', 'Done · refresh subscriptions'],
    openProfile: ['Otevřít profil v TV ↗', 'Open profile on TV ↗'],
    back: ['Zpět', 'Back'],
    player: ['Přehrávač', 'Player'],
    timeline: ['Časová osa', 'Playback timeline'],
    rewind: ['Zpět o 10 sekund', 'Rewind 10 seconds'],
    forward: ['Vpřed o 10 sekund', 'Forward 10 seconds'],
    pause: ['Pozastavit', 'Pause'],
    quality: ['Kvalita', 'Quality'],
    webPlay: ['Přehrát na webu ↗', 'Play on the web ↗'],
    account: ['Můj účet', 'My account'],
    profile: ['Profil', 'Profile'],
    post: ['Příspěvek', 'Post'],
    lockedPost: ['Zamčený příspěvek', 'Locked post'],
    subscribersOnly: ['Pouze pro předplatitele', 'Subscribers only'],
    searchMissing: ['Zadej jméno tvůrce nebo pořadu.', 'Enter the name of a creator or show.'],
    searching: ['Hledám…', 'Searching…'],
    searchEmpty: ['Žádný tvůrce neodpovídá tomuto hledání.', 'No creators matched your search.'],
    searchError: ['Hledání se nezdařilo. Zkus to znovu.', 'Search failed. Try again.'],
    posts: ['Příspěvky', 'Posts'],
    loadingPosts: ['Načítám příspěvky…', 'Loading posts…'],
    noPosts: ['Na tomto profilu nejsou dostupné příspěvky.', 'This profile has no posts available.'],
    morePosts: ['Další příspěvky', 'More posts'],
    postsError: ['Příspěvky se nepodařilo načíst.', 'Couldn’t load the posts.'],
    retry: ['Zkusit znovu', 'Try again'],
    resumeAt: ['Pokračovat od {time}', 'Resume from {time}'],
    loadingPosition: ['Načítám pozici…', 'Loading playback position…'],
    creatorSubscribers: ['Pouze pro předplatitele tohoto tvůrce.', 'Only subscribers to this creator can access this post.'],
    opening: ['Otevírám pořad…', 'Opening episode…'],
    noMedia: ['U tohoto příspěvku není dostupné video ani zvuk.', 'No video or audio is available for this post.'],
    playback: ['Přehrávání', 'Playback'],
    openError: ['Pořad se nepodařilo otevřít. Zkus to znovu nebo otevři web Herohero.', 'Couldn’t open the episode. Try again or open it on the Herohero website.'],
    loadingSubscriptions: ['Načítám odběry…', 'Loading subscriptions…'],
    moreCreators: ['Další tvůrci', 'More creators'],
    noSubscriptions: ['Zatím nikoho neodebíráš ani nesleduješ.', 'You haven’t subscribed to or followed any creators yet.'],
    subscriptionsError: ['Odběry se nepodařilo načíst.', 'Couldn’t load your subscriptions.'],
    signInSubscriptions: ['Pro zobrazení odběrů se přihlas ke svému účtu Herohero.', 'Sign in to your Herohero account to see your subscriptions.'],
    accountLogin: ['Přihlášení', 'Sign in'],
    signingIn: ['Přihlašuji…', 'Signing in…'],
    signInError: ['Přihlášení se nezdařilo. Zkontroluj e-mail, heslo a připojení.', 'Sign-in failed. Check your email, password and connection.'],
    signOutError: ['Odhlášení se nezdařilo. Zkus to znovu.', 'Couldn’t sign out. Try again.'],
    subscriptionFor: ['Předplatné · {name}', 'Subscribe to {name}'],
    useAddress: ['Použij uvedenou adresu nebo otevři profil v TV.', 'Use the address shown or open the profile on your TV.'],
    browserError: ['Prohlížeč TV se nepodařilo otevřít.', 'Couldn’t open the TV browser.'],
    useQr: ['Prohlížeč se nepodařilo otevřít. Použij QR kód.', 'Couldn’t open the browser. Use the QR code instead.'],
    played: ['Přehráno', 'Watched'],
    loading: ['Načítám…', 'Loading…'],
    historyError: ['Historii přehrávání se nepodařilo načíst.', 'Couldn’t load your watch history.'],
    popularError: ['Oblíbené epizody se nepodařilo načíst.', 'Couldn’t load popular episodes.'],
    noHistory: ['Až začneš sledovat pořad, najdeš ho tady.', 'Episodes you start watching will appear here.'],
    moreEpisodes: ['Další epizody →', 'More episodes →'],
    previousEpisodes: ['← Předchozí', '← Previous'],
    moreEpisodesError: ['Další epizody se nepodařilo načíst.', 'Couldn’t load this page of episodes.'],
    noMoreEpisodes: ['Žádné další epizody.', 'No more episodes.'],
    noNewEpisodes: ['Na této stránce nejsou nové epizody.', 'No new episodes on this page.'],
    noPopular: ['Momentálně nejsou k dispozici žádné epizody.', 'No episodes are available right now.'],
    resolution: ['Rozlišení videa', 'Video resolution'],
    highest: ['Nejvyšší', 'Highest'],
    highestAvailable: ['Nejvyšší ({height}p)', 'Highest ({height}p)'],
    selectedQuality: ['Kvalita · {quality}', 'Quality · {quality}'],
    mediaError: ['Tento záznam se nepodařilo přehrát. Zkus ho otevřít na webu Herohero.', 'Couldn’t play this recording. Try opening it on the Herohero website.'],
    loadingMedia: ['Načítám přehrávání…', 'Loading playback…'],
    pressPlay: ['Spusť pořad tlačítkem Přehrát.', 'Press Play to start the episode.'],
    positionError: ['Uloženou pozici se nepodařilo načíst.', 'Couldn’t restore your saved position.'],
    seekError: ['Posun u tohoto pořadu není dostupný.', 'Seeking is unavailable for this episode.'],
    live: ['Živě', 'Live'],
    unknownDuration: ['Délka není k dispozici', 'Duration unavailable'],
    selectTime: ['◀ ▶ Vyber čas', '◀ ▶ Choose a time'],
    confirmSeek: ['Přejít na {time}   ·   OK potvrdit   ·   Zpět zrušit', 'Seek to {time}   ·   OK to confirm   ·   Back to cancel'],
    apiHttp: ['Herohero vrátilo chybu HTTP {status}.', 'Herohero returned HTTP error {status}.'],
    apiError: ['Herohero nemohlo dokončit požadavek.', 'Herohero couldn’t complete the request.'],
    signInRequired: ['Pro načtení odběrů se přihlas.', 'Sign in to load subscriptions.'],
    subscribed: ['Odběr', 'Subscribed'],
    following: ['Sleduješ', 'Following'],
    authRejected: ['Herohero nepotvrdilo přihlášení.', 'Herohero couldn’t confirm your sign-in.'],
    accountUnverified: ['Účet se nepodařilo ověřit.', 'Couldn’t verify the account.'],
    accountChanged: ['Účet se mezitím změnil.', 'The active account has changed.'],
    timeout: ['Vypršel čas pro spojení s Herohero.', 'The connection to Herohero timed out.'],
    canceled: ['Požadavek byl zrušen.', 'The request was canceled.'],
    invalidTarget: ['Neplatný cíl požadavku.', 'Invalid request destination.'],
    signInAgain: ['Přihlas se znovu.', 'Please sign in again.']
  };
  var key = 'hh.language.v1', saved;
  try { saved = localStorage.getItem(key); } catch (_) {}
  function fromDevice(locale) { return /^(cs|ces|cze|sk|slk|slo)(?:[-_]|$)/i.test(locale || '') ? 'cs' : 'en'; }
  var language = saved === 'cs' || saved === 'en' ? saved : fromDevice(navigator.language);
  function t(id, values) {
    var template = messages[id][language === 'cs' ? 0 : 1];
    return values ? template.replace(/\{(\w+)\}/g, function (_, name) { return String(values[name]); }) : template;
  }
  function apply() {
    document.documentElement.lang = language;
    document.querySelectorAll('[data-i18n]').forEach(function (node) { node.textContent = t(node.dataset.i18n); });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (node) { node.setAttribute('aria-label', t(node.dataset.i18nAria)); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (node) { node.placeholder = t(node.dataset.i18nPlaceholder); });
  }
  function toggle() {
    language = language === 'cs' ? 'en' : 'cs';
    saved = language;
    try { localStorage.setItem(key, language); } catch (_) {}
    apply();
  }
  function readDeviceLanguage() {
    if (saved === 'cs' || saved === 'en' || !window.tizen || !tizen.systeminfo) return Promise.resolve();
    return new Promise(function (resolve) {
      var done = false;
      function finish(info) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (!saved && info && info.language) {
          language = fromDevice(info.language);
          apply();
        }
        resolve();
      }
      var timer = setTimeout(finish, 600);
      try { tizen.systeminfo.getPropertyValue('LOCALE', finish, function () { finish(); }); }
      catch (_) { finish(); }
    });
  }
  apply();
  return {t:t, toggle:toggle, ready:readDeviceLanguage(), get language() { return language; }};
}());
