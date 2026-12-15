'use strict';

// Apply only reversible presentation hints to known, already visible Slack Web panes.
// The real panes and both editors stay in their original DOM and retain their own listeners.
function sidechatLayout({host, root, mini, footer, button, el, apply}) {
  const frames = '.p-workspace-layout,.p-workspace,.p-client_workspace__layout,.p-client_workspace__tabpanel';
  const sidebar = '.p-workspace__sidebar,.p-workspace__channel_sidebar';
  const primary = '.p-workspace__primary_view';
  const secondary = '.p-workspace__secondary_view';
  const threadMark = '.p-flexpane_header--thread_reply_view,.p-thread_view,[data-qa="thread_view"]';
  const dialog = 'dialog[open],[aria-modal="true"],[role="dialog"],[role="alertdialog"]';
  const login = 'input[type="password"],[data-qa="signin_form"],.p-workspace__boot_failure';
  const chromeParts = '.p-ia4_client,.p-client_workspace_wrapper,.p-tab_rail,.p-client_workspace,.p-client__banners';
  const structural = [frames,sidebar,primary,secondary,threadMark,dialog,login,chromeParts,'.p-channel_sidebar'].join(',');
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const box=node=>node.getBoundingClientRect();
  const shown=node=>!!node && node.getClientRects().length>0 && getComputedStyle(node).visibility!=='hidden';
  const toPx=n=>Math.round(n)+'px';
  const select=(parent,selector)=>Array.from(parent.querySelectorAll(selector));
  const controlled=new Map();
  function set(node,name,value) {
    const css=name.startsWith('--');
    if(!controlled.has(node))controlled.set(node,new Set());
    controlled.get(node).add(name);
    if(css)node.style.setProperty(name,value);
    else node.setAttribute(name,value);
  }
  function release() {
    for(const [node,keys] of controlled)for(const k of keys) {
      if(k.startsWith('--'))node.style.removeProperty(k);
      else node.removeAttribute(k);
    }
    controlled.clear();
  }
  // A tabpanel may be transparent to CSS grid. Do not cross unknown wrappers.
  function parent(node) {
    let p=node.parentElement;
    while(p?.matches('.p-client_workspace__tabpanel') && getComputedStyle(p).display==='contents')p=p.parentElement;
    return p?.matches(frames)?p:null;
  }
  function columns(frame) {
    const children=[];
    for(const node of frame.children) {
      const css=getComputedStyle(node);
      if(css.display==='contents' && node.matches('.p-client_workspace__tabpanel')) children.push(...columns(node));
      else if(!['fixed','absolute'].includes(css.position) && shown(node) && node.offsetWidth>0 && node.offsetHeight>0) children.push(node);
    }
    return children;
  }
  function inspect(frame,main,includeThread) {
    if(!frame || frame.closest(dialog))return null;
    const css=getComputedStyle(frame), type=css.display;
    if(css.direction!=='ltr' || (type!=='grid' && !(type==='flex' && css.flexDirection==='row')))return null;
    const cells=columns(frame);
    const nav=cells.find(n=>n.matches(sidebar) && (n.matches('.p-workspace__channel_sidebar') || n.querySelector('.p-workspace__channel_sidebar,.p-channel_sidebar')));
    const sibling=includeThread && cells.find(n=>n.matches(secondary));
    if(!cells.includes(main)||cells.some(n=>n!==main&&n!==nav&&n!==sibling))return null;
    if(type==='grid') {
      const tracks=css.gridTemplateColumns.match(/[\d.]+px/g);
      const rows=css.gridTemplateRows.match(/[\d.]+px/g);
      // Slack can keep a third, empty 0px track on a channel with no reply panel.
      const spare=nav && !sibling && cells.length===2 && tracks?.length===3 && parseFloat(tracks[2])===0;
      if((tracks?.length!==cells.length && !spare) || rows?.length!==1)return null;
    }
    const rect=box(main);
    if(rect.height<160 || rect.width<180 || rect.left<box(frame).left-2)return null;
    if(nav && (nav.offsetWidth<90 || box(nav).right>rect.left+2 || nav.offsetHeight<120))return null;
    if(sibling && (box(sibling).left<rect.right-2 || sibling.offsetWidth<120 || sibling.offsetHeight<150))return null;
    if(cells.some(n=>Math.abs(box(n).top-rect.top)>48))return null;
    const thread=sibling && Sidechat.parse(location.href) && select(sibling,threadMark).some(shown)?sibling:null;
    return {frame,type,main,nav,thread};
  }
  // Only the official two-track wrapper is eligible. Account and workspace switching rails
  // outside it stay untouched. The layout may include a native banner across the second row.
  function detectHome() {
    const main=select(document.body,primary).filter(shown);
    if(main.length!==1)return null;
    const wrapper=main[0].closest('.p-ia4_client .p-client_workspace_wrapper');
    if(!wrapper || wrapper.closest(dialog) || wrapper.matches('.p-client_workspace_wrapper--with-split-view'))return null;
    const css=getComputedStyle(wrapper);
    if(css.display!=='grid' || css.direction!=='ltr' || css.gridTemplateColumns.match(/[\d.]+px/g)?.length!==2)return null;
    const children=columns(wrapper);
    const home=children.find(n=>n.matches('.p-tab_rail') && n.parentElement===wrapper);
    const work=children.find(n=>n.matches('.p-client_workspace,.p-workspace-layout') && n.contains(main[0]));
    if(!home || !work || children.some(n=>n!==home && n!==work && !n.matches('.p-client__banners')))return null;
    const h=box(home), w=box(work), r=box(wrapper);
    if(h.width<35 || h.width>110 || h.height<170 || w.width<420 || Math.abs(h.left-r.left)>4 ||
        Math.abs(h.top-w.top)>10 || Math.abs(h.right-w.left)>10 || w.right>r.right+4)return null;
    return {wrapper,home,work,rect:w};
  }
  function collapseHome(group) {
    const {wrapper,work,rect}=group;
    set(wrapper,'data-sidechat-home-collapsed','');
    const moved=box(work);
    if(Math.abs(moved.left-box(wrapper).left)<8 && Math.abs(moved.right-rect.right)<8 &&
        Math.abs(moved.top-rect.top)<4 && Math.abs(moved.height-rect.height)<8)return true;
    wrapper.removeAttribute('data-sidechat-home-collapsed');
    return false;
  }
  function detect() {
    const all=select(document.body,primary).filter(shown);
    if(all.length!==1)return {};
    const inner=inspect(parent(all[0]),all[0],true);
    if(!inner)return {};
    const outer=inner.nav?inner:inspect(parent(inner.frame),inner.frame,false);
    return {navigation:outer?.nav?outer:null,split:inner.thread?inner:null,inner};
  }
  function cell(node,type,position,amount) {
    set(node,'data-sidechat-column',type);
    if(type==='grid')set(node,'--sidechat-column',String(position));
    else {
      set(node,'--sidechat-order',String(position));
      set(node,'--sidechat-share',String(amount));
    }
  }
  function hide(group) {
    const {type,nav,main}=group;
    set(nav,'data-sidechat-native-nav',type);
    if(type==='grid')cell(main,type,'1 / 3');
    else if(!group.thread)cell(main,type,1,1);
  }
  function sizeSplit(group,ratio,left,navHidden) {
    const {frame,type,main,thread,nav}=group;
    const start=nav&&type==='grid'?2:1;
    if(type==='grid') {
      const reserve=nav?(navHidden?'0px ':toPx(box(nav).width)+' '):'';
      const first=left?ratio:100-ratio;
      set(frame,'data-sidechat-grid','split');
      set(frame,'--sidechat-columns',reserve+'minmax(0,'+first+'fr) minmax(0,'+(100-first)+'fr)');
    }
    cell(main,type,start+(left?1:0),100-ratio);
    cell(thread,type,start+(left?0:1),ratio);
  }

  let choices=Sidechat.layout(), drag=null, split=null, widthMax=400;
  const tools=el('div','layout-tools'), navLine=el('div','layout-line'), splitLine=el('div','layout-line');
  const homeLine=el('div','layout-line');
  const homeButton=button('ホーム・DMを隠す','dock',()=>change({hideHome:!choices.hideHome}),'grow');
  const navButton=button('Slackの一覧を隠す','native',()=>change({hideNav:!choices.hideNav}),'grow');
  const restore=button('ホーム・DMと一覧を戻す','native',()=>change({hideNav:false,hideHome:false}));
  const reset=button('配置をリセット','reset',()=>change(null),'icon reset');
  const swap=button('スレッドを左に移す','swap',()=>change({side:choices.side==='left'?'right':'left'}),'dock-side');
  const amount=button('','',()=>change({ratio:0}),'readout');
  amount.title='スレッド幅を標準に戻す';
  amount.setAttribute('aria-label',amount.title);
  homeLine.append(homeButton,reset);navLine.append(navButton);splitLine.append(swap,amount);tools.append(homeLine,navLine,splitLine);
  footer.before(tools);mini.append(restore);
  const bar=(title,id)=>{
    const handle=el('div','handle');
    handle.tabIndex=0;handle.setAttribute('role','separator');
    handle.title=title+'：ドラッグ・左右キーで調整、Enterまたはダブルクリックで標準に戻す';
    handle.setAttribute('aria-label',title);
    handle.setAttribute('aria-orientation','vertical');
    handle.hidden=true;root.append(handle);
    handle.addEventListener('pointerdown',e=>{
      if(e.button!==0 || drag || !e.isPrimary || (id==='ratio'&&!split))return;
      e.preventDefault();handle.focus({preventScroll:true});handle.setPointerCapture(e.pointerId);
      const seam=id==='ratio'?split.seam:Math.min(choices.width,widthMax);
      drag={id,handle,old:choices,split,source:e.pointerId,startX:e.clientX,seam};handle.dataset.drag='true';
    });
    handle.addEventListener('pointermove',e=>{
      if(drag?.handle!==handle || drag.source!==e.pointerId)return;
      let n=drag.seam+e.clientX-drag.startX;
      if(id==='ratio') {
        const s=drag.split;
        n=Math.round(100*(s.left?n-s.x:s.end-n)/s.total);
        if(Math.abs(n-50)<=1)n=50;
        n=clamp(n,s.min,s.max);
      }else n=clamp(n,226,widthMax);
      choices=Sidechat.layout({...choices,[id]:n});
      schedule();
    });
    handle.addEventListener('pointerup',e=>{if(drag?.source===e.pointerId)endDrag(true);});
    handle.addEventListener('lostpointercapture',()=>{if(drag?.handle===handle)endDrag(false);});
    const defaults=()=>change({[id]:id==='ratio'?0:274});
    handle.addEventListener('dblclick',defaults);
    handle.addEventListener('keydown',e=>{
      e.stopPropagation();
      if(e.key==='Escape' && drag){e.preventDefault();endDrag(false);return;}
      if(drag || (id==='ratio'&&!split))return;
      if(e.key==='Enter'){e.preventDefault();defaults();return;}
      const ratio=id==='ratio', step=(e.shiftKey?1:ratio?2:8)*(ratio&&!split.left?-1:1);
      const min=ratio?split.min:226,max=ratio?split.max:widthMax;
      const now=ratio?split.value:Math.min(choices.width,widthMax);
      const next={Home:min,End:max,ArrowLeft:now-step,ArrowRight:now+step}[e.key];
      if(Number.isFinite(next)){e.preventDefault();change({[id]:clamp(next,min,max)});}
    });
    return handle;
  };
  const railGrip=bar('サイドチャットの幅','width'), threadGrip=bar('スレッドの幅','ratio');
  const position=(handle,x,y,h,value,min,max,suffix)=>{
    handle.hidden=false;
    handle.style.left=toPx(x-4);handle.style.top=toPx(y);handle.style.height=toPx(h);
    handle.setAttribute('aria-valuemin',String(min));
    handle.setAttribute('aria-valuemax',String(max));
    handle.setAttribute('aria-valuenow',String(value));
    handle.setAttribute('aria-valuetext',value+suffix);
  };
  function change(values) {
    const old=choices;
    choices=values?Sidechat.layout({...choices,...values}):Sidechat.nativeLayout();
    refresh();
    apply(values?{kind:'layout',values}:{kind:'layout-reset'}).then(ok=>{
      if(!ok){choices=old;refresh();}
    });
  }
  function endDrag(commit) {
    if(!drag)return;
    const {handle,source,id,old}=drag, changed=choices[id];drag=null;
    delete handle.dataset.drag;
    if(handle.hasPointerCapture(source))handle.releasePointerCapture(source);
    choices=old;
    if(commit)change({[id]:changed});else refresh();
  }
  function inConversation() {
    if (Sidechat.parse(location.href)) return true;
    const channel=Sidechat.route(location.href);
    if(!channel || (location.origin+location.pathname).replace(/\/$/,'')!==Sidechat.href(channel))return false;
    const query=new URLSearchParams(location.search), ids=query.getAll('cid');
    return !query.has('thread_ts') && (ids.length===0 || (ids.length===1 && ids[0]===channel));
  }
  function refresh() {
    release();
    split=null;
    const mode=host.dataset.mode, wide=mode==='wide', miniMode=mode==='mini';
    const modal=select(document.body,dialog+','+login).some(shown);
    host.hidden=modal;
    const enabled=host.isConnected && !modal && (wide||miniMode) && Sidechat.validScope(location.href);
    const active=enabled && innerHeight>=410 && inConversation();
    widthMax=clamp(innerWidth-880,226,400);
    const width=Math.min(choices.width,widthMax);
    host.style.setProperty('--sidechat-column-width',toPx(width));
    if(enabled)document.body.style.setProperty('--sidechat-rail',toPx(wide?width:48));
    else document.body.style.removeProperty('--sidechat-rail');
    if(enabled&&wide)position(railGrip,width,0,innerHeight,width,226,widthMax,' px');
    else railGrip.hidden=true;

    const home=active?detectHome():null;
    const homeHidden=!!(home && choices.hideHome && collapseHome(home));
    const found=active?detect():{};
    const nav=found.navigation, hidden=!!(nav&&choices.hideNav);
    if(hidden)hide(nav);
    const group=found.split;
    // Use the outer frame when it also owns the native sidebar, so the pane never covers it.
    const place=found.navigation&&found.navigation.frame===found.inner?.frame?found.navigation:found.inner;
    preview({group:place,navHidden:hidden&&nav===place,enabled:active,set});
    if(group) {
      const {main,thread}=group;
      const start=box(main).left, end=box(thread).right, total=end-start;
      const min=Math.max(30,Math.ceil(100*314/total)),max=Math.min(70,Math.floor(100-100*326/total));
      if(min<max && total>=660) {
        const left=choices.side==='left';
        const value=clamp(choices.ratio||Math.round(100*box(thread).width/total),min,max);
        if(choices.ratio || left)sizeSplit(group,value,left,hidden&&nav===group);
        const a=box(main),b=box(thread),x=left?b.right:b.left;
        if(a.width>=240 && b.width>=220 && Math.abs(x-(left?a.left:a.right))<14 && Math.min(a.left,b.left)>=box(group.frame).left-2 && Math.max(a.right,b.right)<=end+3) {
          split={left,value,min,max,x:start,end,total,seam:x};
          position(threadGrip,x,Math.max(a.top,b.top)+43,Math.min(a.height,b.height)-46,value,min,max,'%');
        } else {
          release();
          if(homeHidden)collapseHome(home);
          if(hidden)hide(nav);
          preview({group:place,navHidden:hidden&&nav===place,enabled:active,set});
        }
      }
    }
    threadGrip.hidden=!split;
    if(drag && drag.handle.hidden){endDrag(false);return;}
    tools.hidden=!enabled||!wide||(!home&&!nav&&!split&&choices.width===274&&!choices.ratio&&choices.side==='right');
    restore.hidden=!miniMode||(!hidden&&!homeHidden);
    restore.title=hidden&&homeHidden?'ホーム・DMと一覧を戻す':homeHidden?'ホーム・DMを戻す':'Slackの一覧を戻す';
    restore.setAttribute('aria-label',restore.title);
    homeButton.hidden=!home;
    homeButton.lastChild.textContent=homeHidden?'ホーム・DMを戻す':'ホーム・DMを隠す';
    homeButton.setAttribute('aria-pressed',String(homeHidden));
    navLine.hidden=!nav;
    navButton.hidden=!nav;
    navButton.lastChild.textContent=hidden?'Slackの一覧を戻す':'Slackの一覧を隠す';
    navButton.setAttribute('aria-pressed',String(hidden));
    splitLine.hidden=!split;
    if(split) {
      amount.textContent=split.value+'%';
      swap.lastChild.textContent=split.left?'スレッドを右に移す':'スレッドを左に移す';
    }
  }
  let pending=0;
  function schedule() {
    if(!pending)pending=requestAnimationFrame(()=>{pending=0;refresh();});
  }
  // React can replace whole panes after navigation. Ignore text edits and message list updates.
  const watch=new MutationObserver(records=>{
    for(const r of records) {
      if(r.target.matches?.(structural) || controlled.has(r.target) || r.oldValue?.includes('p-workspace') || r.oldValue?.includes('thread_reply_view') || r.oldValue?.includes('p-tab_rail') || r.oldValue?.includes('p-client_workspace') || r.oldValue?.includes('p-ia4_client')) {schedule();break;}
      if(r.type==='childList' && [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1 && (n.matches(structural)||n.querySelector(structural)))){schedule();break;}
    }
  });
  const preview=sidechatPreview({root,footer,mini,button,el,schedule});
  watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class','aria-modal','role','hidden','open','data-qa','type']});
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('blur',()=>endDrag(false));
  return stored=>{
    if(!drag)choices=Sidechat.layout(stored);
    refresh();
  };
}
