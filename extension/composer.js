'use strict';
// A visible, per-request subagent preference. No editor contents, Slack API or send hooks.
(() => {
  if (window.top !== window || !Sidechat.validScope(location.href)) return;
  const prefKey = 'subagentPreference';
  const automatic = '自動';
  const models = [automatic, 'GPT-6.3 Astra', 'GPT-6.2 Sol'];
  const levels = [automatic, 'Low', 'Medium', 'High', 'XHigh', 'Max', 'Ultra', 'Persistent'];
  const efforts = model => model === 'GPT-6.2 Sol' ? levels.slice(0,-1) : levels;
  function validate(value) {
    const model = models.includes(value?.model) ? value.model : automatic;
    return { model, effort: efforts(model).includes(value?.effort) ? value.effort : automatic };
  }
  const host = document.createElement('sidechat-subagent-picker');
  host.dataset.sidechatComposer = '';
  const root = host.attachShadow({mode:'closed'});
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(subagentTheme);
  root.adoptedStyleSheets = [sheet];
  let prefs = validate(), opened = null, anchor = null, notice = 0, epoch = 0;
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    if (tag==='button') node.type='button';
    return node;
  }
  function icon(name) {
    const paths = {
      model:'M12 2 21 7v10l-9 5-9-5V7z M3.5 7.5 12 12l8.5-4.5 M12 12v10',
      effort:'M4 18v-3M9 18v-7M14 18V7M19 18V3',
      arrow:'M6 9l6 6 6-6',
      copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2Z M16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1',
      check:'M5 12l4.5 4.5L19 7'
    };
    const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
    const path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true'); svg.setAttribute('class',name);
    path.setAttribute('d',paths[name]); svg.append(path);
    return svg;
  }
  const bar=el('div','bar'), label=el('span','label'), panel=el('div');
  const title='サブエージェントの指定';
  const help='Slackの応答モデルは変わりません。指定をコピーし、依頼文の先頭に貼り付けてください。';
  bar.setAttribute('role','group');bar.setAttribute('aria-label',title);
  label.append(el('span','long',title),el('span','short','担当'));
  label.title=title+'。'+help;
  panel.popover='manual';panel.id='subagent-choices';
  function trigger(kind, name) {
    const b=el('button','trigger'), long=el('span','long'), short=el('span','short');
    b.append(icon(kind),long,short,icon('arrow'));
    b.setAttribute('aria-controls',panel.id);b.setAttribute('aria-haspopup','menu');
    b.setAttribute('aria-expanded','false');
    b.addEventListener('click',()=>opened===kind ? dismiss(true) : choose(kind));
    b.addEventListener('keydown',e=>{
      if(!e.isComposing && (e.key==='ArrowDown'||e.key==='ArrowUp')){
        e.preventDefault();choose(kind,e.key==='ArrowUp'?-1:1);
      }
    });
    return {b,long,short,name};
  }
  const fields={model:trigger('model','担当モデル'),effort:trigger('effort','エフォート')};
  const copy=el('button','copy');
  copy.append(icon('copy'),el('span','','指定をコピー'));
  copy.setAttribute('aria-label','指定をコピー');
  bar.append(label,fields.model.b,fields.effort.b,el('i','divider'),copy);
  root.append(bar,panel);
  const line=()=>'作業サブエージェント指定：'+prefs.model+' / '+prefs.effort;
  function paint(){
    for (const [kind,{b,name,long,short}] of Object.entries(fields)) {
      const value=prefs[kind], auto=value===automatic;
      b.setAttribute('aria-label',name+'：'+value);
      b.classList.toggle('auto',auto);
      long.textContent=auto?(kind==='model'?'モデル 自動':'自動'):value;
      short.textContent=value.split(' ').pop();
      b.title=name+'：'+value+'。'+help;
    }
    copy.disabled=prefs.model===automatic&&prefs.effort===automatic;
    copy.title=copy.disabled?'担当モデルかエフォートを選択してください。':line()+'\nコピー後に依頼文の先頭へ貼り付けてください。';
  }
  function dismiss(restore=false){
    clearTimeout(notice);
    if(!opened)return;
    if(opened!=='note') anchor.setAttribute('aria-expanded','false');
    if(panel.matches(':popover-open')) panel.hidePopover();
    if(restore && anchor.isConnected)anchor.focus({preventScroll:true});
    opened=anchor=null;
    panel.replaceChildren();
  }
  function position(){
    if(!opened)return;
    const r=anchor.getBoundingClientRect(), w=panel.offsetWidth, h=panel.offsetHeight;
    panel.style.left=Math.max(8, Math.min(innerWidth-w-8,r.right-w))+'px';
    panel.style.top=Math.max(8,Math.min(innerHeight-h-8,r.top-h-6 >= 8 ? r.top-h-6 : r.bottom+6))+'px';
  }
  function show(kind,trigger,role,caption) {
    opened=kind;anchor=trigger;
    panel.className=kind==='note'?'message':'';
    panel.setAttribute('role',role);panel.setAttribute('aria-label',caption);
    if(kind!=='note') trigger.setAttribute('aria-expanded','true');
    panel.showPopover();position();
  }
  function message(text, manual) {
    dismiss();
    panel.append(el('div','note',text));
    if(manual){
      const input=el('textarea','manual');input.rows=2;
      input.readOnly=true; input.value=manual; input.setAttribute('aria-label','コピーする指定文');
      panel.append(input);show('note',copy,'dialog',text);input.select();
    } else {
      show('note',copy,'status',text);
      notice=setTimeout(()=>dismiss(),2800);
    }
  }
  function choose(kind,direction=0) {
    dismiss();
    const {b,name}=fields[kind];
    const values=kind==='model'?models:efforts(prefs.model);
    panel.append(el('div','heading',kind==='model'?title:'エフォート'));
    const rows=values.map(value=>{
      const row=el('button','choice',value), current=prefs[kind]===value;
      row.setAttribute('role','menuitemradio');row.setAttribute('aria-checked',String(current));
      row.tabIndex=-1;
      if(current) row.append(icon('check'));
      row.addEventListener('click',async e=>{
        if(!e.isTrusted || !isCurrent())return;
        const old=prefs;
        prefs=validate({...prefs,[kind]:value});++epoch;dismiss(true);paint();
        if(kind==='model'&&prefs.effort!==old.effort)message('このモデルでは Persistent を選べないため、エフォートを自動に戻しました。');
        try{await chrome.storage.local.set({[prefKey]:prefs});}
        catch{if(host.isConnected)message('保存できませんでした。このタブでのみ有効です。');}
      });
      panel.append(row);return row;
    });
    panel.append(el('p','hint',help));
    show(kind,b,'menu',name);
    rows[direction===1?0:direction===-1?rows.length-1:values.indexOf(prefs[kind])].focus();
  }
  copy.addEventListener('click',async e=>{
    if(!e.isTrusted || copy.disabled || !isCurrent())return;
    const text=line(),route=location.href;
    try {
      await navigator.clipboard.writeText(text);
      if(route===location.href&&root.activeElement===copy)message('コピーしました。依頼文の先頭に貼り付けてください。');
    } catch {
      if(route===location.href&&root.activeElement===copy)message('自動コピーできませんでした。下の一行を Ctrl+C でコピーし、依頼文の先頭に貼り付けてください。',text);
    }
  });
  root.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(!opened || e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();dismiss(true);return;}
    if(e.key==='Tab'){dismiss(true);return;}
    if(opened==='note')return;
    const rows=Array.from(panel.querySelectorAll('.choice')),i=rows.indexOf(e.target);
    const next={ArrowDown:(i+1)%rows.length,ArrowUp:(i+rows.length-1)%rows.length,Home:0,End:rows.length-1};
    if(Object.hasOwn(next,e.key)){e.preventDefault();rows[next[e.key]].focus();}
  });
  for(const type of ['click','keyup'])root.addEventListener(type,e=>e.stopPropagation());
  for(const type of ['focusin','pointerdown'])window.addEventListener(type,e=>{
    if(opened&&!e.composedPath().includes(host))dismiss();
  },{passive:true,capture:true});
  window.addEventListener('blur',()=>dismiss());
  window.addEventListener('resize',position);
  const resize=new ResizeObserver(position);
  resize.observe(host);

  // Do not attach to arbitrary editors, inline edits, uploads, dialogs or other workspaces.
  const shells='.c-wysiwyg_container.p-message_input__input_container_unstyled, .p-message_input, [data-qa="message_input_container"]';
  const edit='.ql-editor[contenteditable="true"], [data-qa="message_input"][contenteditable="true"], textarea:not([readonly]):not([disabled])';
  const excluded='[hidden],[inert],[aria-hidden="true"],[aria-disabled="true"],[role="dialog"],[role="alertdialog"],dialog,.p-message_input--disabled,.c-message,.c-virtual_list__item';
  let current='';
  function mount(){
    if(!Sidechat?.validScope(location.href)||!document.querySelector('html > #sidechat-local-slack-dock'))return;
    const channel=Sidechat.route(location.href);
    if(!channel)return;
    const u=new URL(location.href), cid=u.searchParams.getAll('cid');
    if(cid.length>1 || (cid.length && cid[0]!==channel))return;
    const thread=u.pathname.includes('/thread/')||u.searchParams.has('thread_ts');
    if(thread ? !Sidechat.parse(location.href) : !/^\/client\/[^/]+\/[A-Z0-9]+(?:\/p\d{16})?\/?$/.test(u.pathname))return;
    const pane=thread?'.p-workspace__secondary_view':'.p-workspace__primary_view';
    const inputs=document.querySelectorAll(pane+' :is('+shells+') :is('+edit+')');
    let found;
    for(const editor of inputs) {
      if(editor.closest(excluded)) continue;
      const shell=editor.closest(shells);
      if(!shell||shell.isContentEditable||shell.closest('[role="textbox"]'))continue;
      const id=editor.closest('[data-channel-id]')?.getAttribute('data-channel-id');
      if(id&&id!==channel)continue;
      const footer=shell.querySelector(':scope > .c-wysiwyg_container__footer');
      const style=getComputedStyle(shell);
      if(style.display==='none'||style.visibility==='hidden'||!editor.getClientRects().length)continue;
      if(!footer && !(style.display==='block'||(style.display==='flex'&&style.flexDirection==='column')))continue;
      if(found)return; // Ambiguous composer: fail closed.
      found={shell,footer,color:style.color};
    }
    return found;
  }
  function isCurrent(){return current===location.href && host.isConnected && mount()?.shell===host.parentElement;}
  function refresh(){
    pending=0;
    const place=mount();
    if(!place || current!==location.href || host.parentElement!==place.shell) dismiss();
    current=location.href;
    if(!place){host.remove();return;}
    const {shell,footer,color}=place;
    const [r,g,b]=(color.match(/\d+/g)||[]).map(Number);
    host.toggleAttribute('data-dark',r*.21+g*.72+b*.07>135);
    if(host.parentElement===shell && (!footer||host.nextElementSibling===footer))return;
    for(const stale of shell.querySelectorAll(':scope > sidechat-subagent-picker[data-sidechat-composer]:empty')){
      if(stale!==host)stale.remove();
    }
    shell.insertBefore(host,footer);
  }
  let pending=0;
  function schedule(){if(!pending) pending=requestAnimationFrame(refresh);}
  const watched=shells+', '+edit+', #sidechat-local-slack-dock, .c-wysiwyg_container__footer, sidechat-subagent-picker';
  const containers=shells+', html, body, .p-client, .p-workspace, .p-workspace__primary_view, .p-workspace__secondary_view';
  const observer=new MutationObserver(records=>{
    if(current!==location.href || records.some(m=>{
      if(m.attributeName==='class')return m.target===host.parentElement||m.target.matches(containers);
      if(m.type==='attributes')return m.target.matches(watched)||!!m.target.querySelector(watched);
      if(m.target.isContentEditable)return false;
      return [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.matches(watched)||n.querySelector(watched)));
    }))schedule();
  });
  observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class','role','contenteditable','aria-disabled','aria-hidden','hidden','inert','data-channel-id']});
  for(const event of ['pageshow','popstate','resize'])window.addEventListener(event,schedule);
  window.navigation?.addEventListener('currententrychange',schedule);
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='local'||!changes[prefKey])return;
    ++epoch;
    const next=validate(changes[prefKey].newValue);
    if(next.model===prefs.model&&next.effort===prefs.effort)return;
    prefs=next;dismiss();paint();
  });
  paint();schedule();
  chrome.storage.local.get(prefKey).then(saved=>{
    if(epoch===0){prefs=validate(saved[prefKey]);paint();}
  }).catch(()=>{});
})();