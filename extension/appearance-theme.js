'use strict';
// Only validated, six-digit hex values are interpolated. No message data is inspected.
function workspaceColors({rail:r,slack:s}) {
  const frame = 'html:has(> #sidechat-local-slack-dock:not([hidden])) body:has(.p-workspace__primary_view):not(:has(.p-workspace__boot_failure, [data-qa="signin_form"]))';
  const excluded = ':is(dialog,[role="dialog"],[role="alertdialog"],[aria-modal="true"],[role="menu"],.c-message_kit__attachments,.c-file,.c-pillow_file,.p-file_card,.p-attachment,.p-message_input__attachments)';
  const rules = [];
  const color = value=>'color:'+value+'!important;';
  const fill = value=>'background:'+value+'!important;';
  const border = value=>'border-color:'+value+'!important;';
  function style(selector,declarations) {
    rules.push(frame+' :is('+selector+'):not('+excluded+','+excluded+' *){'+declarations+'}');
  }
  const selected = fill(r.selected)+color(r.accent);
  const edge=border(s.line);
  const hover = 'color-mix(in srgb,'+s.ink+' 5%,var(--sidechat-pane,'+s.pane+'))';

  // Workspace chrome only, never arbitrary buttons, apps or dialogs.
  style('.p-ia4_client,.p-client,.p-client_workspace,.p-ia4_body,.p-client_workspace_wrapper,.p-client_workspace__layout,.p-workspace-layout',fill(s.top));
  style('.p-ia4_top_nav,.p-ia4_bbm_top_nav,.p-ia4_top_nav__container_wrapper,.p-tab_rail,.p-client__team_sidebar',fill(s.top)+color(s.sub)+edge);
  style('.p-top_nav__search',fill(s.field)+color(s.sub)+edge+'border-radius:9px!important;box-shadow:inset 0 0 0 1px '+s.line+'!important;');
  style('.p-top_nav__search__text,.p-top_nav__search__icon,.p-ia4_history_buttons__button,.p-top_nav__button,.p-tab_rail__button',color(s.sub));
  style('.p-tab_rail__button[aria-selected="true"],.p-tab_rail__button[aria-current="page"]',selected);
  style('.p-workspace__sidebar,.p-workspace__channel_sidebar,.p-channel_sidebar,.p-channel_sidebar__backdrop,.p-ia4_sidebar_header,.p-ia4_home_header,.p-ia4_channel_list',fill(r.bg)+color(r.ink)+border(r.line));
  style('.p-ia4_home_header_menu__team_name,.p-ia4_sidebar_header__title,.p-channel_sidebar__channel,.p-channel_sidebar__link,.p-channel_sidebar__name',color(r.ink));
  style('.p-channel_sidebar__meta_heading,.p-channel_sidebar__section_heading,.p-channel_sidebar__channel--muted,.p-channel_sidebar__channel--muted .p-channel_sidebar__name',color(r.muted));
  style('.p-channel_sidebar__channel:hover,.p-channel_sidebar__link:hover',fill(r.hover));
  style('.p-channel_sidebar__channel--selected,.p-channel_sidebar__link[aria-current="page"]',selected+'border-radius:8px!important;');
  style('.p-channel_sidebar__channel--selected .p-channel_sidebar__name',color(r.accent));

  style('.p-workspace__primary_view,.p-workspace__primary_view_body,.p-workspace__primary_view_contents,.p-workspace__primary_view_footer,.p-message_pane',fill(s.pane)+color(s.ink)+edge+'--sidechat-pane:'+s.pane+';');
  style('.p-workspace__secondary_view,.p-workspace__secondary_view_contents,.p-threads_flexpane,.p-threads_flexpane_container,.p-thread_view,.p-workspace__secondary_view .p-flexpane__footer',fill(s.thread)+color(s.ink)+edge+'--sidechat-pane:'+s.thread+';');
  style('.p-workspace__secondary_view .p-message_pane',fill(s.thread)+'--sidechat-pane:'+s.thread+';');
  style('.p-view_header,.p-flexpane_header,.p-workspace__secondary_view_header,.p-threads_flexpane__header,.p-flexpane_header--thread_reply_view',fill(s.head)+color(s.ink)+edge);
  style('.p-view_header__title,.p-view_header__channel_title,.p-flexpane__title_container,.c-message_kit__text,.c-message_kit__sender,.c-message__sender_button',color(s.ink));
  style('.c-timestamp,.p-view_header__channel_title_icon,.p-flexpane__subtitle,.p-threads_flexpane__separator_line__read,.c-message_list__day_divider__label',color(s.sub)+edge);
  style('.c-message_kit__replies_count',color(r.accent));
  // Retain Slack’s special selected, error, search and pinned-message backgrounds.
  style('.c-message_kit__background:not([class*="c-message_kit__background--"])',fill('var(--sidechat-pane,'+s.pane+')'));
  style('.c-message_kit__background--hovered',fill(hover));
  const editor='.c-wysiwyg_container.p-message_input__input_container_unstyled';
  style(editor,fill(s.field)+color(s.ink)+edge+'border-radius:12px!important;');
  style(editor+':focus-within',border(r.accent)+'box-shadow:0 0 0 1px color-mix(in srgb,'+r.accent+' 22%, transparent)!important;');
  style(editor+' .c-wysiwyg_container__formatting,'+editor+' .c-wysiwyg_container__footer',fill('transparent')+color(s.sub)+edge);
  style(editor+' .ql-editor[contenteditable="true"],'+editor+' > textarea',color(s.ink));
  style('sidechat-subagent-picker[data-sidechat-composer]',
    '--fg:'+s.ink+';--muted:'+s.sub+';--subtle:'+s.sub+';--edge:'+s.line+';--ring:'+r.accent+';--surface:'+s.field+';--hover:color-mix(in srgb,'+s.ink+' 9%,transparent);');
  return '@media screen and (forced-colors:none){'+rules.join('\n')+'}';
}

