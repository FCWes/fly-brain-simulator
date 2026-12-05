// runner.js — shared headless machinery for readout training.
// Loads the sim once, engages the parity-proven WASM eye sampler (the sim's
// own kernel; JS fallback otherwise), stubs ONLY display painting
// (paintSenseColors writes render buffers senseCol/ACT/DISPCOL and nothing
// the sim logic reads), installs a seeded Math.random so the rule policy
// and the readout face identical randomness on the same scenario (paired
// comparison), and provides rollout().
const { loadSim } = require('./load-sim');
const { setupCode, seedOf } = require('./scenarios');

const SEEDED_RNG = `
  globalThis.__seedState = 1;
  Math.random = function(){ let a = globalThis.__seedState = (globalThis.__seedState + 0x6D2B79F5)|0;
    let t = Math.imul(a ^ (a>>>15), 1|a); t = (t + Math.imul(t ^ (t>>>7), 61|t)) ^ t;
    return ((t ^ (t>>>14))>>>0)/4294967296; };
`;
async function boot(htmlPath) {
  const S = loadSim(htmlPath, { preBlock4: SEEDED_RNG });
  const run = S.run;
  const api = S.W.__FLYPERF;
  if (api && api.instantiateSampler) { try { await api.instantiateSampler(); api.samplerReady = true; } catch (e) { /* JS fallback */ } }
  run(`
    paintSenseColors = function(){};
    globalThis.__samples = null;
    (function(){ const orig = autopilotFor;
      autopilotFor = function(f, dt, t, a4){
        let feats = null;
        if (globalThis.__samples && f === fly) { try { feats = brainFeatures(f); } catch(e) {} }
        const intent = orig(f, dt, t, a4);
        if (globalThis.__samples && feats) globalThis.__samples.push({
          x: feats, dir: intent ? intent.dir : null, effort: intent ? intent.effort : null,
          go: intent ? !!intent.go : false, feedT: f.feedT, drinkT: f.drinkT, h: f.h });
        return intent;
      };
    })();
    globalThis.__near = function(){ let m = 1e9; for (const o of OBJS){ if (NUTRITION[o.type] !== undefined || DRINK[o.type]){ const d = dGroundF(fly, o); if (d < m) m = d; } } return m; };
    globalThis.__rollout = function(dur){
      const dt = 1/30; let t = 0;
      const sH = fly.hunger, sW = fly.water, sHe = fly.health, sM = fly.mem.xp.meals, sD = fly.mem.xp.drinks;
      const startNear = __near(); let bestMin = startNear;
      while (t < dur){ stepSim(dt, t); t += dt; const n2 = __near(); if (n2 < bestMin) bestMin = n2; if (fly.dead) break; }
      const fit = (fly.mem.xp.meals - sM)*300 + (fly.mem.xp.drinks - sD)*300
        + ((fly.hunger + fly.water) - (sH + sW)) + (startNear - bestMin)*0.3 - (sHe - fly.health)*3;
      return { fit, meals: fly.mem.xp.meals - sM, drinks: fly.mem.xp.drinks - sD,
        dHunger: fly.hunger - sH, dWater: fly.water - sW, dHealth: fly.health - sHe,
        dead: fly.dead, bestNear: bestMin };
    };
  `);
  // Virgin-fly template: every scalar field of the untouched boot fly, so a
  // rollout can be reset to a bit-identical start (emotions, wet, pain,
  // sleep, groom state included — setup alone does not reset those).
  const virgin = JSON.parse(run(`(()=>{ const o={}; for (const k in fly){ const v=fly[k];
    if (typeof v==='number'||typeof v==='boolean'||typeof v==='string'||v===null) o[k]=v; }
    return JSON.stringify(o); })()`));
  const virginPain = run(`JSON.stringify(fly.pain||null)`);
  return { S, run, virgin, virginPain };
}

function rollout(run, sc, driver, weights, dur = 18, collect = false, virgin = null, virginPain = null) {
  if (virgin) {
    const sets = Object.entries(virgin).map(([k, v]) => `fly.${k}=${JSON.stringify(v)};`).join(' ');
    run(`${sets} if (${virginPain}) fly.pain = JSON.parse(${JSON.stringify(virginPain)});`);
  }
  run(setupCode(sc));
  run(`globalThis.__seedState = ${seedOf(sc.id)};`);
  if (driver === 'readout') {
    run(`BRAIN.w = new Float32Array(${JSON.stringify(weights)}); BRAIN.trained = true; brainSrc = 'readout';`);
  } else {
    run(`brainSrc = 'rules';`);
  }
  if (collect) run(`globalThis.__samples = [];`);
  const res = JSON.parse(run(`JSON.stringify(__rollout(${dur}))`));
  let samples = null;
  if (collect) { samples = JSON.parse(run(`JSON.stringify(globalThis.__samples)`)); run(`globalThis.__samples = null;`); }
  return { res, samples };
}

module.exports = { boot, rollout };
