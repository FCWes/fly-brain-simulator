// scenarios.js — train / held-out scenario definitions for readout training.
// A scenario is a deterministic scene+state setup, run identically (paired
// seed) for the rule policy and for the readout. Held-out scenarios are
// NEVER used in training or fitting — only in the final evaluation and
// (their failure CLASSES only) to pick new train-scenario variants.
function setupCode(sc) {
  const mv = (sc.move || []).map(([type, x, y]) =>
    `{ const o=OBJS.find(q=>q.type==='${type}'); if(o){ o.x=${x}; o.y=${y}; } }`).join('\n');
  return `
  resetScene();
  OBJS = OBJS.filter(o=>o.type!=='spider'&&o.type!=='wasp');
  ${mv}
  ${sc.spider ? `mkObj('spider', ${sc.spider[0]}, ${sc.spider[1]});` : ''}
  fly.x=${sc.fly[0]}; fly.y=${sc.fly[1]}; fly.z=0; fly.h=${sc.fly[2] || 0};
  fly.speed=0; fly.vz=0; fly.bSpeed=0; fly.bVz=0; fly.dead=false;
  fly.hunger=${sc.hunger}; fly.water=${sc.water}; fly.health=100;
  fly.feedT=0; fly.drinkT=0; fly.satT=0; fly.drinkSat=0; fly.bleedT=0; fly.stuckT=0;
  fly.mem=newMemory();
  window.WX.temp=${sc.temp}; window.WX.tempT=${sc.temp};
  window.WX.rain=${sc.rain || 0}; window.WX.rainT=${sc.rain || 0};
  window.WX.wind=${sc.wind !== undefined ? sc.wind : 0.3}; window.WX.windT=${sc.wind !== undefined ? sc.wind : 0.3};
  window.WX.humid=${sc.humid !== undefined ? sc.humid : 0.5}; window.WX.humidT=${sc.humid !== undefined ? sc.humid : 0.5};
  window.WX.fog=0; window.WX.fogT=0;
  window.DAY.t=${sc.dayT !== undefined ? sc.dayT : 0.3}; window.DAY.cycle=false;
  EXP.on=false; if(typeof MAZE!=='undefined') MAZE.active=false;
  driveMode='auto';
  if(window.__FLYPERF) window.__FLYPERF.bumpSceneVersion();
  `;
}

const TRAIN = [
  { id: 'T1-hungry-near', kind: 'hungry', fly: [370, 520, 0], hunger: 30, water: 70, temp: 22 },
  { id: 'T2-thirsty-near', kind: 'thirsty', fly: [370, 520, 0], hunger: 70, water: 30, temp: 22 },
  { id: 'T3-hungry-far', kind: 'hungry', fly: [300, 850, 0], hunger: 25, water: 65, temp: 22, move: [['banana', 1450, 250], ['yeast', 1380, 320]] },
  { id: 'T4-thirsty-far', kind: 'thirsty', fly: [250, 200, 0], hunger: 65, water: 25, temp: 22, move: [['waterdrop', 1500, 900], ['cold', 1420, 950]] },
  { id: 'T5-mixed-far', kind: 'mixed', fly: [850, 525, 0], hunger: 30, water: 30, temp: 22, move: [['banana', 1400, 850], ['sugar', 1330, 800], ['waterdrop', 250, 250], ['cold', 320, 200]] },
  { id: 'T6-hungry-hot', kind: 'hungry', fly: [900, 300, 0], hunger: 30, water: 45, temp: 36 },
  { id: 'T7-thirsty-dusk', kind: 'thirsty', fly: [700, 700, 0], hunger: 65, water: 28, temp: 22, dayT: 0.78 },
  { id: 'T8-hungry-rain', kind: 'hungry', fly: [300, 500, 0], hunger: 30, water: 65, temp: 20, rain: 0.8, move: [['banana', 900, 500], ['yeast', 960, 560]] },
  { id: 'T9-threat-thirsty', kind: 'threat-thirsty', fly: [370, 520, 0], hunger: 65, water: 30, temp: 22, spider: [620, 520] },
  { id: 'T10-hungry-away', kind: 'hungry', fly: [500, 600, Math.PI], hunger: 28, water: 65, temp: 22 },
];

