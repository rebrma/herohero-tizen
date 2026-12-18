/* The Firebase API key identifies Herohero's public web client. */
(function () {
  'use strict';
  const clientKey = 'AIzaSyAyRuph71fyUAixh43yQ92ThJ3Bpq1t81A';
  const service = 'https://svc-prod.herohero.co';
  const sessionKey = 'hh.session.v1';
  const deviceKey = 'hh.installation';
  let bearer = '', userId = '', expiresAt = 0, generation = 0, pendingRefresh;

  function deviceId() {
    let id = localStorage.getItem(deviceKey);
    if (!id) {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      id = Array.from(bytes, b => ('0' + b.toString(16)).slice(-2)).join('');
      localStorage.setItem(deviceKey, id);
    }
    return id;
  }
  async function json(url, options) {
    const response = await fetch(url, Object.assign({ credentials: 'omit' }, options));
    if (!response.ok) {
      const error = new Error('HTTP ' + response.status);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }
  const jsonHeaders = {'Content-Type': 'application/json'};
  async function verify(idToken, revision) {
    const result = await json(service + '/auth/v1/firebase/verify', {
      method:'POST', headers:{'Content-Type':'application/json','X-Device-Id':deviceId()},
      body:JSON.stringify({token:idToken})
    });
    if (!result.accessToken || !result.userId) throw new Error('Herohero nepotvrdilo přihlášení.');
    const viewer = await readQuery({query:'query ActiveSessionUser { viewer { id } }'}, result.accessToken);
    if (!viewer.data || !viewer.data.viewer || viewer.data.viewer.id !== result.userId)
      throw new Error('Účet se nepodařilo ověřit.');
    if (revision !== generation) throw new Error('Účet se mezitím změnil.');
    // Use exp only to schedule renewal. The service validates the actual session.
    let expiry = Date.now() + 300000;
    try {
      const encoded = result.accessToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
      const timestamp = Number(JSON.parse(atob(encoded)).exp);
      if (timestamp > 0) expiry = timestamp * 1000;
    } catch (_) {}
    expiresAt = expiry;
    bearer = result.accessToken;
    userId = result.userId;
  }
  async function login(email, password) {
    const revision = ++generation;
    const account = await json('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + clientKey, {
      method:'POST', headers:jsonHeaders,
      body:JSON.stringify({email, password, returnSecureToken:true, clientType:'CLIENT_TYPE_WEB'})
    });
    await verify(account.idToken, revision);
    localStorage.setItem(sessionKey, account.refreshToken);
    return true;
  }
  async function renew() {
    const revision = generation;
    const saved = localStorage.getItem(sessionKey);
    if (!saved) return false;
    const tokens = await json('https://securetoken.googleapis.com/v1/token?key=' + clientKey, {
      method:'POST', headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:'grant_type=refresh_token&refresh_token=' + encodeURIComponent(saved)
    });
    if (revision !== generation || saved !== localStorage.getItem(sessionKey)) return false;
    localStorage.setItem(sessionKey,tokens.refresh_token || saved);
    await verify(tokens.id_token, revision);
    return true;
  }
  function restore() {
    if (!pendingRefresh) pendingRefresh = renew().finally(() => { pendingRefresh = null; });
    return pendingRefresh;
  }
  function readQuery(operation, access) {
    const address = new URL(service + '/graphql/');
    address.searchParams.set('query', operation.query);
    if (operation.variables) address.searchParams.set('variables', JSON.stringify(operation.variables));
    if (operation.operationName) address.searchParams.set('operationName', operation.operationName);
    const root = 'wgt-private-tmp';
    const name = 'hh-' + Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-') + '.json';
    const headers = {Cookie:'accessToken2=' + access, 'X-Device-Id':deviceId(), 'Content-Type':'application/json', 'Cache-Control':'no-store'};
    return new Promise((resolve,reject) => {
      const transfer = new tizen.DownloadRequest(address.href,root,name,'ALL',headers);
      let job;
      const timer = setTimeout(() => {
        try { tizen.download.cancel(job); } catch (_) {}
        reject(new Error('Vypršel čas pro spojení s Herohero.'));
      }, 18000);
      function failed(err) { clearTimeout(timer); reject(err); }
      try {
        job = tizen.download.start(transfer,{
          onfailed: (id,error) => failed(error),
          oncanceled: () => failed(new Error('Požadavek byl zrušen.')),
          oncompleted: () => {
            clearTimeout(timer);
            const path = root + '/' + name;
            tizen.filesystem.resolve(root, dir => {
              function remove() { try { dir.deleteFile(path,()=>{},()=>{}); } catch (_) {} }
              try {
                dir.resolve(name).readAsText(text => {
                  remove();
                  try {resolve(JSON.parse(text));} catch (e) {reject(e);}
                }, e => {remove(); reject(e);}, 'UTF-8');
              } catch(e) { remove(); reject(e); }
            }, reject, 'rw');
          }
        });
      } catch(e) {failed(e);}
    });
  }
  async function request(url, options) {
    if (url !== service + '/graphql/') throw new Error('Neplatný cíl požadavku.');
    if (!bearer) return fetch(url,Object.assign({},options,{credentials:'omit',redirect:'error'}));
    if (Date.now() >= expiresAt - 30000 && !(await restore())) throw new Error('Přihlas se znovu.');
    const operation = JSON.parse(options.body);
    let payload = await readQuery(operation,bearer);
    const unauthorized = (payload.errors || []).some(e => e.extensions && e.extensions.code === 'UNAUTHORIZED');
    if (unauthorized && await restore()) payload = await readQuery(operation,bearer);
    return new Response(JSON.stringify(payload),{headers:{'Content-Type':'application/json'}});
  }
  async function logout() {
    generation++;
    bearer = '';
    userId = '';
    expiresAt = 0;
    localStorage.removeItem(sessionKey);
  }
  window.HeroAuth = {login,logout,restore,request,get userId(){return userId;}};
}());
