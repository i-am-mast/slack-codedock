'use strict';
const railTheme = `
:host {
  all: initial !important;
  position: fixed !important; inset: 0 auto 0 0 !important;
  width: var(--sidechat-column-width,274px) !important;
  z-index: 9999 !important;
  display: block !important;
  color-scheme: dark !important;
  direction: ltr !important;
  -webkit-font-smoothing: antialiased !important;
}
:host([data-mode=mini]) { width: 48px !important; }
:host([data-mode=tab]) {
  width: 30px !important; height: 44px !important;
  top: 22% !important; bottom: auto !important;
}
:host([data-mode=overlay]) { width: min(294px, 96vw) !important; }
:host([hidden]) { display: none !important; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
aside {
  --bg: #101a24; --muted: #94a9bc; --ink: #e5eff6; --accent: #9be2e5;
  --line: #263744; --hover: #1d2d3c;
  height: 100%; display:flex; flex-direction:column;
  background: linear-gradient(153deg, #162836 0, transparent 196px), var(--bg);
  color:var(--ink); font: 13px/1.5 "Segoe UI", "Yu Gothic UI", Meiryo, sans-serif;
  border-right:1px solid #2e404d;
  isolation:isolate; overflow:hidden;
}
:host([data-mode=overlay]) aside { box-shadow: 8px 0 22px #03101e44; }
button, a, input {
  font:inherit; color:inherit; border:none; background:none;
  margin:0; padding:0; min-width:0; outline:none; text-decoration:none;
}
button, a {
  display:flex; gap:9px; align-items:center; cursor:pointer; border-radius:8px;
  line-height:1.4; text-align:left;
}
button:hover, a:hover { background:var(--hover); color: #fff; }
:focus-visible { outline:2px solid var(--accent); outline-offset:-2px; }
svg { width:17px; height:17px; display:block; flex:none; fill:none; stroke:currentColor;
  stroke-width:1.65; stroke-linecap:round; stroke-linejoin:round; }
.icon { width:30px; height:30px; color:var(--muted); justify-content:center; flex:none; }
.brand { display:flex; align-items:center; gap:10px; padding:19px 13px 18px 17px; }
.brand > svg { width:32px; height:32px; color:var(--accent); }
.brand strong { display:block; letter-spacing:1.5px; font-size:15px; font-weight:650; line-height:1.3; }
.brand small { display:block; color:#a7ced8; font:10px/1.25 Consolas, monospace; letter-spacing:2px; }
.grow { flex:1; min-width:0; }
.tools { padding:0 12px 12px; }
.add { height:37px; width:100%; justify-content:center; color:#b9f1f0; font-weight:600;
  border:1px solid #3a6873; background:#1a3944; padding:0 12px; }
.add:hover { background:#254e59; }
.search { margin:10px 0 0; position:relative; display:flex; align-items:center;
  border:1px solid var(--line); background:#0e1720; color:var(--muted); border-radius:8px; padding-left:10px; }
.search input { flex:1; height:34px; padding:0 8px; color:var(--ink); font-size:12.5px; outline:none; }
.search:focus-within { border-color:var(--accent); }
input::placeholder { color:#8ea4b7; }
.scroll { flex:1; min-height:0; overflow-y:auto; overflow-x:hidden; padding:0 10px 12px;
  overscroll-behavior: contain; scrollbar-width:thin; scrollbar-gutter: auto; scrollbar-color:#405865 transparent; }
.section { padding:8px 0 6px; }
.section+.section { margin-top:4px; border-top:1px solid var(--line); }
.heading { display:flex; width:100%; font-size:12px; font-weight:600; color:#a4b8c7;
  padding:5px 7px; margin-bottom:4px; gap:6px; }
.heading svg { width:14px; height:14px; }
.heading[aria-expanded=false] svg { transform:rotate(-90deg); }
.count { color:#91aabc; font:11px/1.2 Consolas, monospace; }
.chan { font: 500 13.5px/1.2 "Segoe UI",sans-serif; min-height:33px; padding:0 11px; }
.chan svg { color:#8faabd; width:15px; height:15px; }
.chan.lit { color:var(--accent); }
.chan.lit svg { color:var(--accent); }
.chan[aria-current=page] { background:#213748; }
.dot { width:5px; height:5px; border-radius:50%; background:var(--accent); margin-left:auto; margin-right:4px; }
.row { display:flex; align-items:center; position:relative; margin:2px 0; border-radius:8px; padding-right:3px; }
.row:hover, .row:focus-within { background:var(--hover); }
.row .item { flex:1; min-width:0; padding:8px 0 8px 10px; }
.row .item:hover { background:none; }
.row .item svg { color:var(--muted); width:16px; height:16px; align-self:flex-start; margin-top:2px; }
.row.active { background:#20404f; color:#cbf6f5; }
.row.active::before { content:''; position:absolute;inset:12px auto 12px 0;background:var(--accent);border-radius:4px;width:3px; }
.row.active .item svg,.row.active .sub { color:var(--accent); }
.title { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; display:block; font-size:13px; font-weight:550; }
.sub { display:block; font-size:11px; color:var(--muted); margin-top:3px; }
.row .icon { color:#87a1b4; height:29px; }
.row .icon:hover { color:var(--accent); background:#ffffff14; }
.menu { background:#192935; border:1px solid #344857; border-radius:10px; padding:4px; margin:4px 0; }
.menu button { width:100%; padding:7px 9px; font-size:12px; }
.menu button:hover { background:#ffffff0d; }
.menu svg { width:15px; height:15px; }
.empty { border:1px dashed #31485a; border-radius:10px; padding:15px 12px; color:#a6bbc9; font-size:12px; line-height:1.75; }
.empty b { color:#d1dfe8; display:block; font-size:13px; margin-bottom:4px; }
footer { flex:none; border-top:1px solid var(--line); padding:8px 12px; }
footer .prefs { color:var(--muted); width:100%; font-size:12px; font-weight:500; padding:8px; gap:8px; }
footer .prefs svg { width:16px; height:16px; }
footer .prefs svg:last-child { margin-left:auto; }
.prefs[aria-expanded=true] { color:var(--accent); background:var(--hover); }
.settings { padding:9px 6px; display:grid; gap:10px; font-size:12px; }
.settings label { display:flex; align-items:center; gap:8px; }
input[type=checkbox] { width:15px; height:15px; accent-color:var(--accent); }
.hint { margin:0; font-size:11.5px; color:var(--muted); line-height:1.6; }
.danger { color:#f4b7b2; }
.danger:hover { color:#ffd2ce; background:#ff9c9a14; }
form { padding:10px; margin:0 0 8px; border:1px solid #3b5362; background:#152632; border-radius:11px; }
form label { display:grid; gap:5px; margin-bottom:10px; font-size:12px; }
form input { background:var(--bg); border:1px solid #354955; border-radius:6px; padding:8px; width:100%; font-size:13px; }
.actions { display:flex; justify-content:flex-end; gap:8px; }
.actions button, .settings button { padding:7px 10px; font-weight:600; font-size:12px; }
.submit { background:#a2e5e5; color:#0d2732; }
.submit:hover { background:#c6f4f3; color:#0d2732; }
.error { color:#ffc7bc; font-size:12px; margin:6px 0; }
.notice { font-size:12px; color:var(--accent); padding:8px 18px; border-top:1px solid var(--line); }
.notice:empty { display:none; }
.mini { display:flex; flex-direction:column; gap:10px; align-items:center; height:100%; padding:12px 4px; }
.mini .icon { width:36px; height:36px; }
.mini .toggle { color:var(--accent); }
:host([data-mode=tab]) aside { border-radius:0 10px 10px 0; border:1px solid #486070; border-left:0; box-shadow:0 2px 5px #0003; }
:host([data-mode=tab]) .mini { padding:0; }
:host([data-mode=tab]) .mini > :not(.toggle) { display:none; }
:host([data-mode=tab]) .mini .toggle { height:100%; width:100%; }
@media(max-height:560px) {
  .brand { padding:8px 12px; }
  footer { max-height:35vh; overflow:auto; }
  .tools { padding-bottom:4px; }
  .search { margin-top:5px; }
  .tools .add,.search input{ height:32px; }
}
.layout-tools { border-top:1px solid var(--line); padding:8px 12px; display:grid; gap:4px; }
.layout-tools button { font-size:12px; color:#b4c7d7; padding:7px 8px; }
.layout-tools button:hover { background:#243a4b; color:#e4f3fb; }
.layout-tools button[aria-pressed=true] { background:#193443; color:var(--accent); }
.layout-tools .dock-side { flex:1; }
.layout-tools .readout { color:var(--accent); font:12px/1.5 Consolas, monospace; }
.layout-tools .reset { padding-inline:5px; }
.layout-tools .reset svg { width:15px; height:15px; }
.layout-line { display:flex;align-items:center; gap:2px; }
.layout-line .grow { flex:1; }
.layout-line svg { width:15px; height:15px; }
.handle { position:fixed; width:9px; display:flex; align-items:center; justify-content:center;
  top:0; bottom:0; z-index:4; cursor:col-resize; user-select:none; touch-action:none;
  outline:none; background:transparent; color:#8addde; }
.handle::before { content:''; position:absolute; inset:0 3px; opacity:0; background:currentColor; }
.handle::after { content:''; width:3px; height:30px; border-radius:8px; box-shadow:0 0 0 2px #0e2332;
   background:#76abb9; opacity:.7; }
.handle:is(:hover,:focus-visible,[data-drag])::before { opacity:.58; }
.handle:is(:hover,:focus-visible,[data-drag])::after { background:currentColor; opacity:1; }
.handle[data-drag]::after { height:50px; }
.handle:focus-visible { outline:1px dotted currentColor; }
@media (prefers-reduced-motion:no-preference) {
  button, a, .row { transition:background-color .12s, color .12s; }
  .handle::before,.handle::after { transition:opacity .12s; }
  .heading svg { transition:transform .16s ease; }
}
@media(forced-colors:active) {
  .row.active,.chan.lit { outline:1px solid CurrentColor; }
}
`;
