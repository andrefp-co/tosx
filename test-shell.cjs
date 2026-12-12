const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const elements = {};
function element(id) {
  assert.ok(html.includes('id="'+id+'"'),id);
  return elements[id] ??= Object.assign(new EventTarget(),{
    style:{},dataset:{},classList:{add(){},remove(){}},value:'',textContent:'',
    setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},focus(){}
  });
}
const data = new Map();
const ctx = {navigator,document:{getElementById:element}, window:new EventTarget(),
 CustomEvent, setTimeout:fn=>fn(), localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
 fetch:async path=>({json:async()=>JSON.parse(fs.readFileSync(path,'utf8'))})};
vm.runInNewContext(fs.readFileSync('main.js','utf8'),ctx);
const login=element('login-input'), input=element('terminal-input'), output=element('terminal-history');
function key(el,key){el.dispatchEvent(Object.assign(new Event('keydown'),{key}))}
async function run(cmd,expected){
 input.value=cmd;key(input,'Enter');
 await new Promise(resolve=>setImmediate(resolve));
 assert.ok(output.textContent.includes(expected),output.textContent)
}
(async()=>{
 assert.equal(element('boot-screen')['data-state'],'login');
 login.value='bad';key(login,'Enter');assert.match(element('login-status').textContent,/denied/);
 login.value='andrfp.co';key(login,'Enter');assert.equal(element('app-root').hidden,false);
 await run('help','List available commands');
 await run('projects open 1','Browser-based terminal OS SPA');
 await run('notes add test','added note #1');
 await run('notes edit 1 second','edited note');
 await run('notes','1: second');
 await run('notes del 1','deleted note');
 key(input,'ArrowUp');assert.equal(input.value,'notes del 1');
 key(input,'ArrowDown');assert.equal(input.value,'');
 input.value='pro';key(input,'Tab');assert.equal(input.value,'projects ');
 await run('clear','');await run('about','TOSX Terminal SPA');
 assert.ok(!output.textContent.includes('second'));
 await run('docs','github.com/andrefp-co/tosx');
 console.log('PASS');
})();