const HELDOUT = [
  { id: 'H1-hungry-mid', kind: 'hungry', fly: [1000, 800, 0], hunger: 32, water: 65, temp: 22 },
  { id: 'H2-thirsty-mid', kind: 'thirsty', fly: [1100, 250, 0], hunger: 65, water: 30, temp: 22 },
  { id: 'H3-mixed-opposite', kind: 'mixed', fly: [850, 525, 0], hunger: 35, water: 35, temp: 22, move: [['banana', 200, 200], ['yeast', 280, 260], ['waterdrop', 1500, 850], ['cold', 1430, 790]] },
  { id: 'H4-hungry-cold', kind: 'hungry', fly: [600, 200, 0], hunger: 30, water: 65, temp: 8 },
  { id: 'H5-thirsty-hotdry', kind: 'thirsty', fly: [800, 850, 0], hunger: 60, water: 26, temp: 38, humid: 0.15 },
  { id: 'H6-threat-hungry', kind: 'threat-hungry', fly: [500, 500, 0], hunger: 30, water: 65, temp: 22, spider: [820, 400] },
  { id: 'H7-hungry-night', kind: 'hungry', fly: [450, 550, 0], hunger: 30, water: 65, temp: 18, dayT: 0.97 },
  { id: 'H8-thirsty-rain', kind: 'thirsty', fly: [400, 700, 0], hunger: 65, water: 28, temp: 20, rain: 0.7, move: [['waterdrop', 1200, 300], ['cold', 1130, 360]] },
];

// Extra train-side variants used by the active-learning cycle: NEW instances
// of condition classes (never copies of held-out scenarios).
const EXTRA_POOL = [
  { id: 'X1-hungry-night2', kind: 'hungry', fly: [800, 300, 0], hunger: 27, water: 60, temp: 16, dayT: 0.95 },
  { id: 'X2-thirsty-hotdry2', kind: 'thirsty', fly: [350, 350, 0], hunger: 55, water: 24, temp: 37, humid: 0.2 },
  { id: 'X3-threat-hungry2', kind: 'threat-hungry', fly: [900, 600, 0], hunger: 26, water: 60, temp: 22, spider: [600, 650] },
  { id: 'X4-threat-thirsty2', kind: 'threat-thirsty', fly: [1000, 500, 0], hunger: 60, water: 27, temp: 22, spider: [760, 430] },
  { id: 'X5-hungry-rain2', kind: 'hungry', fly: [1200, 800, 0], hunger: 26, water: 60, temp: 19, rain: 0.65, move: [['banana', 500, 300], ['sugar', 560, 360]] },
  { id: 'X6-thirsty-rain2', kind: 'thirsty', fly: [900, 200, 0], hunger: 60, water: 25, temp: 19, rain: 0.6, move: [['waterdrop', 350, 800], ['cold', 420, 740]] },
  { id: 'X7-hungry-cold2', kind: 'hungry', fly: [1300, 600, 0], hunger: 27, water: 60, temp: 6 },
  { id: 'X8-mixed-far2', kind: 'mixed', fly: [200, 950, 0], hunger: 28, water: 28, temp: 24, move: [['banana', 1550, 150], ['waterdrop', 1500, 950], ['cold', 1560, 880]] },
  { id: 'X9-thirsty-dusk2', kind: 'thirsty', fly: [1250, 750, 0], hunger: 60, water: 27, temp: 21, dayT: 0.8 },
  { id: 'X10-hungry-hot2', kind: 'hungry', fly: [250, 150, 0], hunger: 27, water: 40, temp: 35 },
];

function successOf(sc, res) {
  const ate = res.meals >= 1, drank = res.drinks >= 1, unhurt = res.dHealth >= -10;
  switch (sc.kind) {
    case 'hungry': return ate;
    case 'thirsty': return drank;
    case 'mixed': return ate || drank;
    case 'threat-hungry': return ate && unhurt;
    case 'threat-thirsty': return drank && unhurt;
    default: return false;
  }
}
function seedOf(id) { let h = 2166136261; for (const c of id) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

module.exports = { TRAIN, HELDOUT, EXTRA_POOL, setupCode, successOf, seedOf };