function sidebarColors(r,light,safe){
  return `
    :host,aside {--bg:${r.bg};--layer:${r.surface};--ink:${r.ink};--muted:${r.muted};
      --accent:${r.accent};--line:${r.line};--active:${r.selected};--hover:${r.hover};}
    :host {color-scheme:${light?'light':'dark'}!important;}
    aside { background:linear-gradient(153deg,color-mix(in srgb,var(--layer) 65%,var(--bg)) 0,transparent 196px),var(--bg); border-color:var(--line); }
    :host([data-mode=tab]) aside{border-color:var(--line);}
    aside :is(.brand small,.chan.lit,.chan.lit svg,.row.active .item svg,.row.active .sub,.layout-tools .readout,.row .icon:hover) {color:var(--accent)}
    aside :is(.count,.heading,.row .icon,.chan svg,.empty,.layout-tools button) {color:var(--muted)}
    aside :is(.empty b,.search input,.form input,.row .item:hover) {color:var(--ink)}
    aside input::placeholder {color:var(--muted)}
    aside :is(.empty,form input,.menu,form) {border-color:var(--line)}
    aside :is(.menu,.search,form) {background:var(--layer)}
    aside .search:focus-within {border-color:var(--accent)}
    aside .scroll {scrollbar-color:var(--line) transparent}
    aside :is(button,a,.menu button,.layout-tools button,.row .icon):hover {background:var(--hover);color:var(--ink)}
    aside .row .item:hover {background:none}
    aside .add {border-color:color-mix(in srgb,var(--accent) 33%,var(--line))}
    aside :is(.add,.row.active,.chan[aria-current=page],.layout-tools button[aria-pressed=true]) {background:var(--active);color:var(--accent)}
    aside .row.active .item{color:var(--ink)}
    aside .submit,aside .submit:hover {background:var(--accent);color:${safe(r.accent)}}
    aside .danger,aside .error {color:${light?'#ad2e27':'#ffb7ac'}}
    .handle {color:var(--accent)}
    .handle::after {box-shadow:0 0 0 2px var(--bg);background:var(--accent)}
    aside .paint-launch {color:${safe(r.bg)}}
  `;
}

