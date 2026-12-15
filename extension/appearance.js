'use strict';
function sidechatAppearance({host,root,footer,el,button,icon,report}) {
  const key='appearanceV3';
  const labels={
    rail:{bg:'背景',surface:'パネル',ink:'文字',muted:'補助文字',accent:'アクセント',selected:'選択中',line:'境界線',hover:'ホバー'},
    slack:{top:'上部バー',head:'見出しの背景',pane:'会話の背景',thread:'スレッドの背景',field:'入力欄',ink:'本文',sub:'補助文字',line:'区切り線'}
  };
  const palette=(group,colors)=>Object.fromEntries(Object.keys(labels[group]).map((k,i)=>[k,'#'+colors.split(' ')[i]]));
  const preset=(rail,slack)=>({rail:palette('rail',rail),slack:palette('slack',slack)});
  const presets={
    'ブルーグレー':preset('101a24 192935 e5eff6 94a9bc 9be2e5 20404f 324855 1d2d3c','0e1923 162734 121f2b 142432 192c3a e5eff6 a5bdcb 304754'),
    'ミスト':preset('eaf1f5 f9fcfe 172e3b 465f6d 075967 c8e5ea b9ccd6 dbe9ef','d5e5eb eff6f8 ffffff f3f8fa f7fafb 203749 4d6472 c3d5df'),
    'グラファイト':preset('191b1f 25282d f0f0f2 acaeb8 e2e5ef 373c46 3f444d 2b2f36','121416 222529 1b1e21 1e2126 292d31 e8ebef a7b1b9 3a3e48'),
    '琥珀':preset('231e1a 302824 f9ecde cbb8a6 f3c58c 47372a 564436 382e26','1b1816 302720 241f1b 2a241f 352e28 f4ebe2 c8b8a9 59483a')
  };
  const base=presets['ブルーグレー'];
  function hex(text) {
    if(typeof text!=='string'||!/^#?(?:[a-f0-9]{3}|[a-f0-9]{6})$/i.test(text))return null;
    const value=text.replace('#','').toLowerCase();
    return '#'+(value.length===3?value.replace(/./g,'$&$&'):value);
  }
  function clean(source){
    const data={standard:source?.standard===true};
    for(const group of Object.keys(labels)){
      data[group]={};
      for(const [role,fallback] of Object.entries(base[group]))data[group][role]=hex(source?.[group]?.[role])||fallback;
    }
    return data;
  }
  function luma(value){
    const [r,g,b]=value.slice(1).match(/../g).map(c=>parseInt(c,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
  }
  const inverse=v=>luma(v)>.18?'#111315':'#ffffff';
  const ratio=(a,b)=>(Math.max(luma(a),luma(b))+.05)/(Math.min(luma(a),luma(b))+.05);
  const uiSheet=new CSSStyleSheet(), railSheet=new CSSStyleSheet(), slackSheet=new CSSStyleSheet();
  uiSheet.replaceSync(appearanceTheme);
  root.adoptedStyleSheets=[...root.adoptedStyleSheets,railSheet,uiSheet];
  const launcher=button('配色を調整','palette',open,'paint-launch');
  function chips(parent,group) {
    const dots=el('span','paint-chips');dots.setAttribute('aria-hidden','true');
    for(const role of ['accent','selected','ink']){
      const dot=el('i');
      dot.style.backgroundColor=group?.[role]||'var(--'+(role==='selected'?'active':role)+')'; dots.append(dot);
    }
    parent.append(dots);
  }
  chips(launcher);launcher.setAttribute('aria-haspopup','dialog');
  launcher.disabled=true;footer.prepend(launcher);
  let saved=clean(), draft=null, enabled=false, revision=0, busy=false;
  let priorRail='',priorSlack='';
  function apply(){
    const colors=draft||saved,rail=colors.rail;
    const next=JSON.stringify(rail);
    if(next!==priorRail){
      railSheet.replaceSync(sidebarColors(rail,luma(rail.bg)>.18,inverse));
      priorRail=next;
    }
    const use=enabled && host.isConnected && Sidechat.validScope(location.href) && !colors.standard;
    const exists=document.adoptedStyleSheets.includes(slackSheet);
    if(use){
      const id=JSON.stringify(colors);
      if(id!==priorSlack){slackSheet.replaceSync(workspaceColors(colors));priorSlack=id;}
      if(!exists)document.adoptedStyleSheets=[...document.adoptedStyleSheets,slackSheet];
    } else if(exists)document.adoptedStyleSheets=document.adoptedStyleSheets.filter(sheet=>sheet!==slackSheet);
  }
  // The editor stays readable even when the chosen text and background are identical.
  const dialog=el('dialog','paint-editor');
  const heading=el('div','paint-heading'), name=el('h2','','配色を調整');
  name.id='sidechat-theme-title'; dialog.setAttribute('aria-labelledby',name.id);
  const exit=button('×',null,cancel,'paint-dismiss');exit.setAttribute('aria-label','保存せずに閉じる');exit.title='Esc で閉じる';
  heading.append(icon('palette'),name,exit);
  const scroll=el('div','paint-scroll'), presetBar=el('div','paint-presets');
  presetBar.setAttribute('role','group');presetBar.setAttribute('aria-label','全体のテーマ');
  const themes=new Map();
  for(const [title,colors] of Object.entries(presets)){
    const item=button('',null,()=>{draft=clean({...colors,standard:draft.standard});resetFields();preview();},'paint-theme');
    chips(item,colors.rail);item.append(el('span','',title));item.title='両方の配色を「'+title+'」に変更';
    presetBar.append(item);themes.set(title,item);
  }
  const sample=el('div','paint-sample');sample.setAttribute('aria-hidden','true');
  const rail=el('div','paint-nav'),brand=el('div','paint-id');
  brand.append(icon('mark'),'CODEDOCK');
  rail.append(brand,el('div','find','スレッドを検索'),el('div','picked','#  project'),el('div','plain','#  general'));
  const chat=el('div','paint-main'),head=el('b','','#  project');
  head.append(el('span','aside-strip','スレッド'));
  const row=el('div','paint-row-preview'), words=el('div');
  words.append(el('strong','','ナギ'),el('small','','10:24'),el('div','','港の照明、点けてみたよ。'));
  row.append(el('span','swatch','ナ'),words);
  const fake=el('div','fake-input','メッセージを入力');fake.append(icon('plus'));
  chat.append(el('div','top-strip'),head,row,fake);sample.append(rail,chat);
  const controls=el('div','paint-controls'),tabs=el('div','paint-tablist');
  const groups={};
  let shown='rail';
  const fields=[];
  for(const [group,title] of [['rail','サイドチャット'],['slack','Slackの画面']]){
    const tab=button(title,null,()=>{shown=group;preview();},'paint-tab');
    const set=el('div','paint-set');
    set.id='paint-'+group;tab.setAttribute('aria-controls',set.id);
    groups[group]={tab,set};tabs.append(tab);
    for(const [role,label] of Object.entries(labels[group])){
      const wrap=el('div','paint-field'), text=el('input'),swatch=el('input'),caption=el('label','',label);
      swatch.type='color';swatch.title=label+'の色を選択';swatch.setAttribute('aria-label',swatch.title);
      text.type='text';text.spellcheck=false;text.autocomplete='off';text.id='paint-'+group+'-'+role;
      caption.htmlFor=text.id;text.setAttribute('aria-label',label+'のHEX');
      text.addEventListener('focus',()=>text.select());
      text.addEventListener('input',()=>{
        if(!draft||busy)return;
        const value=hex(text.value.trim());
        text.setAttribute('aria-invalid',String(!value));
        if(value)swatch.value=draft[group][role]=value;
        preview();
      });
      text.addEventListener('blur',()=>{if(draft&&hex(text.value.trim()))text.value=draft[group][role]});
      swatch.addEventListener('input',()=>{
        if(!draft||busy)return;
        text.setAttribute('aria-invalid','false');
        text.value=draft[group][role]=swatch.value;
        preview();
      });
      wrap.append(caption,swatch,text);set.append(wrap);fields.push({group,role,text,swatch});
    }
  }
  const reset=button('このグループを初期化','reset',()=>{
    draft[shown]={...base[shown]};if(shown==='slack')draft.standard=false;
    resetFields(shown);preview();
  },'paint-reset');
  reset.title='このグループを初期化';
  controls.append(tabs,reset);
  const restore=el('label','paint-native'),native=el('input');native.type='checkbox';
  restore.append(native,'Slack標準の配色に戻す');
  native.addEventListener('change',()=>{draft.standard=native.checked;preview();});
  const status=el('p','paint-caption');status.setAttribute('role','status');
  scroll.append(presetBar,sample,controls,groups.rail.set,groups.slack.set,restore,status);
  const actions=el('div','paint-actions'),error=el('span','paint-error');error.setAttribute('role','alert');
  const keep=button('この端末に保存',null,save,'paint-keep');
  actions.append(error,button('キャンセル',null,cancel,'paint-cancel'),keep);
  dialog.append(heading,scroll,actions);root.append(dialog);
  function resetFields(group){
    for(const f of fields)if(!group||group===f.group){
      f.text.value=f.swatch.value=draft[f.group][f.role];f.text.removeAttribute('aria-invalid');
    }
  }
  function preview(){
    const r=draft.rail,s=draft.slack;
    for(const [title,item] of themes){
      const colors=presets[title];
      item.setAttribute('aria-pressed',String(Object.keys(labels).every(k=>JSON.stringify(draft[k])===JSON.stringify(colors[k]))));
    }
    for(const [group,{tab,set}] of Object.entries(groups)){
      tab.setAttribute('aria-pressed',String(group===shown));set.hidden=group!==shown;
      for(const [k,v] of Object.entries(draft[group]))sample.style.setProperty('--'+group[0]+'-'+k,v);
    }
    sample.style.setProperty('--r-inverse',inverse(r.accent));
    native.checked=draft.standard;restore.hidden=shown!=='slack';
    for(const f of fields)f.text.disabled=f.swatch.disabled=f.group==='slack'&&draft.standard;
    const bad=fields.find(f=>!f.text.disabled&&f.text.getAttribute('aria-invalid')==='true');
    const contrast=shown==='rail'?Math.min(ratio(r.ink,r.bg),ratio(r.muted,r.bg),ratio(r.accent,r.selected),ratio(r.ink,r.surface),ratio(r.muted,r.surface)):
      Math.min(...[s.pane,s.thread,s.field,s.head].flatMap(v=>[ratio(s.ink,v),ratio(s.sub,v)]),ratio(s.sub,s.top),ratio(r.accent,s.pane));
    const off=shown==='slack'&&draft.standard;
    keep.disabled=!!bad||busy;
    status.classList.toggle('warn',!!bad||(!off&&contrast<4.5));
    if(bad)status.textContent=(bad.group==='rail'?'サイドチャット':'Slackの画面')+'の「'+labels[bad.group][bad.role]+'」に #123456 のような色を入力してください。';
    else if(off)status.textContent='Slackの配色は標準に戻ります。上の見本はカスタム配色です。';
    else if(contrast<4.5)status.textContent='明暗差が小さい箇所があります（最小 '+contrast.toFixed(1)+' : 1）。文字の読みやすさを確認してください。';
    else status.textContent='色見本またはHEXで変更できます。保存前はキャンセルで元に戻せます。';
    apply();
  }
  function open(){
    if(!enabled||dialog.open||busy)return;
    draft=clean(saved);shown='rail';error.textContent='';resetFields();preview();dialog.showModal();scroll.scrollTop=0;
  }
  function finish(){
    draft=null;
    if(dialog.open)dialog.close();
    apply();
    if(host.isConnected&&enabled&&!host.hidden)launcher.focus({preventScroll:true});
  }
  function cancel(){if(!busy)finish();}
  async function save(){
    if(keep.disabled||busy||!enabled||!draft)return;
    busy=true;keep.disabled=true;dialog.inert=true;
    const value=clean(draft);
    try{
      await chrome.storage.local.set({[key]:value});
      saved=value;finish();report('配色を保存しました');
    }catch{
      error.textContent='保存できませんでした。';keep.disabled=false;
    }finally{dialog.inert=false;busy=false;}
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();cancel()});
  // A hidden host alone would leave the native page inert while showModal is active.
  new MutationObserver(()=>{
    if(host.hidden&&draft)finish();
  }).observe(host,{attributes:true,attributeFilter:['hidden']});
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom){e.preventDefault();cancel();}
  });
  for(const type of ['keydown','keyup','click'])dialog.addEventListener(type,e=>e.stopPropagation());
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area!=='local'||!changes[key])return;
    ++revision;saved=clean(changes[key].newValue);if(!draft)apply();
  });
  chrome.storage.local.get(key).then(data=>{if(!revision)saved=clean(data[key]);}).catch(()=>{}).finally(()=>{
    launcher.disabled=false;apply();
  });
  return visible=>{
    enabled=visible;
    if(draft&&(!visible||['mini','tab'].includes(host.dataset.mode)))finish();
    else apply();
  };
}
