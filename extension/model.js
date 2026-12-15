'use strict';
/* Local-only Slack URL parsing and workspace-scoped bookmarks. */
function workspace(input) {
  if(typeof input!=='string'||input.length>2048)return null;
  try {
    const u=new URL(input);
    if(u.origin!=='https://app.slack.com'||u.username||u.password||u.port)return null;
    return /^\/client\/(T[A-Z0-9]{8,20})(?:\/|$)/.exec(u.pathname)?.[1] ?? null;
  } catch {return null;}
}
function createSidechat(team) {
  if(!/^T[A-Z0-9]{8,20}$/.test(team||''))throw new Error('Invalid workspace');
  const scope='/client/'+team;
  const base='https://app.slack.com'+scope;
  const known=id=>typeof id==='string'&&/^[CDG][A-Z0-9]{8,20}$/.test(id);
  const timestamp = ts => typeof ts === 'string' && /^[1-9]\d{9}\.\d{6}$/.test(ts);
  const keyOf = (channel, ts) => known(channel) && timestamp(ts) ? channel + ':' + ts : null;
  function web(input) {
    if (typeof input !== 'string' || input.length > 2048) return null;
    try {
      const url = new URL(input);
      return url.protocol === 'https:' && !url.username && !url.password && !url.port ? url : null;
    } catch { return null; }
  }
  const inScope = u => !!u && workspace(u.href) === team;
  const validScope = input => inScope(web(input));
  function href(key) {
    if (known(key)) return base + '/' + key;
    if (typeof key !== 'string') return null;
    const [id, ts] = key.split(':');
    return keyOf(id, ts) === key ? base + '/' + id + '/thread/' + id + '-' + ts : null;
  }
  function parse(input) {
    const url = web(input);
    if (!url) return null;
    const q = url.searchParams;
    if (q.getAll('thread_ts').length > 1 || q.getAll('cid').length > 1) return null;
    const parent = q.get('thread_ts');
    if (parent !== null && !timestamp(parent)) return null;
    let channel, id, message;
    if (inScope(url)) {
      const path = url.pathname.slice(scope.length);
      // Slack Web: channel view, Threads inbox, direct message link in the web app.
      const thread = /^\/([^/]+)\/thread\/([A-Z0-9]+)-(\d{10}\.\d{6})(?:-\d{10}\.\d{6})?\/?$/.exec(path);
      if (thread) {
        channel = thread[2];
        if (thread[1] !== channel && !['threads','activity','later','search','unreads'].includes(thread[1])) return null;
        id = thread[3];
        if (parent && parent !== id) return null;
      } else {
        const view = /^\/([A-Z0-9]+)(?:\/p(\d{16}))?\/?$/.exec(path);
        if (!view) return null;
        [, channel, message] = view;
      }
    } else if (/^[a-z0-9][a-z0-9-]*\.slack\.com$/.test(url.hostname)) {
      // Official "Copy link" format, including a selected reply's parent timestamp.
      const link = /^\/archives\/([A-Z0-9]+)\/p(\d{16})\/?$/.exec(url.pathname);
      if (!link) return null;
      [, channel, message] = link;
    } else return null;
    if (q.has('cid') && q.get('cid') !== channel) return null;
    return keyOf(channel, parent ?? id ?? (message && message.slice(0,10) + '.' + message.slice(10)));
  }
  function route(input) {
    const url = web(input);
    if (!inScope(url)) return null;
    const channel = parse(input)?.split(':')[0] || url.pathname.split('/')[3];
    return known(channel) ? channel : null;
  }
  const label = value => typeof value === 'string'
    ? Array.from(value.replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069\s]+/gu,' ').trim()).slice(0,56).join('') : '';
  const validKey = key => !known(key) && !!href(key);
  function layout(value) {
    // Focused on a fresh install. Preserve the channel-list setting of older v2 layouts.
    const v2=typeof value?.hideNav==='boolean' && value.hideHome===undefined;
    const int=(v,low,high)=>Math.min(high,Math.max(low,Math.round(v)));
    return {
      width:Number.isFinite(value?.width)?int(value.width,226,400):274,
      ratio:Number.isFinite(value?.ratio) && value.ratio!==0?int(value.ratio,30,70):0,
      side:value?.side==='left'?'left':'right',
      hideNav:value?.hideNav===true,
      hideHome:v2 || value?.hideHome===true
    };
  }
  const nativeLayout=()=>layout({hideNav:false,hideHome:false});
  function sanitize(source) {
    const items = [], seen = new Set();
    let recentCount = 0;
    for (const item of Array.isArray(source?.items) ? source.items : []) {
      if (!validKey(item?.key) || seen.has(item.key)) continue;
      const pin = item.pin === true;
      if (!pin && ++recentCount > 40) continue;
      seen.add(item.key);
      items.push({ key:item.key, title:label(item.title), pin });
    }
    return {items, recent:source?.recent === true, folded:source?.folded === true, layout:layout(source?.layout)};
  }
  function update(source, action) {
    const state = sanitize(source);
    if (!action) return state;
    const { kind, key } = action;
    if (kind === 'layout') state.layout=layout({...state.layout,...action.values});
    else if (kind === 'layout-reset') state.layout=nativeLayout();
    else if (kind === 'clear') state.items = [];
    else if (kind === 'recent' || kind === 'folded') state[kind] = action.value === true;
    else if (validKey(key)) {
      const item = state.items.find(i => i.key === key);
      if (kind === 'pin' && item) item.pin = !item.pin;
      if (kind === 'remove') state.items = state.items.filter(i => i.key !== key);
      if (kind === 'save' || (kind === 'visit' && state.recent)) {
        const title = kind === 'save' ? label(action.title) : (item?.title || '');
        state.items = state.items.filter(i => i.key !== key);
        state.items.unshift({key, title, pin:item?.pin || false});
      }
    }
    return sanitize(state);
  }
  return Object.freeze({validScope, route, parse, href, storageKey:"rail:"+team, sanitize, update, layout, nativeLayout});
}
if (typeof module !== 'undefined' && module.exports) module.exports = {workspace,createSidechat};

const activeWorkspace = typeof location!=="undefined" ? workspace(location.href) : null;
const Sidechat = activeWorkspace ? createSidechat(activeWorkspace) : null;
