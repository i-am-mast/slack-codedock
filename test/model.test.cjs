'use strict';
const assert=require('node:assert/strict'), test=require('node:test');
const {workspace,createSidechat}=require('../extension/model.js');
const W='T1234567890', X='T9876543210', C='C1234567890', P='1797290352.001200';
const base='https://app.slack.com/client/'+W;
const other='https://app.slack.com/client/'+X;
const S=createSidechat(W);
test('authentic workspace URLs only',()=>{
 assert.equal(workspace(base+'/'+C),W);
 for(const url of ['https://app.slack.com.fake/client/'+W,'https://evil@app.slack.com/client/'+W,'https://app.slack.com/client/'+W+'%2Fxp','http://app.slack.com/client/'+W,'https://app.slack.com/client/'])assert.equal(workspace(url),null);
});
test('canonical secure thread URLs',()=>{
 const key=C+':'+P;
 assert.equal(S.parse(base+'/'+C+'?thread_ts='+P),key);
 assert.equal(S.parse(S.href(key)),key);
 assert.equal(S.parse('https://example-slack.slack.com/archives/'+C+'/p1797290352001200'),key);
 assert.equal(S.parse(other+'/'+C+'?thread_ts='+P),null);
 assert.equal(S.parse(S.href(key)+'?cid=C0123456789'),null);
 assert.equal(S.parse(base+'/'+C+'?thread_ts='+P+'&thread_ts='+P),null);
 assert.equal(S.href('javascript:alert(1)'),null);
 assert.equal(S.parse('https://app.slack.com.evil/client/'+W+'/'+C+'?thread_ts='+P),null);
});
test('workspace isolation and opt-in recording',()=>{
 assert.notEqual(S.storageKey,createSidechat(X).storageKey);
 assert.equal(S.sanitize().recent,false);
 assert.equal(S.sanitize().layout.hideHome,false);
 assert.equal(S.sanitize().layout.hideNav,false);
 const key=C+':'+P;
 assert.equal(S.update(null,{kind:'visit',key}).items.length,0);
 assert.equal(S.update({recent:true},{kind:'visit',key}).items.length,1);
 let s=S.update(null,{kind:'save',key,title:'safe label \u202e'});
 assert.equal(s.items[0].title,'safe label');
 assert.equal(S.update(s,{kind:'pin',key}).items[0].pin,true);
 assert.equal(S.update(s,{kind:'remove',key}).items.length,0);
});
test('strict scope: extension stays out of sign-in and other workspaces',()=>{
 assert(S.validScope(base+'/'+C)); assert(!S.validScope(other+'/'+C));
 assert(!S.validScope('https://app.slack.com/signin'));
 assert.throws(()=>createSidechat('anything'));
});
