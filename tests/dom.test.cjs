const {test} = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');
const engine = fs.readFileSync(require.resolve('opencc-js'),'utf8');
const script = fs.readFileSync(path.join(__dirname,'../Taiwanify.user.js'),'utf8');
const bundled = fs.readFileSync(path.join(__dirname,'../dist/Taiwanify-2.3.0.user.js'),'utf8');
test('standalone metadata and complete license notices', () => {
    const header = bundled.split('// ==/UserScript==')[0];
    assert.match(header, /@license\s+MIT AND Apache-2\.0/);
    assert.doesNotMatch(header, /@require\s/);
    assert.match(bundled, /Copyright \(c\) 2026 hitenlxy/);
    for (const name of ['opencc-js-MIT.txt','opencc-js-THIRD_PARTY_LICENSES.md','opencc-data-Apache-2.0.txt']) {
        const notice = fs.readFileSync(path.join(__dirname, '../licenses', name), 'utf8');
        assert.ok(bundled.includes(notice.split('\n').map(line => '// ' + line).join('\n')), name);
    }
});
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
async function setup(html,mode='auto',standalone=false) {
    const dom = new JSDOM(html,{url:'https://example.com/',runScripts:'outside-only'});
    const w=dom.window;
    const menu=new Map();
    w.GM_getValue=()=>mode;
    w.GM_setValue=()=>{};
    w.GM_registerMenuCommand=(label,callback)=>menu.set(label,callback);
    w.alert=()=>{};
    if(!standalone) w.eval(engine);
    w.eval(standalone?bundled:script);
    await pause(1500);
    return {dom,w,doc:w.document,menu};
}
test('台灣科技用語與短句',async()=>{
    const {dom,doc}=await setup('<p>软件与服务器</p><p>下载客户端</p><p>设置</p><p>用户</p><p>什么</p>');
    assert.deepEqual([...doc.querySelectorAll('p')].map(x=>x.textContent),['軟體與伺服器','下載用戶端','設定','使用者','什麼']);
    dom.window.close();
});
test('頁面標題、混排、既有繁體、日韓文',async()=>{
    const {dom,doc}=await setup('<title>哔哩哔哩 (゜-゜)つロ 干杯~-bilibili</title><p>台灣繁體中文，简体测试</p><p lang="ja">日本語の動画</p><p lang="ko">한국어 汉字</p><p>台灣、皇后、乾杯</p>');
    assert.equal(doc.title,'嗶哩嗶哩 (゜-゜)つロ 乾杯~-bilibili');
    assert.deepEqual([...doc.querySelectorAll('p')].map(x=>x.textContent),['台灣繁體中文，簡體測試','日本語の動画','한국어 汉字','台灣、皇后、乾杯']);
    dom.window.close();
});
test('動態加入、文字変更、屬性更新',async()=>{
    const {dom,doc}=await setup('<p id="a">软件</p><div id="container"></div>');
    const a=doc.querySelector('#a');
    a.firstChild.data='网络服务器';
    const p=doc.createElement('p');p.textContent='视频评论';p.title='设置';
    doc.querySelector('#container').append(p);
    await pause(1500);
    assert.equal(a.textContent,'網路伺服器');
    assert.equal(p.textContent,'影片評論');
    assert.equal(p.title,'設定');
    p.setAttribute('aria-label','下载客户端');
    await pause(50);
    assert.equal(p.getAttribute('aria-label'),'下載用戶端');
    dom.window.close();
});
test('程式碼與使用者輸入保護，網址保護',async()=>{
    const {dom,doc}=await setup('<pre><span>软件</span></pre><div contenteditable="true"><span>网络</span></div><p translate="no"><span>设置</span></p><input value="用户" placeholder="请输入"><textarea>软件</textarea><p id="url">https://example.com/软件 软件</p>');
    assert.equal(doc.querySelector('pre').textContent,'软件');
    assert.equal(doc.querySelector('[contenteditable]').textContent,'网络');
    assert.equal(doc.querySelector('[translate=no]').textContent,'设置');
    assert.equal(doc.querySelector('input').value,'用户');
    assert.equal(doc.querySelector('input').placeholder,'請輸入');
    assert.equal(doc.querySelector('textarea').value,'软件');
    assert.equal(doc.querySelector('#url').textContent,'https://example.com/软件 軟體');
    const span=doc.createElement('span');span.textContent='用户';doc.querySelector('pre').append(span);
    await pause(50);assert.equal(span.textContent,'用户');
    dom.window.close();
});
test('停用模式、本頁強制轉換及後續動態轉換',async()=>{
    const {dom,doc,menu}=await setup('<p>软件</p>','off');
    assert.equal(doc.querySelector('p').textContent,'软件');
    menu.get('Taiwanify｜本頁強制轉換')();
    await pause(1500);assert.equal(doc.querySelector('p').textContent,'軟體');
    dom.window.close();
});
test('無外部 require 的獨立安裝檔',async()=>{
    const {dom,doc}=await setup('<p>数据库</p>','auto',true);
    assert.equal(doc.querySelector('p').textContent,'資料庫');
    dom.window.close();
});
