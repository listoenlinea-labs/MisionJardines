'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const boot = fs.readFileSync('docs/assets/js/app-boot-recovery.js','utf8');
const shell = fs.readFileSync('docs/assets/js/app-shell.js','utf8');
const html = fs.readFileSync('docs/app.html','utf8');
function harness() {
  let now=0, timer, reloads=0;
  const callbacks={}, p={textContent:''};
  const nodes={mjAppLoading:{hidden:false},mjAppError:{hidden:true,querySelector:()=>p},mjAppFallback:{},mjAppRetry:{addEventListener:(name,fn)=>callbacks[name]=fn}};
  const win={addEventListener:(name,fn)=>callbacks[name]=fn};
  const doc={getElementById:id=>nodes[id],addEventListener:(name,fn)=>callbacks[name]=fn,visibilityState:'visible'};
  vm.runInNewContext(boot,{window:win,document:doc,Date:{now:()=>now},location:{reload:()=>reloads++},setTimeout:fn=>{timer=fn;return 1;},clearTimeout:()=>{timer=null;}});
  return {nodes,p,win,callbacks,advance(ms){now+=ms;timer?.();},resume(ms){now+=ms;callbacks.pageshow();},reloads:()=>reloads};
}
test('arranque sin shell muestra salida y permite reintentar',()=>{
  const h=harness(); h.advance(64999);assert.equal(h.nodes.mjAppError.hidden,true);
  h.advance(1);assert.equal(h.nodes.mjAppError.hidden,false);assert.equal(h.nodes.mjAppLoading.hidden,true);
  assert.equal(h.nodes.mjAppFallback.href,'login.html');h.callbacks.click();assert.equal(h.reloads(),1);
});
test('arranque confirmado cancela recuperación; volver de suspensión detecta espera',()=>{
  const h=harness();h.callbacks['mj-shell-page-ready']();h.resume(70000);assert.equal(h.nodes.mjAppError.hidden,true);
  const suspended=harness();suspended.resume(70000);assert.equal(suspended.nodes.mjAppError.hidden,false);
});
test('el timeout del iframe empieza antes del src y el reintento automático es acotado',()=>{
  assert.match(shell,/deadlineTimer = setTimeout\(pendingNavigation\.expire, FRAME_TIMEOUT_MS\);[\s\S]*?frame\.src=targetUrl\.href/);
  assert.match(shell,/timedOut && activeIndex < 0 && !recoveryAttempt && canCache\(route\)/);
  assert.match(shell,/anchor\?\.id === 'mjAppFallback'/);
  assert.match(shell,/cancelPendingNavigation\(\);\s*state\.ready=true/);
  assert.match(html,/app-boot-recovery\.js\?v=20261129-v1/);
});
