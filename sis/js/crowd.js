// Sokaktaki halk: yürüyenler, oturanlar, çalışanlar, oynayan çocuklar.
import * as I from './island.js';
import { MARKS } from './kit.js';
import { rng, TAU, damp, dampAngle, dist2, clamp } from './util.js';

export class Crowd {
  constructor(E) {
    this.E = E; this.r = rng(2126); this.walk = []; this.kids = []; this.still = []; const n = E.q.people, r = this.r, P = E.ppl, N = E.nav.n.filter(q => q.e.length);
    const town = N.filter(q => q.z > 20 && Math.abs(q.x) < 190); for (let i = 0; i < n; i++) { const q = (i % 4 ? town : N)[Math.floor(r() * (i % 4 ? town : N).length)]; const p = P.add({ ...P.random(), x: q.x, y: q.y, z: q.z, yaw: r() * TAU }); this.walk.push({ p, at: q.i, to: q.e[0], from: -1, sp: r.range(0.95, 1.45), off: r.range(-0.6, 0.6), wait: r() * 3, chat: 0 }); }
    const add = (o, x, z, yaw, pose, y) => { const wx = x, wz = z, wy = y ?? E.world.floor(wx, wz, I.heightAt(wx, wz) + 2.4); const p = P.add({ ...P.random(o), ...o, x: wx, y: wy, z: wz, yaw, pose }); this.still.push(p); E.world.extra.push({ x: wx, z: wz, y: wy, r: 0.3 }); return p; };
    const at = (id, dx, dz) => [I.PLACES[id].x + dx, I.PLACES[id].z + dz]; const few = n < 30;
    // kahve masaları
    for (const [x, z] of [[22, -9], [24.5, -4], [23, 14], [-24, 10]]) { if (few && x > 23) continue; for (let i = 0; i < 2; i++) { const a = i * 2.4 + x, [cx, cz] = at('meydan', x, z), px = cx + Math.cos(a) * 0.95, pz = cz + Math.sin(a) * 0.95; add({}, px, pz, Math.atan2(cx - px, cz - pz), 'otur', I.PLACES.meydan.h); } }
    for (const [x, z] of [[14.5, 11], [17.5, 15]]) { const [cx, cz] = at('pazar', x, z); for (let i = 0; i < 2; i++) { const a = i * 2.6 + z, px = cx + Math.cos(a) * 0.95, pz = cz + Math.sin(a) * 0.95; add({}, px, pz, Math.atan2(cx - px, cz - pz), 'otur', I.PLACES.pazar.h); } }
    // çınar altında saz çalan ve dinleyenler
    { const [cx, cz] = at('meydan', 17, 8.8); this.saz = add({ parts: ['kisa', 'biyik', 'kasket'], hair: '#c9c4bd', top: '#2f4858', accent: '#8d5c37', bottom: '#6b5b4b', skin: '#d79a72' }, cx - 2.95, cz + 0.9, -1.3, 'saz', I.PLACES.meydan.h); this.saz.seat = 0.5; for (const a of [2.35, 3.75]) add({}, cx + Math.cos(a) * 4.9, cz + Math.sin(a) * 4.9, Math.atan2(-Math.cos(a), -Math.sin(a)), a > 3 ? 'alkis' : 'yerde', I.PLACES.meydan.h); }
    // tezgâh sahipleri
    for (let i = 0; i < 6; i++) { const M = MARKS['tezgah' + i]; const p = add({ parts: [r.pick(['kisa', 'yemeni', 'kut', 'topuz']), 'onluk'], accent: r.pick(['#ffffff', '#1f7f86', '#d6407f']) }, M.p.x, M.p.z, M.ry, 'dur', I.PLACES.pazar.h); void p; if (i % 2 === 0) { const C = MARKS['musteri' + i]; add({}, C.p.x, C.p.z, C.ry, i ? 'bel' : 'konus', I.PLACES.pazar.h); } }
    // bahçede çalışanlar, iskelede balık tutanlar, sahilde uzananlar
    for (const [x, z, a, pose] of [[-16, 9, 1, 'egil'], [13, 16, 4, 'comel'], [-14, -2, 2.4, 'egil']]) { const [px, pz] = at('orman', x, z); add({ parts: ['hasir', 'kisa'], short: true }, px, pz, a, pose); } add({ parts: ['kasket', 'sakal', 'kisa'], hair: '#c9c4bd' }, 6.8, 288.5, 1.57, 'tut', 1.55); add({ kid: true, scale: 0.72 }, 6.9, 290, 1.57, 'dur', 1.55); if (!few) for (const [x, z, a] of [[-8.1, 6.6, 0], [7.9, 9.6, 0.2]]) { const [px, pz] = at('plaj', x, z); add({ short: true, bare: true, parts: [r.pick(['uzun', 'kisa']), 'gozluk'] }, px, pz, a, 'yerde'); }
    // tek boş tezgâh, sokak sohbetleri
    for (const [x, z] of [[62, 171.5], [150, 96], [-60, 74], [26, 218], [-120, 224]]) { if (few && x > 100) continue; const g = 2 + (r() < 0.4 ? 1 : 0); for (let i = 0; i < g; i++) { const a = i / g * TAU + r(); const px = x + Math.cos(a) * 0.72, pz = z + Math.sin(a) * 0.72; const p = add({}, px, pz, Math.atan2(x - px, z - pz), i ? 'dur' : 'konus'); p.chat = { t: r() * 4, k: i, g }; } }
    // koşan çocuklar
    for (const [id, dx, dz, R, m] of [['meydan', -4, 6, 7, 3], ['mahalle', 1, 4, 6, 3], ['okul', 0, 14, 6, 3], ['plaj', 2, 5, 7, 2]]) { const [x, z] = at(id, dx, dz), y = E.world.floor(x, z, I.heightAt(x, z) + 2); if (few && id === 'plaj') continue; for (let i = 0; i < m; i++) { const p = P.add({ ...P.random({ kid: true }), x: x + i, y, z, yaw: 0 }); this.kids.push({ p, x, z, y, R, a: i / m * TAU, s: r.range(0.55, 0.85), i, m }); } }
    this.t = 0;
  }
  // kimseyi görünmez yapmadan sahneyi durdurma/başlatma
  update(dt, pl) {
    this.t += dt; const nav = this.E.nav; const slow = this.still_ ? 0 : 1;
    for (const w of this.walk) {
      const p = w.p; if (!p.visible) continue; if (slow === 0) { p.gait = damp(p.gait, 0, 6, dt); p.pose = 'dur'; continue; } const near = dist2(p.x, p.z, pl.pos.x, pl.pos.z); if (w.wait > 0) { w.wait -= dt; p.gait = damp(p.gait, 0, 8, dt); if (near < 9) { p.lookAt = [pl.pos.x, pl.pos.y + 1.5, pl.pos.z]; } else p.lookAt = null; if (w.wait <= 0) p.lookAt = null; continue; }
      const A = nav.n[w.at], B = nav.n[w.to]; let dx = B.x - A.x, dz = B.z - A.z; const L = Math.hypot(dx, dz) || 1; const side = (w.off * (B.w - 0.7)) + 0.6; const tx = B.x - dz / L * side, tz = B.z + dx / L * side; dx = tx - p.x; dz = tz - p.z; const d = Math.hypot(dx, dz); if (d < 0.9) { const e = B.e.filter(q => q !== w.at); const nx = e.length ? e[Math.floor(Math.random() * e.length)] : w.at; w.at = w.to; w.to = nx; if (Math.random() < 0.035) w.wait = 1.5 + Math.random() * 4; continue; }
      // oyuncuya yol ver
      let ax = dx / d, az = dz / d; if (near < 3.4) { const q = Math.sqrt(near) || 0.1, ox = (p.x - pl.pos.x) / q, oz = (p.z - pl.pos.z) / q; if (ox * ax + oz * az < 0.2) { ax += ox * 0.9 - az * 0.5; az += oz * 0.9 + ax * 0.5; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l; } p.lookAt = [pl.pos.x, pl.pos.y + 1.5, pl.pos.z]; } else if (p.lookAt) p.lookAt = null; if (near < 1.1 && pl.speed < 0.5) { w.wait = 0.6; }
      p.x += ax * w.sp * dt; p.z += az * w.sp * dt; p.yaw = dampAngle(p.yaw, Math.atan2(ax, az), 6, dt); p.gait = damp(p.gait, w.sp / 4.4, 5, dt); const t = clamp(1 - d / L); const ty = A.y + (B.y - A.y) * t; const gy = I.heightAt(p.x, p.z); p.y = damp(p.y, Math.max(gy, Math.abs(ty - gy) < 0.35 ? gy : ty), 12, dt); p.pose = 'dur';
    }
    for (const k of this.kids) { const p = k.p; if (slow === 0) { p.gait = damp(p.gait, 0, 6, dt); p.pose = 'dur'; continue; } const ph = Math.sin(this.t * 0.23 + k.x); if (ph > 0.72) { p.gait = damp(p.gait, 0, 6, dt); p.pose = k.i % 2 ? 'sevin' : 'el'; p.yaw = dampAngle(p.yaw, Math.atan2(k.x - p.x, k.z - p.z), 4, dt); continue; } p.pose = 'dur'; k.a += dt * k.s * 0.62; const R = k.R * (0.72 + 0.28 * Math.sin(this.t * 0.6 + k.i * 2)); const tx = k.x + Math.cos(k.a) * R, tz = k.z + Math.sin(k.a * 1.0) * R * 0.8; const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); const sp = Math.min(3.9, d * 2.2); if (d > 0.05) { p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; p.yaw = dampAngle(p.yaw, Math.atan2(dx, dz), 9, dt); } p.gait = damp(p.gait, sp / 4, 6, dt); }
    for (const p of this.still) if (p.chat) { p.chat.t += dt; const turn = Math.floor(p.chat.t / 3.4) % p.chat.g; const mine = turn === p.chat.k; p.pose = mine ? 'konus' : 'dur'; if (mine && p.talk < 0.1) p.talk = 0.4; }
  }
}
