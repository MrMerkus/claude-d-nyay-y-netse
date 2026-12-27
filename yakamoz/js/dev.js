import { createEngine } from './engine.js';
import * as I from './island.js';
const q = new URLSearchParams(location.search), t0 = performance.now();
const E = window.E = await createEngine(document.getElementById('c'), q.get('q') || 'yuksek', (p, s) => { if (q.get('v')) console.log('LOG', p, s, (performance.now() - t0) | 0); });
E.noAdapt = true; E.pxCap = 1; E.resize();
const inp = window.inp = { mx: 0, my: 0, run: false, jump: false, jumpHeld: false, lookX: 0, lookY: 0, zoom: 0, on: true, sens: 1 };
window.dev = { E, H: I.heightAt, free: true, step(dt, n = 1) { for (let i = 0; i < n; i++) { E.crowd.update(dt, E.pl); E.pl.update(dt, inp, E.cam.yaw); E.update(dt); E.bird.update(dt, E.pl, E.cam); inp.jump = false; if (!this.free) E.cam.update(dt, E.pl, inp); } }, view(t, c, sea = 0) { this.free = true; E.setTime(t); E.U.uSea.value = sea; E.camera.position.set(c[0], c[1], c[2]); E.camera.lookAt(c[3], c[4], c[5]); E.camera.updateMatrixWorld(); this.step(0.03, 3); E.render(); }, game(t) { this.free = false; if (t) E.setTime(t); this.step(0.033, 40); E.render(); } };
dev.step(0.03, 30); E.render(); console.log('LOG READY', (performance.now() - t0) | 0, 'tris', E.world.tris, JSON.stringify(E.renderer.info.render)); window.READY = 1;
