/** Plays a scene over the game canvas: place, text, next, skip. It never touches the save. */
import { shotCamera } from './sequence.mjs';
import { streamPlanet } from './streaming.mjs';

export function createScenePlayer($, { settings }) {
  let shots = [], index = 0, time = 0, after = null, wasHidden = false;
  function show() {
    const shot = shots[index]; time = 0;
    $('scene-place').textContent = shot.place; $('scene-text').textContent = shot.text; $('scene-count').textContent = `${index + 1} / ${shots.length}`;
    $('scene-next').textContent = index + 1 < shots.length ? 'Suivant' : 'Terminer';
    for (const near of [shot, shots[index + 1]]) if (near) streamPlanet(near.state.planetId);
  }
  const player = {
    get active() { return shots.length > 0; },
    play(list, done) {
      if (!list.length) { done?.(); return; }
      shots = list; index = 0; after = done; wasHidden = $('game-screen').hidden;
      $('game-screen').hidden = false; $('menu').hidden = true; $('game-screen').dataset.scene = 'on'; $('scene').hidden = false; show(); $('scene-next').focus();
    },
    next() { if (!player.active) return; index++; if (index < shots.length) show(); else player.end(); },
    end() {
      if (!player.active) return;
      const done = after; shots = []; after = null; $('scene').hidden = true; delete $('game-screen').dataset.scene;
      if (wasHidden) { $('game-screen').hidden = true; $('menu').hidden = false; }
      done?.();
    },
    /** With reduced motion nothing moves on by itself. */
    frame(dt, renderer, options) {
      const shot = shots[index]; time += dt;
      renderer.render(shot.state, { ...options, shot: { x: shotCamera(shot, Math.min(time, shot.seconds), settings().motion), derail: shot.derail ? settings().motion ? 99 : time : null } });
      if (!settings().motion && time >= shot.seconds) player.next();
    },
  };
  $('scene-next').addEventListener('click', player.next); $('scene-skip').addEventListener('click', player.end);
  return player;
}
