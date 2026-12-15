
'use strict';
// The view is local to this tab. Only pane geometry is persisted, not files or URLs.
function sidechatPreview({root, footer, mini, button, el, schedule}) {
  const key='sidechat-preview-layout', sides={left:'左',top:'上',bottom:'下',right:'右'};
  const cap=(n,min,max)=>Math.max(min,Math.min(n,max));
  const defaults={open:false,side:'right',x:360,y:280};
  const sanitize=v=>({open:v?.open===true,side:Object.hasOwn(sides,v?.side)?v.side:'right',
    x:Number.isFinite(v?.x)?cap(Math.round(v.x),248,1500):360,
    y:Number.isFinite(v?.y)?cap(Math.round(v.y),190,1200):280});
  let state=defaults, active=null, resizing=null, placing=null, objectUrl=null, loadTicket=0;
  const style=new CSSStyleSheet();
  style.replaceSync(`
  .pv {position:fixed; z-index:2; display:flex; flex-direction:column; overflow:hidden;
    background:var(--layer,#15232e); color:var(--ink,#e5eff6);
    border:1px solid var(--line,#345264); border-radius:9px;
    font:13px/1.45 "Segoe UI",Meiryo,sans-serif; color-scheme:dark;}
  .pv-head,.pv-form {display:flex; flex-wrap:wrap; align-items:center; gap:5px; padding:6px 9px;
    border-bottom:1px solid var(--line,#345264);}
  .pv-head strong {margin-right:auto; letter-spacing:.05em; touch-action:none; cursor:grab; user-select:none;}
  .pv button,.pv a {display:inline-flex; justify-content:center; padding:4px 8px; min-height:28px; white-space:nowrap;}
  .pv button:hover,.pv a:hover {background:var(--hover,#1d2d3c);color:var(--ink,#fff);}
  .pv-head button[aria-pressed=true] {background:var(--active,#315365);color:var(--accent,#fff);}
  .pv-form input {flex:1 1 130px; padding:5px 7px; border:1px solid var(--line,#496476); border-radius:5px;}
  .pv-form .pv-link {color:var(--accent,#a0e6ed);}
  .pv-note {margin:0;padding:6px 10px; color:inherit; opacity:.85; font-size:12px;}
  .pv-content {flex:1;min-height:0;min-width:0;display:grid; place-items:center; overflow:auto;}
  .pv-content iframe {width:100%;height:100%;border:0;background:white;}
  .pv-content canvas,.pv-content video {max-width:100%;max-height:100%;object-fit:contain;}
  .pv-content pre {align-self:start;justify-self:stretch; white-space:pre-wrap; word-break:break-word; padding:4px 12px;}
  .pv-resizer {position:fixed;z-index:3;touch-action:none;border-radius:4px;cursor:ew-resize;}
  .pv-resizer[aria-orientation=horizontal] {cursor:ns-resize;}
  .pv-resizer:hover,.pv-resizer:focus-visible,.pv-resizer[data-drag] {background:color-mix(in srgb,var(--accent,#74cbd9) 70%,transparent);}
  `);
  root.adoptedStyleSheets=[...root.adoptedStyleSheets,style];
  const ctl=button('プレビューを開く','device',()=>choose({open:!state.open}),'prefs');
  const compact=button('プレビューを開く','device',()=>choose({open:!state.open}));
  ctl.setAttribute('aria-pressed','false');compact.setAttribute('aria-pressed','false');
  footer.prepend(ctl);mini.append(compact);
  const panel=el('section','pv'), head=el('div','pv-head'), title=el('strong','','プレビュー');
  panel.setAttribute('aria-label','プレビューペイン');panel.hidden=true;
  title.title='ドラッグして上下左右に配置';
  const sideButtons=Object.entries(sides).map(([side,label])=>{
    const b=button('プレビューを'+label+'に配置',null,()=>choose({side}),'icon');
    b.textContent=label;return [side,b];
  });
  const close=button('プレビューを閉じる','remove',()=>choose({open:false}));
  const reset=button('プレビューのサイズを戻す','reset',()=>choose({x:360,y:280}));
  head.append(title,...sideButtons.map(x=>x[1]),reset,close);
  const form=el('form','pv-form'), url=el('input'), go=el('button','','表示'), input=el('input');
  url.type='text';url.inputMode='url';url.autocomplete='off';url.spellcheck=false;url.maxLength=2048;
  url.placeholder='https:// または localhost のURL';url.setAttribute('aria-label','プレビューURL');
  go.type='submit';input.type='file';input.hidden=true;
  input.accept='image/png,image/jpeg,image/webp,image/gif,text/plain,text/markdown,application/json,video/mp4,video/webm';
  const file=button('ファイルを開く',null,()=>input.click(),'pv-open');
  const external=el('a','pv-link','別タブ');external.target='_blank';external.rel='noopener noreferrer';external.hidden=true;
  const note=el('p','pv-note','画像・動画・テキスト、またはURLを開けます。');note.setAttribute('aria-live','polite');
  const content=el('div','pv-content');
  form.append(url,go,file,input,external);
  panel.append(head,form,note,content);
  const seam=el('div','pv-resizer');seam.hidden=true;seam.tabIndex=0;
  seam.setAttribute('role','separator');seam.setAttribute('aria-label','プレビューのサイズ');
  seam.title='ドラッグまたは矢印キーで調整・Enterで戻す';
  root.append(panel,seam);
  function sync(next) {
    const wasOpen=state.open; state=sanitize(next);
    if(wasOpen&&!state.open){wipe();url.value='';note.textContent='画像・動画・テキスト、またはURLを開けます。';}
    schedule();
  }
  chrome.storage.local.get(key).then(r=>sync(r[key])).catch(()=>{});
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[key]&&!resizing)sync(changes[key].newValue);});
  function choose(values){
    sync({...state,...values});
    chrome.storage.local.set({[key]:state}).catch(()=>{});
  }
  function wipe() {
    loadTicket++;
    content.replaceChildren(); external.hidden=true;external.removeAttribute('href');
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
  }
  form.addEventListener('submit',e=>{
    e.preventDefault();let dest;
    try{dest=new URL(url.value.trim());}catch{}
    if(!dest || dest.username || dest.password || !((dest.protocol==='https:' && dest.hostname!=='app.slack.com') ||
         (dest.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(dest.hostname)))){
      note.textContent='HTTPSの外部サイトか、localhostのHTTPアドレスを入力してください。';return;
    }
    wipe();external.href=dest.href; external.hidden=false;
    const frame=el('iframe');frame.title='Webプレビュー';frame.referrerPolicy='no-referrer';
    frame.setAttribute('sandbox','allow-scripts');frame.src=dest.href;content.append(frame);
    note.textContent='埋め込みに対応しないページは「別タブ」で開いてください。';
  });
  input.addEventListener('change',async()=>{
    const f=input.files[0];input.value='';if(!f)return;
    wipe();const ticket=loadTicket;
    note.textContent=f.name;
    try{
      if(/^image\/(png|jpeg|webp|gif)$/.test(f.type)){
        if(f.size>25*1024*1024)throw Error();
        const image=await createImageBitmap(f);if(ticket!==loadTicket){image.close();return;}
        const canvas=el('canvas'), scale=Math.min(1,2304/Math.max(image.width,image.height));
        canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        canvas.setAttribute('role','img');canvas.setAttribute('aria-label',f.name);
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();content.append(canvas);
      }else if(/^video\/(mp4|webm)$/.test(f.type)){
        const video=el('video');video.controls=true;video.preload='metadata';video.playsInline=true;
        objectUrl=URL.createObjectURL(f);video.src=objectUrl;
        external.href=objectUrl;external.hidden=false;
        video.addEventListener('error',()=>{if(ticket===loadTicket)note.textContent='この動画を表示できない場合は「別タブ」で開いてください。';});
        content.append(video);
      }else if(/\.(txt|md|json|log|csv|tsv)$/i.test(f.name)){
        const data=await f.slice(0,512*1024).text();if(ticket!==loadTicket)return;
        content.append(el('pre','',data));
        if(f.size>512*1024)note.textContent=f.name+'（先頭512 KiB）';
      }else throw Error();
    }catch{if(ticket===loadTicket)note.textContent='このファイルを表示できません。';}
  });
  const xy=e=>active?.horizontal?e.clientX:e.clientY;
  function stop(commit){
    if(!resizing)return;
    const {pointer,original}=resizing, next=state;resizing=null;delete seam.dataset.drag;
    if(seam.hasPointerCapture(pointer))seam.releasePointerCapture(pointer);
    state=original;if(commit)choose(next);else schedule();
  }
  seam.addEventListener('pointerdown',e=>{
    if(!active||resizing||e.button!==0||!e.isPrimary)return;
    e.preventDefault();seam.focus({preventScroll:true});seam.setPointerCapture(e.pointerId);
    resizing={pointer:e.pointerId,origin:xy(e),original:state,...active};seam.dataset.drag='';
  });
  seam.addEventListener('pointermove',e=>{
    if(resizing?.pointer!==e.pointerId)return;
    const a=resizing;state={...state,[a.axis]:cap(Math.round(a.size+(xy(e)-a.origin)*a.sign),a.min,a.max)};
    schedule();
  });
  seam.addEventListener('pointerup',e=>{if(resizing?.pointer===e.pointerId)stop(true);});
  seam.addEventListener('lostpointercapture',()=>stop(false));
  seam.addEventListener('dblclick',()=>choose({x:360,y:280}));
  seam.addEventListener('keydown',e=>{
    if(!active)return;
    const a=active;
    if(e.key==='Escape'&&resizing){e.preventDefault();e.stopPropagation();stop(false);return;}
    const n={Home:a.min,End:a.max,Enter:defaults[a.axis],
      [a.horizontal?'ArrowLeft':'ArrowUp']:a.size-a.sign*16,
      [a.horizontal?'ArrowRight':'ArrowDown']:a.size+a.sign*16}[e.key];
    if(Number.isFinite(n)){e.preventDefault();e.stopPropagation();choose({[a.axis]:cap(n,a.min,a.max)});}
  });
  title.addEventListener('pointerdown',e=>{
    if(!active||!e.isPrimary||e.button!==0)return;
    placing={pointer:e.pointerId,x:e.clientX,y:e.clientY,rect:active.rect};
    title.setPointerCapture(e.pointerId);
  });
  title.addEventListener('lostpointercapture',()=>{placing=null;});
  title.addEventListener('pointerup',e=>{
    if(placing?.pointer!==e.pointerId)return;
    const {x,y,rect:r}=placing;placing=null;
    if(Math.hypot(e.clientX-x,e.clientY-y)<25 || e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
    const w=r.width,h=r.height;
    const distances={left:(e.clientX-r.left)/w,right:(r.right-e.clientX)/w,
      top:(e.clientY-r.top)/h,bottom:(r.bottom-e.clientY)/h};
    choose({side:Object.keys(distances).sort((a,b)=>distances[a]-distances[b])[0]});
  });
  window.addEventListener('blur',()=>stop(false));
  return ({group,navHidden,enabled,set})=>{
    const shows=enabled&&!!group;
    ctl.hidden=!shows;compact.hidden=!shows;
    ctl.lastChild.textContent=state.open?'プレビューを閉じる':'プレビューを開く';
    compact.title=ctl.lastChild.textContent;compact.setAttribute('aria-label',compact.title);
    for(const b of [ctl,compact])b.setAttribute('aria-pressed',String(state.open));
    panel.hidden=seam.hidden=true;active=null;
    if(!state.open||!shows){if(resizing)stop(false);return;}
    const {frame,nav,thread}=group, rect=frame.getBoundingClientRect();
    const horiz=s=>s==='left'||s==='right';
    const maxX=Math.floor(rect.width-(thread?662:402)-(!navHidden&&nav?nav.getBoundingClientRect().width:0)-8);
    const maxY=Math.floor(rect.height-365-8);
    const room=s=>horiz(s)?maxX>=248:maxY>=190;
    const side=room(state.side)?state.side:Object.keys(sides).find(room);
    if(!side){
      ctl.title=compact.title='ウィンドウを広げるとプレビューが表示されます';
      if(resizing)stop(false);return;
    }
    const horizontal=horiz(side),min=horizontal?248:190,max=horizontal?maxX:maxY;
    const sign=side==='left'||side==='top'?1:-1;
    const axis=horizontal?'x':'y',size=cap(state[axis],min,max);
    const left=side==='right'?rect.right-size:rect.left, top=side==='bottom'?rect.bottom-size:rect.top;
    set(frame,'data-sidechat-preview-space',side);set(frame,'--sidechat-preview-space',size+8+'px');
    const pos=(node,x,y,w,h)=>Object.assign(node.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    panel.hidden=seam.hidden=false;pos(panel,left,top,horizontal?size:rect.width,horizontal?rect.height:size);
    if(horizontal)pos(seam,side==='left'?left+size:left-8,top,8,rect.height);
    else pos(seam,left,side==='top'?top+size:top-8,rect.width,8);
    seam.setAttribute('aria-orientation',horizontal?'vertical':'horizontal');
    seam.setAttribute('aria-valuemin',min);seam.setAttribute('aria-valuemax',max);seam.setAttribute('aria-valuenow',size);
    for(const [s,b] of sideButtons){b.disabled=!room(s);b.setAttribute('aria-pressed',String(side===s));}
    active={horizontal,axis,min,max,size,sign,rect};
  };
}
