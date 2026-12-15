'use strict';
// Each style is scoped to the picker’s shadow root; no rules touch Slack itself.
const subagentTheme = `
:host {
  all: initial !important;
  display: block !important;
  box-sizing: border-box !important;
  min-width: 0 !important;
  flex: none !important;
  width: 100% !important;
  container-type: inline-size !important;
  -webkit-font-smoothing: antialiased !important;
  --fg: #343435; --muted: #636366; --subtle: #909094; --hover: #1414160b;
  --surface: #fff; --edge: #1717191c; --shadow: #1515181e; --ring:#3674c6;
}
:host([data-dark]) {
  --fg:#efeff0; --muted:#bcbcc2; --subtle:#87878b; --hover:#ffffff10;
  --surface:#2c2c2f; --edge:#ffffff1d; --shadow:#0005; --ring:#91bbef;
}
* { box-sizing:border-box; }
.bar, [popover] {
  color:var(--fg); font: 13px/1.42 "Segoe UI Variable Text","Segoe UI","Yu Gothic UI",Meiryo,sans-serif;
  font-variant-numeric:tabular-nums; text-align:left; letter-spacing:0; direction:ltr;
}
.bar { display:flex; align-items:center; justify-content:flex-end; padding:1px 7px 3px; gap:1px; }
button {
  appearance:none; display:flex; align-items:center; justify-content:center; gap:5px;
  border:0; color:inherit; background:none; padding:0 7px; height:28px;
  margin:0; border-radius:8px; min-width:0; white-space:nowrap; font:inherit; cursor:pointer;
  transition:background-color .11s ease,color .11s ease;
}
button:hover:not(:disabled), button[aria-expanded=true] { background:var(--hover); color:var(--fg); }
button:active:not(:disabled) { background:color-mix(in srgb, var(--fg) 12%, transparent); }
button:focus-visible,textarea:focus-visible { outline:2px solid var(--ring); outline-offset:-2px; }
button:disabled { color:var(--subtle); cursor:default; }
svg { flex:none; width:15px; height:15px; fill:none; stroke:currentColor; stroke-linecap:round; stroke-linejoin:round; stroke-width:1.6; }
.arrow { width:12px; height:12px; stroke-width:2; color:var(--muted); transition:transform .14s ease; }
button[aria-expanded=true] .arrow { transform:rotate(180deg); }
.label { margin:0 auto 0 5px; color:var(--muted); font-size:12px; white-space:nowrap; }
.trigger { font-weight:500; }
.trigger.auto { color:var(--muted); }
.trigger span { overflow:hidden; text-overflow:ellipsis; }
.copy { font-size:12px; color:var(--muted); }
.divider { margin:0 3px; background:var(--edge); width:1px; height:14px; flex:none; }
.short { display:none; }
[popover] {
  position:fixed; inset:auto; margin:0; padding:5px; width:min(252px,calc(100vw - 16px));
  max-height:calc(100dvh - 16px); border:1px solid var(--edge); border-radius:14px;
  background:var(--surface); box-shadow:0 8px 28px var(--shadow),0 2px 6px #0000000b;
  overflow:auto; scrollbar-width:thin; overscroll-behavior:contain;
}
[popover]:popover-open { animation:rise .12s cubic-bezier(.2,.8,.2,1); }
@keyframes rise { from{opacity:0; translate:0 3px;} to{opacity:1; translate:0 0;} }
.heading { color:var(--muted); font-weight:500; font-size:12px; padding:6px 9px; }
.choice { justify-content:flex-start; width:100%; min-height:32px; padding:0 9px; gap:8px; }
.choice svg:last-child { margin-left:auto; }
.choice:focus-visible { background:var(--hover); outline:none; box-shadow:inset 0 0 0 1px var(--edge); }
.choice[aria-checked=true] { font-weight:600; }
.hint { font-size:12px; line-height:1.58; color:var(--muted); padding:9px 9px 6px; border-top:1px solid var(--edge); margin:4px 0 0; }
.note { padding:7px; font-size:12px; line-height:1.55; }
.manual { display:block; resize:none; overflow-wrap:anywhere; width:100%; color:inherit; font:inherit; border:1px solid var(--edge); border-radius:7px; background:var(--hover); padding:6px; }
[popover].message { width:min(280px,calc(100vw - 16px)); }
@container (max-width:470px) {
  .copy span { display:none; }
  .copy { width:28px; flex:none; padding:0; }
  .bar { gap:0; padding-inline:5px; }
  .trigger { padding:0 5px; }
}
@container (max-width:385px) { .label .long {display:none;} .label .short {display:inline;} }
@container (max-width:323px) {
  .trigger svg:not(.arrow) { display:none; }
  .trigger { font-size:12px; gap:3px; padding:0 4px; }
}
@container (max-width:265px) {
  .trigger .long {display:none;} .trigger .short {display:inline;}
  .label {display:none;} .bar {justify-content:space-between;}
}
@media (prefers-reduced-motion:reduce) { *, [popover]:popover-open { animation:none; transition:none; } }
@media (forced-colors:active) { .choice:focus-visible { outline:2px solid Highlight; } }
@media print { :host {display:none !important;} }
`;