const appearanceTheme = `
footer .paint-launch {display:flex; width:100%; padding:7px 8px; font-size:12px; gap:8px; color:var(--ink);}
.paint-launch svg {width:16px;height:16px}
.paint-chips {margin-left:auto;display:flex;gap:0;align-items:center;padding-right:2px}
.paint-chips i {width:13px;height:13px;border-radius:50%;margin-left:-2px;border:1px solid var(--line);box-shadow:0 0 0 1px var(--bg)}
.paint-editor {
  --paper:#15212d;--paper2:#0f1923;--edge:#334656;--text:#e9f2fa;--soft:#a8bdca;--key:#a1e5e6;
  width:min(658px,calc(100vw - 24px)); max-width:none; max-height:calc(100dvh - 24px); margin:auto; padding:0;
  border:1px solid var(--edge); border-radius:18px; overflow:hidden; color-scheme:dark;
  box-shadow:0 16px 64px #050b1370, 0 2px 8px #07111a66; background:var(--paper);color:var(--text);
  font:13px/1.5 "Segoe UI","Yu Gothic UI",Meiryo,sans-serif; text-align:left;
}
.paint-editor[open] {display:flex;flex-direction:column}
.paint-editor::backdrop {background:#030a126b;}
.paint-editor :focus-visible {outline:2px solid var(--key);outline-offset:-2px}
.paint-heading,.paint-actions,.paint-controls,.paint-presets,.paint-tablist,.paint-set {display:flex;align-items:center;gap:8px}
.paint-heading {padding:16px 21px 12px;flex:none}
.paint-heading h2 {font-size:17px;line-height:1.3;font-weight:600;margin:0;flex:1}
.paint-heading>svg {color:var(--key);width:20px;height:20px}
.paint-scroll {padding:0 22px 13px;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--edge) transparent;min-height:0}
.paint-editor button {padding:7px 11px;font-size:12.5px;font-weight:500;white-space:nowrap;justify-content:center;gap:6px;line-height:1.5;min-height:31px}
.paint-editor button:hover {color:var(--text);background:#ffffff0d}
.paint-editor .paint-dismiss {min-width:32px;padding:0;color:var(--soft);font-size:22px}
.paint-presets {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:0 0 13px}
.paint-presets button {border:1px solid var(--edge);padding-inline:6px;gap:8px}
.paint-presets button[aria-pressed=true] {background:#9ce5e614; color:var(--key); border-color:#72bdc7}
.paint-presets .paint-chips {margin:0; padding:0 0 0 2px}
.paint-presets .paint-chips i {height:13px;width:13px;border-color:#91aab945;box-shadow:none}
.paint-sample {display:grid;grid-template-columns:33% minmax(0,1fr);height:142px;overflow:hidden;border-radius:11px;border:1px solid var(--edge);font-size:12px;line-height:1.35}
.paint-sample * {white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.paint-nav {background:var(--r-bg);color:var(--r-ink);padding:12px;border-right:1px solid var(--r-line)}
.paint-id {display:flex;align-items:center;gap:7px;font-weight:650;letter-spacing:.7px;font-size:13px;margin-bottom:10px}
.paint-id svg {color:var(--r-accent);width:21px;height:21px}
.paint-sample .find {border:1px solid var(--r-line);background:var(--r-surface);color:var(--r-muted);border-radius:6px;padding:5px 8px;margin-bottom:7px}
.paint-sample .picked {position:relative;background:var(--r-selected);color:var(--r-accent);padding:6px 8px;border-radius:6px;font-weight:550}
.paint-sample .plain {padding:6px 8px;color:var(--r-ink)}
.paint-sample .plain:hover {background:var(--r-hover);border-radius:6px}
.paint-main {background:var(--s-pane);color:var(--s-ink);display:flex;flex-direction:column}
.paint-main .top-strip {height:9px;flex:none;background:var(--s-top)}
.paint-main b {display:block;padding:8px 12px;background:var(--s-head);border-bottom:1px solid var(--s-line)}
.paint-main .aside-strip {font-weight:400;float:right;padding:1px 7px;border-radius:5px;background:var(--s-thread);color:var(--s-sub);font-size:11px}
.paint-row-preview {display:flex;align-items:center;gap:9px;padding:11px 12px}
.paint-row-preview .swatch {flex:none;background:var(--r-accent);color:var(--r-inverse);width:28px;height:28px;display:grid;place-items:center;border-radius:8px;font-weight:650}
.paint-row-preview small {color:var(--s-sub);margin-left:6px}
.paint-row-preview strong {font-weight:600}
.paint-main .fake-input {display:flex;justify-content:space-between;align-items:center;border:1px solid var(--s-line);background:var(--s-field);color:var(--s-sub);border-radius:7px;margin:auto 11px 10px;padding:7px 9px}
.paint-main .fake-input svg {color:var(--r-accent);width:15px;height:15px}
.paint-controls {justify-content:space-between;gap:5px;margin:17px 0 10px}
.paint-tablist {padding:3px;gap:2px;border-radius:10px;background:var(--paper2)}
.paint-tablist button{color:var(--soft);padding:4px 11px;min-height:28px}
.paint-tablist button[aria-pressed=true] {background:#2a4051;color:var(--text);box-shadow:0 1px 3px #0002}
.paint-controls .paint-reset {font-size:12px;padding:4px 6px;color:var(--soft)}
.paint-reset svg {width:14px;height:14px}
.paint-set {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-flow:row;gap:8px 20px}
.paint-field {display:flex;align-items:center;gap:7px;min-width:0}
.paint-field label {flex:1;color:var(--text);font-size:12.5px}
.paint-field input[type=color] {width:29px;height:29px;padding:0;flex:none;cursor:pointer;appearance:none;border-radius:7px;box-shadow:inset 0 0 0 1px #ffffff42;overflow:hidden}
.paint-field input[type=color]::-webkit-color-swatch-wrapper {padding:0}
.paint-field input[type=color]::-webkit-color-swatch {border:1px solid #c6e0ff47;border-radius:7px}
.paint-field input[type=text] {background:var(--paper2);width:82px;height:30px;padding:5px 8px;font:13px/1.2 Consolas,monospace;color:var(--text);border:1px solid var(--edge);border-radius:7px}
.paint-field input[type=text][aria-invalid=true]{border-color:#ffb696}
.paint-native {display:flex;align-items:center;gap:7px;cursor:pointer;margin-top:12px;color:var(--soft);font-size:12px}
.paint-native input {accent-color:var(--key)}
.paint-set input:disabled {opacity:.42;cursor:default}
.paint-caption {color:var(--soft);font-size:11.5px;line-height:1.5;margin:13px 0 0;min-height:18px}
.paint-caption.warn {color:#ffd190}
.paint-actions {padding:13px 22px;justify-content:flex-end;border-top:1px solid var(--edge);flex:none}
.paint-actions .paint-keep {background:var(--key);color:#0b2633;font-weight:600;padding:8px 17px}
.paint-actions .paint-keep:hover {background:#c1f5f3;color:#102532}
.paint-keep:disabled {opacity:.5;cursor:default}
.paint-error {font-size:12px;color:#ffbaac;margin-right:auto}
@media (max-width:560px) {
  .paint-editor {width:calc(100vw - 14px);max-height:calc(100dvh - 16px);border-radius:14px}
  .paint-heading {padding:10px 12px}
  .paint-scroll {padding:0 12px 11px}
  .paint-sample {grid-template-columns:39% minmax(0,1fr);font-size:11px;height:115px}
  .paint-main .aside-strip,.paint-row-preview .swatch {display:none}
  .paint-nav {padding:8px}
  .paint-sample .plain {display:none}
  .paint-id {font-size:12px;margin-bottom:7px}
  .paint-row-preview {padding:6px}
  .paint-main b {padding:6px}
  .paint-main .fake-input {margin:0 6px 5px;padding:5px}
  .paint-controls {margin:10px 0;gap:2px}
  .paint-controls .paint-reset {font-size:0;gap:0;width:30px}
  .paint-reset svg {width:17px;height:17px}
  .paint-tablist button {font-size:12px;padding-inline:6px}
  .paint-presets {grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:9px}
  .paint-presets button {padding-block:4px}
  .paint-set {grid-template-columns:1fr}
  .paint-actions {padding:10px 12px}
}
@media (max-height:370px) {
  .paint-heading,.paint-actions {padding-block:5px}
  .paint-sample {display:none}
}
@media (prefers-reduced-motion:no-preference) {
  .paint-editor[open]{animation:paint-in .14s ease-out;}
  @keyframes paint-in {from{opacity:0;transform:translateY(4px)} to{opacity:1;transform:translateY(0)}}
}
`;
