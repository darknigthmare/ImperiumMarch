import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/simulation.mjs';
import { dikeMotion, drawWorkGesture, panelJets } from '../src/dike-motion.mjs';

const dike = () => createGame({ missionId: 'MI06', walkerId: 'WK05', difficulty: 'story', seed: 3 });
test('the jets, the needle and the tremor say what the simulated pressure and fatigue say', () => {
  const s = dike(), { panel } = s.dike; assert.equal(dikeMotion(s).load, 0); assert.deepEqual(panelJets(panel, 0, false), []); assert.deepEqual(panelJets(panel, .3, false), []);
  s.dike.pressure = 92; const calm = dikeMotion(s); assert.equal(calm.load, .92); assert.equal(calm.warn, false); assert.equal(calm.shake, 0); assert.ok(panelJets(panel, .92, false).length > panelJets(panel, .45, false).length); assert.ok(panelJets(panel, .92, true).length > panelJets(panel, .92, false).length);
  panel.fatigue = 90; s.elapsed = 3.31; const tired = dikeMotion(s); assert.equal(tired.warn, true); assert.notEqual(tired.shake, 0); assert.deepEqual(dikeMotion(s), tired); assert.equal(dikeMotion(s, { reducedMotion: true }).shake, 0);
});
test('the wave follows the break, a resumed ruin is already settled, and nothing is written', () => {
  const s = dike(); dikeMotion(s); s.dike.panel.destroyed = true; s.elapsed = 1; assert.equal(dikeMotion(s).burst, 0); s.elapsed = 1.8; assert.ok(dikeMotion(s).burst > .4); assert.equal(dikeMotion(s).load, 0);
  const old = dike(); old.dike.panel.destroyed = true; const before = structuredClone(old); assert.equal(dikeMotion(old).burst, 1); assert.deepEqual(old, before);
});
test('water runs in the opened branch, the surface moves only while it climbs, the door lights for whoever arrives', () => {
  const s = dike(); assert.equal(dikeMotion(s).flow, 0); s.dike.valve.completed = true; s.campaign.circuit = 'diversion'; assert.equal(dikeMotion(s).flow, -1); s.campaign.circuit = 'imperial'; assert.equal(dikeMotion(s).flow, 1);
  s.elapsed += .1; s.dike.waterLevel += .01; assert.equal(dikeMotion(s).rising, true); assert.equal(dikeMotion(s).rising, true); s.elapsed += .1; assert.equal(dikeMotion(s).rising, false);
  assert.equal(dikeMotion(s).door, 0); Object.assign(s.dike.residents[0], { phase: 'evacuating', x: s.mission.dike.shelterX + 40 }); assert.ok(dikeMotion(s).door > .8);
});
test('only someone really at work holds a tool', () => {
  const s = dike(), man = s.dike.technicians[0], quiet = new Proxy({}, { get: () => () => {}, set: () => true }), m = dikeMotion(s); assert.equal(drawWorkGesture(quiet, s, man, m), false); man.phase = 'locking'; s.dike.panel.latchProgress = .3; assert.equal(drawWorkGesture(quiet, s, man, m), true); man.covering = true; assert.equal(drawWorkGesture(quiet, s, man, m), false);
});
