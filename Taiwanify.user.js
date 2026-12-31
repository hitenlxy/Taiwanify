// ==UserScript==
// @name         Taiwanify｜台灣繁體中文智慧轉換
// @namespace    https://github.com/hitenlxy/Taiwanify
// @version      2.3.0
// @description  將網頁簡體中文轉換為台灣繁體及慣用詞，支援動態內容。
// @author       hitenlxy
// @license      MIT
// @match        http://*/*
// @match        https://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// @noframes
// @require      https://cdn.jsdelivr.net/npm/opencc-js@1.4.2/dist/umd/full.js#sha256-95b04abf136d9c28263773bb7d357eac80b7954d101efd23c4d09c737d3d379e
// ==/UserScript==

// The Taiwanify wrapper is MIT-licensed. OpenCC-JS and its dictionary data
// retain their separate MIT and Apache-2.0 licenses, respectively.
// Copyright (c) 2026 hitenlxy
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

(() => {
    'use strict';
    const engine = typeof OpenCC === 'object' ? OpenCC : globalThis.OpenCC;
    if (!engine?.Converter) {
        console.error('[Taiwanify] 無法初始化 OpenCC');
        return;
    }
    const convert = engine.Converter({ from: 'cn', to: 'twp' });
    const standard = engine.Converter({ from: 'cn', to: 't' });
    const simplified = engine.Converter({ from: 't', to: 'cn' });
    // 共用字不能單獨作為簡體證據，避免「台灣」「皇后」等誤判。
    const ambiguous = new Set('台后干里只面系斗松征余谷注舍周制采布伙着冲刮卡');
    const common = /屏幕|硬件|程序员|程序设计|鼠标|内存|客户端|干杯|并发|云计算|打印机|设置|评论|登录|用户|文件夹/;
    const replacements = [
        ['客戶端', '用戶端'], ['伺服端', '伺服器端'],
        ['併發', '並行處理'], ['日誌檔案', '記錄檔']
    ];
    const modes = ['auto', 'on', 'off'];
    const key = 'taiwanify.mode:' + location.hostname;
    let mode = GM_getValue(key, 'auto');
    if (!modes.includes(mode)) mode = 'auto';
    let active = mode !== 'off';
    let manual = false;
    let edits = 0;
    const letters = /\p{Script=Han}/u;
    const kanaHangul = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
    const urlOrHan = /(?:https?:\/\/|www\.)[^\s]+|\p{Script=Han}+/gu;
    const excluded = 'script,style,noscript,template,pre,code,kbd,samp,var,textarea,select,option,svg,math,canvas,iframe,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[translate="no"],.notranslate,.CodeMirror,.cm-editor,.monaco-editor';
    const attributes = ['title', 'alt', 'placeholder', 'aria-label'];
    let origins = new WeakMap();
    const seen = new Map();
    function evidence(ch) {
        if (ambiguous.has(ch)) return false;
        if (seen.has(ch)) return seen.get(ch);
        const result = standard(ch) !== ch && simplified(ch) === ch;
        if (seen.size > 8000) seen.clear();
        seen.set(ch, result);
        return result;
    }
    function transform(value, el) {
        if (!value || !letters.test(value)) return value;
        const lang = (el.closest('[lang]')?.getAttribute('lang') || '').toLowerCase();
        if (!manual && mode !== 'on' && /^(ja|ko)(-|$)/.test(lang)) return value;
        const zhSimplified = /^(zh|cmn)[-_](hans|cn|sg|my)([-_]|$)/.test(lang)
            || (!lang && /\.cn$/i.test(location.hostname));
        const explicit = manual || mode === 'on';
        const mixedScript = kanaHangul.test(value);
        return value.replace(urlOrHan, part => {
            if (!letters.test(part) || /^(https?:\/\/|www\.)/.test(part)) return part;
            const score = [...part].filter(evidence).length;
            if (!explicit && mixedScript && score < 2 && part !== '干杯') return part;
            if (!explicit && !zhSimplified && !score && !common.test(part)) return part;
            // 保留沒有簡體證據的既有繁體片段，即使其他部分含有簡體字。
            if (!explicit && !score && !common.test(part) && simplified(part) !== part) return part;
            let output = convert(part);
            for (const [from, to] of replacements) output = output.split(from).join(to);
            return output;
        });
    }
    function protectedNode(el) {
        return !el || !!el.closest(excluded);
    }
    function change(node, attr, value, element, write) {
        if (!value) return;
        let history = origins.get(node);
        if (!history) origins.set(node, history = new Map());
        if (history.get(attr) === value) return;
        const updated = transform(value, element);
        history.set(attr, updated);
        if (value !== updated) {
            write(updated);
            edits++;
        }
    }
    function visit(node) {
        if (!active || !node.isConnected) return;
        if (node.nodeType === Node.TEXT_NODE) {
            const parent = node.parentElement;
            if (!protectedNode(parent)) change(node, 'text', node.data, parent, v => { node.data = v; });
        } else if (node.nodeType === Node.ELEMENT_NODE && !protectedNode(node)) {
            for (const attr of attributes) {
                if (node.hasAttribute(attr)) change(node, attr, node.getAttribute(attr), node, v => node.setAttribute(attr, v));
            }
        }
    }
    // 以有限批次處理，避免長頁面或大量動態新增內容長時間阻塞。
    const queue = new Set();
    let timer = null;
    function request(node) {
        if (!active || !node || ![1, 3].includes(node.nodeType)) return;
        queue.add(node);
        if (timer === null) timer = setTimeout(drain, 16);
    }
    function drain() {
        timer = null;
        if (!active) { queue.clear(); return; }
        const deadline = performance.now() + 10;
        let count = 0;
        for (const node of queue) {
            queue.delete(node);
            const el = node.nodeType === 1 ? node : node.parentElement;
            if (!node.isConnected || protectedNode(el)) continue;
            visit(node);
            if (node.nodeType === 1) for (const child of node.childNodes) {
                if (child.nodeType === 1 || child.nodeType === 3) queue.add(child);
            }
            if (++count >= 350 || performance.now() >= deadline) break;
        }
        if (queue.size) timer = setTimeout(drain, 16);
    }
    const monitor = new MutationObserver(records => {
        for (const record of records) {
            if (record.type === 'childList') for (const node of record.addedNodes) request(node);
            else if (record.type === 'characterData') {
                if (origins.get(record.target)?.get('text') !== record.target.data) request(record.target);
            } else if (record.type === 'attributes' && !protectedNode(record.target)) {
                const attr = record.attributeName;
                if (origins.get(record.target)?.get(attr) !== record.target.getAttribute(attr)) visit(record.target);
            }
        }
    });
    function start() {
        active = true;
        monitor.observe(document.documentElement, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:attributes});
        request(document.documentElement);
    }
    function select(next) {
        if (next === mode) return;
        GM_setValue(key, next);
        location.reload();
    }
    GM_registerMenuCommand('Taiwanify｜自動轉換', () => select('auto'));
    GM_registerMenuCommand('Taiwanify｜強制轉換', () => select('on'));
    GM_registerMenuCommand('Taiwanify｜停用本站', () => select('off'));
    GM_registerMenuCommand('Taiwanify｜本頁強制轉換', () => {
        manual = true;
        // 重設處理記錄，讓未轉換的片段也能重新判斷。
        // 已轉換的繁體文字仍可能因強制模式而再調整用語。
        origins = new WeakMap();
        start();
    });
    GM_registerMenuCommand('Taiwanify｜診斷', () => {
        alert('Taiwanify 2.3.0\n網站：' + location.hostname + '\n模式：' + (manual ? '本頁強制' : mode) + '\n修改：' + edits + ' 處\n引擎：opencc-js 1.4.2\n自測：' + convert('软件与服务器'));
    });
    document.addEventListener('keydown', e => {
        if (e.ctrlKey && e.key === 'F8' && !e.altKey && !e.metaKey && !e.shiftKey && !e.repeat
            && !e.target.closest?.('input,textarea,select,[contenteditable],[role="textbox"]')) {
            e.preventDefault();
            select(modes[(modes.indexOf(mode) + 1) % modes.length]);
        }
    });
    if (active) start();
})();
