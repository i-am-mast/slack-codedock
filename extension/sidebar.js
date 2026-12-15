'use strict';
// A local navigation rail. No Slack messages, tokens, composer or internal handlers are read or modified.
(() => {
  if (window.top !== window || !Sidechat?.validScope(location.href)) return;
  const host = document.createElement('div');
  host.id = 'sidechat-local-slack-dock';
  const root = host.attachShadow({ mode:'closed' });
  const styles = new CSSStyleSheet();
  styles.replaceSync(railTheme);
  root.adoptedStyleSheets = [styles];
  const wide = matchMedia('(min-width: 1180px)');
  const app = el('aside');
  app.setAttribute('aria-label', 'サイドチャット');
  root.append(app);

  const paths = {
    palette:'M12 3a9 9 0 0 0 0 18h.5a2 2 0 0 0 1.7-3.1l-.5-.8a1.8 1.8 0 0 1 1.5-2.8H18a3 3 0 0 0 3-3C21 6.9 17 3 12 3Z M7.1 11h.2M10 7.5h.2M14.3 7.3h.2M17.5 10h.2',
    native:'M4 5h16v14H4z M10 5v14 M6.5 9h1 M6.5 12h1',
    swap:'M4 8h15l-4-4M20 16H5l4 4',
    reset:'M4 11a8 8 0 1 1 1 5 M4 4v7h7',
    mark:'M12 2 21 7v10l-9 5-9-5V7z M6.5 11.5c1.9-4.5 4-4.5 5.5 0s3.6 4.5 5.5 0 M6.5 15c1.9-4.5 4-4.5 5.5 0',
    dock:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2 M9 4v16 M5.5 8h1 M5.5 11h1',
    plus:'M12 5v14M5 12h14', search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
    arrow:'M6 9l6 6 6-6', hash:'M10 4 6 20M18 4l-4 16M4 9h16M3 15h16',
    thread:'M5 4h14q2 0 2 2v9q0 2-2 2h-8l-6 4v-4q-2 0-2-2V6q0-2 2-2 M8 9h8M8 12h5',
    more:'M5 12h.01M12 12h.01M19 12h.01', pin:'M15 3l6 6-2 1-4 4-.5 4.5L5.5 9.5 10 9l4-4zM10 14l-7 7',
    pen:'M4 16l12-12a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4', remove:'M5 5l14 14M19 5 5 19',
    device:'M4 3h16q1 0 1 1v12q0 1-1 1H4q-1 0-1-1V4q0-1 1-1M12 17v4M8 21h8',
    settings:'M3 7h5M12 7h9M3 17h10M17 17h4M12 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
  };
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function icon(name) {
    const ns='http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    if (name==='more') path.setAttribute('stroke-width','3.4');
    path.setAttribute('d',paths[name]);
    svg.append(path);
    return svg;
  }
  function button(label, glyph, run, cls='icon') {
    const b=el('button',cls); b.type='button';
    if (glyph) b.append(icon(glyph));
    if (cls.split(' ').includes('icon')) { b.title=label; b.setAttribute('aria-label',label); }
    else b.append(document.createTextNode(label));
    b.addEventListener('click',run);
    return b;
  }
  function expand(btn,on) { btn.setAttribute('aria-expanded',String(on)); }
  function field(type, title, placeholder) {
    const i=el('input'); i.type=type; i.placeholder=placeholder; i.autocomplete='off'; i.spellcheck=false;
    i.setAttribute('aria-label',title);
    return i;
  }
  function jump(key,cls,label) {
    const a=el('a',cls);
    a.href=Sidechat.href(key); a.referrerPolicy='no-referrer'; a.target='_self';
    a.title=label;
    a.addEventListener('click',event=>{
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      if (location.href === a.href) event.preventDefault();
      if (!wide.matches) { overlay=false; layout(); }
    });
    return a;
  }
  const stateKey=Sidechat.storageKey;
  const read=async()=>Sidechat.sanitize((await chrome.storage.local.get(stateKey))[stateKey]);
  let state=Sidechat.sanitize(), active=null, channel=null, prior=null;
  let overlay=false, hidden=false, menu=null, edit=null, noticeTimer=0;
  const foldedGroups=new Set();
  function report(text) {
    clearTimeout(noticeTimer);
    notice.textContent=text;
    if (text) noticeTimer=setTimeout(()=>notice.textContent='',3100);
  }
  async function apply(action, message) {
    try {
      const result=await chrome.runtime.sendMessage(action);
      if (!result?.ok) throw new Error();
      if (message) report(message);
      return true;
    } catch {
      report('保存できません。Slackを再読み込みしてください。'); return false;
    }
  }
  const mini=el('div','mini');
  const open=button('サイドチャットを開く','dock',()=>unfold(),'icon toggle');
  mini.append(open,button('スレッドを追加','plus',()=>unfold('add')),button('検索','search',()=>unfold('search')));
  const brand=el('header','brand'), word=el('div','grow');
  word.append(el('strong','','CODEDOCK'),el('small','','FOR SLACK WEB'));
  const close=button('サイドチャットを折りたたむ','dock',fold);
  brand.append(icon('mark'),word,close);

  const tools=el('div','tools');
  const add=button('スレッドを追加','plus',()=>editor(),'add');
  const search=field('search','スレッドを検索','名前・チャンネルで検索');
  const searchbar=el('label','search');
  searchbar.append(icon('search'),search); tools.append(add,searchbar);
  const scroll=el('div','scroll'), nav=el('nav');
  nav.setAttribute('aria-label','スレッドとチャンネル');
  const form=el('form'); form.autocomplete='off'; form.hidden=true;
  const link=field('url','スレッドのリンク','Slackのリンクを貼り付け');
  const title=field('text','表示名','任意の名前');
  link.maxLength=2048; title.maxLength=56; form.noValidate=true;
  const warning=el('p','error'); warning.setAttribute('role','alert'); warning.hidden=true;
  const lf=el('label','','スレッドのリンク'); lf.append(link);
  const tf=el('label','','表示名'); tf.append(title);
  const buttons=el('div','actions');
  const submit=el('button','submit','保存'); submit.type='submit';
  buttons.append(button('取消',null,()=>closeEditor(true),'plain'),submit);
  form.append(lf,tf,warning,buttons);
  scroll.append(form,nav);
  search.addEventListener('input',()=>{menu=null;render();scroll.scrollTop=0;});
  let titleEdited=false;
  title.addEventListener('input',()=>{titleEdited=true;});
  function editor(item) {
    titleEdited=false;
    menu=null; edit=item?.key || null; settingsOpen(false); render();
    form.hidden=false; warning.hidden=true;
    lf.hidden=!!edit; link.disabled=!!edit;
    link.value=active && !edit ? Sidechat.href(active) : '';
    title.value=(item || state.items.find(i=>i.key===active))?.title || '';
    scroll.scrollTop=0; expand(add,true);
    const focus=edit || active ? title : link; focus.focus(); focus.select();
  }
  function closeEditor(focus=false) {
    form.hidden=true; warning.hidden=true; link.value=''; title.value=''; edit=null; expand(add,false);
    if (focus) add.focus();
  }
  link.addEventListener('input',()=>{
    warning.hidden=true;
    const key=Sidechat.parse(link.value);
    if (!titleEdited) title.value=state.items.find(i=>i.key===key)?.title || '';
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const key=edit || Sidechat.parse(link.value);
    if (!key) {
      warning.textContent='Slackで「リンクをコピー」して貼り付けてください。';
      warning.hidden=false; link.focus(); return;
    }
    submit.disabled=true;
    const ok=await apply({kind:'save',key,title:title.value},edit?'名前を変更しました':'一覧に保存しました');
    submit.disabled=false;
    if (ok) {
      search.value=''; foldedGroups.clear();
      closeEditor(true);render();
    }
  });
  const notice=el('div','notice'); notice.setAttribute('role','status');
  const footer=el('footer'), prefs=button('この端末だけに保存','device',()=>settingsOpen(settings.hidden),'prefs');
  prefs.append(icon('settings')); prefs.title='履歴の設定';
  const settings=el('div','settings'); settings.hidden=true;
  const track=el('input'); track.type='checkbox';
  const record=el('label'); record.append(track,document.createTextNode('開いたスレッドを履歴に追加'));
  track.addEventListener('change',async()=>{
    if (!await apply({kind:'recent',value:track.checked})) track.checked=state.recent;
  });
  const clear=button('一覧を消去',null,()=>{
    confirm.hidden=false; clear.hidden=true; no.focus();
  },'danger');
  const confirm=el('div','actions'); confirm.hidden=true;
  const no=button('取消',null,()=>{confirm.hidden=true;clear.hidden=false;clear.focus();},'plain');
  const yes=button('固定も含めて消去',null,async()=>{
    if (await apply({kind:'clear'},'この端末の一覧を消去しました')) {
      search.value=''; closeEditor(); settingsOpen(false);prefs.focus();
    }
  },'danger');
  confirm.append(no,yes);
  settings.append(record,el('p','hint','固定以外は新しい順に40件。本文は保存しません。ここで消してもSlackの会話は残ります。'),clear,confirm);
  footer.append(settings,prefs);
  const expanded=[brand,tools,scroll,notice,footer];
  app.append(mini,...expanded);
  function settingsOpen(show) {
    if (show) closeEditor();
    settings.hidden=!show; confirm.hidden=true; clear.hidden=false;expand(prefs,show);
  }
  settingsOpen(false); expand(add,false);

  const updateWorkspace=sidechatLayout({host,root,mini,footer,button,el,apply});
  const appearance=sidechatAppearance({host,root,footer,el,button,icon,report});
  function layout() {
    if (hidden || !Sidechat.validScope(location.href)) {appearance(false);host.remove();updateWorkspace(state.layout);return;}
    const isMini=wide.matches?state.folded:!overlay;
    host.dataset.mode=wide.matches?(isMini?'mini':'wide'):(isMini?'tab':'overlay');
    mini.hidden=!isMini;
    for(const element of expanded)element.hidden=isMini;
    if (!host.isConnected) document.documentElement.append(host);
    updateWorkspace(state.layout);
    appearance(true);
  }
  async function unfold(kind) {
    if(wide.matches) {
      if(!await apply({kind:'folded',value:false}))return;
      state.folded=false;
    } else overlay=true;
    layout();
    if(kind==='add')editor();
    else if(kind==='search')search.focus();
    else close.focus();
  }
  async function fold() {
    if(wide.matches) {
      if(!await apply({kind:'folded',value:true}))return;
      state.folded=true;
    } else overlay=false;
    layout();open.focus();
  }
  const dates=new Intl.DateTimeFormat('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const normalized=text=>text.normalize('NFKC').toLowerCase().trim();
  function render() {
    track.checked=state.recent;
    const focus=root.activeElement?.dataset?.focusId;
    const filter=normalized(search.value);
    const sections=[];
    function section(id,name,rows) {
      const region=el('section','section');
      const heading=button('', 'arrow',()=>{
        foldedGroups.has(id)?foldedGroups.delete(id):foldedGroups.add(id);
        render();
      },'heading');
      heading.append(el('span','grow',name),el('span','count',String(rows.length)));
      heading.dataset.focusId=id;
      const panel=el('div');panel.id='list-'+id;
      panel.hidden=foldedGroups.has(id);expand(heading,!panel.hidden);
      heading.setAttribute('aria-controls',panel.id);
      panel.append(...rows);region.append(heading,panel);sections.push(region);
    }
    const chans=[];
    for(const [id,name] of (channel?[[channel,'現在の会話']]:[])) {
      if(filter && !normalized('#'+name).includes(filter))continue;
      const a=jump(id,'chan','#'+name);a.append(icon('hash'),document.createTextNode(name));
      if(channel===id) {
        a.classList.add('lit');
        a.append(el('i','dot'));
        if(!active)a.setAttribute('aria-current','page');
      }
      chans.push(a);
    }
    if(chans.length)section('channels','チャンネル',chans);
    const fixed=[],recent=[];
    for(const item of state.items) {
      const [chan,ts]=item.key.split(':');
      const name=item.title || dates.format(new Date(Number(ts)*1000))+' のスレッド';
      const sub=chan===channel?'現在の会話':chan;
      if(filter && !normalized(name+' '+sub).includes(filter))continue;
      const wrapper=el('div');
      const row=el('div','row');
      const a=jump(item.key,'item',name+'  '+sub);
      const words=el('span','grow');words.append(el('span','title',name),el('span','sub',sub));
      a.append(icon(item.pin?'pin':'thread'),words);
      if(active===item.key) {a.setAttribute('aria-current','page');row.classList.add('active');}
      const more=button(name+' の操作','more',()=>{menu=menu===item.key?null:item.key;render();});
      more.dataset.focusId=item.key; expand(more,menu===item.key);
      row.append(a,more);wrapper.append(row);
      if(menu===item.key) {
        const actions=el('div','menu');
        actions.append(
          button(item.pin?'固定を解除':'固定する','pin',()=>{
            menu=null; foldedGroups.delete(item.pin?'recent':'fixed');
            apply({kind:'pin',key:item.key}); render();
          },'plain'),
          button('名前を変更','pen',()=>editor(item),'plain'),
          button('一覧から外す','remove',()=>{
            menu=null;apply({kind:'remove',key:item.key},'一覧から外しました'); search.focus();render();
          },'danger')
        );
        wrapper.append(actions);
      }
      (item.pin?fixed:recent).push(wrapper);
    }
    if(fixed.length)section('fixed','固定',fixed);
    if(recent.length)section('recent','最近',recent);
    if(!recent.length&&!fixed.length) {
      const blank=el('div','empty');
      blank.append(el('b','',filter?'一致するスレッドはありません':'よく使う会話を、ここに。'),
        document.createTextNode(filter?'別の表示名やチャンネルを検索してください。':
          state.recent?'このワークスペースで開いたスレッドが並びます。リンクからの追加もできます。':'「スレッドを追加」にSlackのリンクを貼り付けてください。'));
      sections.push(blank);
    }
    nav.replaceChildren(...sections);
    if(focus)Array.from(nav.querySelectorAll('[data-focus-id]')).find(b=>b.dataset.focusId===focus)?.focus({preventScroll:true});
  }

  function navigate() {
    const inScope=Sidechat.validScope(location.href);
    active=inScope?Sidechat.parse(location.href):null;
    channel=inScope?Sidechat.route(location.href):null;
    if(!inScope){menu=null;search.value='';closeEditor();settingsOpen(false);overlay=false;}
    if(active!==prior) {
      if(active && state.recent && !hidden)apply({kind:'visit',key:active});
      menu=null;
      prior=active;
    }
    layout();
    if(inScope)render();
  }
  search.title='サイドチャット内では Ctrl+K で検索、矢印で移動';
  app.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.isComposing)return;
    if ((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==='k' && form.hidden) {
      event.preventDefault(); search.focus();search.select();return;
    }
    if((event.target===search || event.target.matches('a.item')) && ['ArrowUp','ArrowDown'].includes(event.key)) {
      const links=Array.from(nav.querySelectorAll('a.item')).filter(a=>a.getClientRects().length);
      if(!links.length)return;
      const i=links.indexOf(event.target), down=event.key==='ArrowDown';
      event.preventDefault();
      if(!down && i===0)search.focus();
      else links[i<0?(down?0:links.length-1):Math.min(i+(down?1:-1),links.length-1)].focus();
      return;
    }
    if(event.key!=='Escape')return;
    if(menu){menu=null;render();}
    else if(!form.hidden) closeEditor(true);
    else if(!settings.hidden){settingsOpen(false);prefs.focus();}
    else if(search.value){search.value='';render();}
    else fold();
  });
  app.addEventListener('keyup',event=>event.stopPropagation());
  app.addEventListener('click',event=>event.stopPropagation());
  window.addEventListener('pointerdown',e=>{
    if(e.composedPath().includes(host))return;
    if(overlay){overlay=false;layout();}
    if(menu){menu=null;render();}
  },{passive:true});
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==='local' && changes[stateKey]) {
      state=Sidechat.sanitize(changes[stateKey].newValue);
      render();layout();
    }
  });
  chrome.runtime.onMessage.addListener(action=>{
    if(action?.kind!=='toggle-sidechat' || !Sidechat.validScope(location.href))return;
    hidden=!hidden;
    if(hidden){menu=null;overlay=false;closeEditor();settingsOpen(false);}
    layout();
  });
  wide.addEventListener('change',()=>{overlay=false;layout();});
  window.addEventListener('popstate',navigate);
  window.addEventListener('pageshow',navigate);
  window.navigation?.addEventListener('currententrychange',navigate);
  read().then(saved=>{state=saved;navigate();}).catch(()=>{
    host.remove();
  });
})();
