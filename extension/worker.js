'use strict';
importScripts('model.js');

// One writer for all Slack tabs. No tabs permission, page content or Slack API.
let pending = Promise.resolve();
chrome.runtime.onMessage.addListener((action, sender, reply) => {
  if (sender.id !== chrome.runtime.id || sender.frameId !== 0 || !workspace(sender.url)) return;
  const scope=createSidechat(workspace(sender.url)), key=scope.storageKey;
  pending = pending.then(async () => {
    const rail = (await chrome.storage.local.get(key))[key];
    const next = scope.update(rail, action);
    if (JSON.stringify(rail) !== JSON.stringify(next)) await chrome.storage.local.set({[key]:next});
    reply({ok:true});
  }).catch(() => reply({ok:false}));
  return true;
});
chrome.action.onClicked.addListener(tab => {
  if (typeof tab.id === 'number') chrome.tabs.sendMessage(tab.id, {kind:'toggle-sidechat'}).catch(() => {});
});
