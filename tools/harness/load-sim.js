// load-sim.js — load the Fly Brain Explorer sim (block 4) headless in node.
// rAF is frozen; the harness drives stepSim(dt,t) directly. The sim's own
// code runs verbatim — only the browser surface is stubbed.
const fs = require('fs');
const vm = require('vm');

function mkCtx2d() {
  const grad = { addColorStop() {} };
  return new Proxy({}, {
    get(t, k) {
      if (k === 'measureText') return () => ({ width: 0 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => grad;
      if (k === 'getImageData') return () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 });
      if (k === 'canvas') return null;
      if (typeof k === 'string') return t[k] !== undefined ? t[k] : (() => {});
      return undefined;
    },
    set(t, k, v) { t[k] = v; return true; }
  });
}
function mkGL() {
  const base = {
    getShaderParameter: () => true, getProgramParameter: () => true,
    getError: () => 0, getParameter: () => 0, getExtension: () => null,
    getShaderInfoLog: () => '', getProgramInfoLog: () => '',
    getSupportedExtensions: () => [], checkFramebufferStatus: () => 36053,
    getAttribLocation: () => 0, getUniformLocation: () => ({}),
    createShader: () => ({}), createProgram: () => ({}),
    createBuffer: () => ({}), createTexture: () => ({}),
    createFramebuffer: () => ({}), createRenderbuffer: () => ({}),
    readPixels: () => {}, getContextAttributes: () => ({}),
  };
  return new Proxy(base, {
    get(t, k) { if (k in t) return t[k]; if (typeof k === 'string') return /[A-Z0-9_]/.test(k[0] || '') && k === k.toUpperCase() ? 0 : (() => {}); return undefined; },
    set(t, k, v) { t[k] = v; return true; }
  });
}
function mkEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), children: [], style: {}, dataset: {},
    value: '0', checked: false, disabled: false, textContent: '', innerHTML: '',
    width: 300, height: 150, clientWidth: 800, clientHeight: 520,
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
      toggle(c, f) { if (f === undefined) f = !this._s.has(c); f ? this._s.add(c) : this._s.delete(c); return f; },
      contains(c) { return this._s.has(c); } },
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { return c; }, insertBefore(c) { return c; },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, getAttribute() { return null; },
    removeAttribute() {}, click() {}, focus() {}, blur() {}, remove() {},
    querySelector() { return mkEl(); }, querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 520, right: 800, bottom: 520 }; },
    getContext(type) { return (type && String(type).includes('webgl')) ? mkGL() : mkCtx2d(); },
    toDataURL() { return ''; },
  };
  return el;
}

function loadSim(htmlPath, opts = {}) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const blocks = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const lsStore = opts.lsStore || {};
  const localStorage = {
    getItem: k => (k in lsStore ? lsStore[k] : null),
    setItem: (k, v) => { lsStore[k] = String(v); },
    removeItem: k => { delete lsStore[k]; },
  };
  const els = {};
  const documentStub = {
    getElementById: id => els[id] || (els[id] = mkEl()),
    createElement: t => mkEl(t),
    createTextNode: t => ({ nodeType: 3, textContent: t }),
    querySelector: () => mkEl(), querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
    body: mkEl('body'), documentElement: mkEl('html'), head: mkEl('head'),
    activeElement: null, hidden: false, title: '',
  };
  const W = {
    console, localStorage,
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    setTimeout, clearTimeout, setInterval, clearInterval,
    performance: { now: () => Date.now() },
    navigator: { userAgent: 'node-headless', hardwareConcurrency: 4 },
    location: { href: 'file:///fly.html', protocol: 'file:', search: '', hash: '' },
    devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800,
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    TextEncoder, TextDecoder, WebAssembly, URL, URLSearchParams, Blob,
    MutationObserver: class { observe() {} disconnect() {} },
    Image: class { constructor() { this.width = 0; this.height = 0; } },
    Worker: undefined, // forces the sim's sync fallbacks
    fetch: () => Promise.reject(new Error('no fetch headless')),
    alert() {}, confirm: () => true, prompt: () => '',
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    FLY_GLB: {}, // block 2 skipped (GLB models); primitive fallbacks must engage
  };
  W.window = W; W.self = W; W.globalThis = W;
  W.document = documentStub;
  const sandbox = Object.assign({}, W, {
    window: W, document: documentStub, localStorage,
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    location: W.location, URLSearchParams,
    TextEncoder, TextDecoder, WebAssembly, URL, Blob,
    atob: W.atob, btoa: W.btoa,
    requestAnimationFrame: W.requestAnimationFrame,
    navigator: W.navigator, performance: W.performance,
    MutationObserver: W.MutationObserver, Image: W.Image,
  });
  delete sandbox.globalThis; delete sandbox.self; // let the vm's own global rule, so UMD libs attach to it
  vm.createContext(sandbox);
  const run = (code, name) => vm.runInContext(code, sandbox, { filename: name });
  // Block 0 = THREE r128 (UMD). Block 1 = GLTFLoader. Block 4 = the sim.
  run(blocks[0], 'three.js');
  if (!sandbox.THREE && W.THREE) sandbox.THREE = W.THREE;
  try { run(blocks[1], 'gltfloader.js'); } catch (e) { if (opts.verbose) console.log('block1 err', e.message); }
  if (opts.preBlock4) run(opts.preBlock4, 'pre-block4.js');
  run(blocks[4], 'sim-block4.js');
  return { sandbox, W, lsStore, run };
}

module.exports = { loadSim };
