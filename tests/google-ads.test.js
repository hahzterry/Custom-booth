'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const code = read('google-ads.js');
const id = 'AW-17838534837';
function run(href, times=1) {
  const scripts = [];
  const window = { location: { href } };
  const document = { createElement: () => ({}), head: { appendChild: x=>scripts.push(x) } };
  const context = vm.createContext({window, document, URL, Date});
  for (let i=0; i<times; i++) vm.runInContext(code, context);
  return {scripts,window};
}
test('all six HTML documents load one shared tag and not old GTM', () => {
  for (const name of ['index.html','privacy.html','terms.html','refunds.html','404.html','safari.html']) {
    const html = read(name);
    assert.equal((html.match(/src="\/google-ads\.js"/g)||[]).length,1,name);
    assert.doesNotMatch(html,/GTM-M7MK57ZW/);
  }
});
test('loads the correct Google Ads ID once and preserves click attribution', () => {
  const {scripts,window} = run('https://diy.lumeebooth.com/business?gclid=abc&other=private#section',2);
  assert.equal(scripts.length,1);
  assert.equal(scripts[0].src,'https://www.googletagmanager.com/gtag/js?id='+id);
  const config = Array.from(window.dataLayer[1]);
  assert.equal(config[0],'config');
  assert.equal(config[1],id);
  assert.equal(config[2].page_location,'https://diy.lumeebooth.com/business?gclid=abc');
});
test('does not load the tag on private setup and checkout return URLs', () => {
  for(const suffix of ['/#setup=private','/photobooth?checkout=success&session_id=private','/photobooth/restore','/?restore_token=private']) {
    assert.equal(run('https://diy.lumeebooth.com'+suffix).scripts.length,0,suffix);
  }
});
test('application boot files exist and are loaded in dependency order', () => {
  const html = read('index.html');
  assert.doesNotMatch(html,/src="main\.js"/);
  const names = [...html.matchAll(/<script src="\/([^"]+\.js)"><\/script>/g)].map(m=>m[1]);
  for (const name of names) assert.ok(fs.existsSync(path.join(__dirname,'..',name)),name);
  assert.ok(names.indexOf('product.js') < names.indexOf('app.js'));
  assert.ok(names.indexOf('app.js') < names.indexOf('landing.js'));
});
