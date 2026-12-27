// Oyuncu hareketi, çarpışma, kamera ve girdiler (klavye, fare, dokunma, oyun kolu).
import * as T from '../vendor/three.min.js';
import { clamp, lerp, damp, dampAngle, wrapAngle, smooth, dist2 } from './util.js';
import * as I from './island.js';

// ---------- durağan çarpışma dünyası ----------
export class World {
  constructor(cols, trunks) {
    let n = 0; for (const c of cols) n += c.length; const p = new Float32Array(n); let o = 0; for (const c of cols) { p.set(c, o); o += c.length; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); this.geo = g; this.bvh = new T.MeshBVH(g, { targetLeafSize: 8 }); this.tris = n / 9;
    this.grid = new Map(); for (const t of trunks) this.addTrunk(t); this.extra = []; this.ray = new T.Ray(); this.box = new T.Box3(); this.seg = new T.Line3(); this.a = new T.Vector3(); this.b = new T.Vector3(); this.d = new T.Vector3();
  }
  addTrunk(t) { const k = (Math.floor(t[0] / 8) + 100) * 1000 + Math.floor(t[1] / 8) + 100; (this.grid.get(k) || this.grid.set(k, []).get(k)).push(t); }
  near(x, z) { const out = [], i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const g = this.grid.get((i + a + 100) * 1000 + j + b + 100); if (g) out.push(...g); } return out; }
  // aşağı bakan ışın: y altındaki en yüksek zemin
  floor(x, z, y = 200) { const h = I.heightAt(x, z); this.ray.origin.set(x, y, z); this.ray.direction.set(0, -1, 0); const hit = this.bvh.raycastFirst(this.ray, T.DoubleSide); return hit && y - hit.distance > h ? y - hit.distance : h; }
  // kamera için: p'den d yönünde m uzaklığa kadar boşluk
  clear(p, d, m) { this.ray.origin.copy(p); this.ray.direction.copy(d); const hit = this.bvh.raycastFirst(this.ray, T.DoubleSide); let r = hit ? Math.min(m, hit.distance) : m; for (let i = 1; i <= 10; i++) { const t = r * i / 10; if (p.y + d.y * t < I.heightAt(p.x + d.x * t, p.z + d.z * t) + 0.25) { r = r * (i - 1) / 10; break; } } return r; }
  capsule(pos, r, h) { const s = this.seg, b = this.box, { a, b: c, d } = this; s.start.set(pos.x, pos.y + r, pos.z); s.end.set(pos.x, pos.y + h - r, pos.z); const x0 = s.start.x, y0 = s.start.y, z0 = s.start.z; b.makeEmpty(); b.expandByPoint(s.start); b.expandByPoint(s.end); b.min.addScalar(-r); b.max.addScalar(r); this.bvh.shapecast({ intersectsBounds: q => q.intersectsBox(b), intersectsTriangle: tri => { const dist = tri.closestPointToSegment(s, a, c); if (dist < r) { d.subVectors(c, a); const l = d.length(); if (l > 1e-6) { d.multiplyScalar((r - dist) / l); } else { tri.getNormal(d).multiplyScalar(r); } s.start.add(d); s.end.add(d); } } }); return this.d.set(s.start.x - x0, s.start.y - y0, s.start.z - z0); }
}

// ---------- girdi ----------
export class Input {
  constructor(el) {
    this.el = el; this.k = new Set(); this.mx = 0; this.my = 0; this.lookX = 0; this.lookY = 0; this.zoom = 0; this.jump = false; this.jumpHeld = false; this.act = false; this.run = false; this.on = true; this.touch = false; this.sens = 1; this.invert = false; this.locked = false; this.joy = null; this.lookId = null; this.pressed = new Set(); this.wantLock = true;
    const KEY = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' };
    addEventListener('keydown', e => { if (e.defaultPrevented || e.target.matches?.('input,textarea,select')) return; const c = KEY[e.code] || e.code; if (e.repeat) { if (c === 'Space') e.preventDefault(); return; } this.k.add(c); this.pressed.add(c); if (c === 'Space') { this.jump = true; if (this.on) e.preventDefault(); } this.onkey?.(c, e); });
    addEventListener('keyup', e => { this.k.delete(KEY[e.code] || e.code); }); addEventListener('blur', () => this.k.clear());
    let drag = null; el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; if (e.button === 2) { this.onkey?.('KeyQ', e); return; } drag = { x: e.clientX, y: e.clientY, m: 0 }; el.setPointerCapture?.(e.pointerId); if (this.on && this.wantLock && !this.locked) { try { const p = el.requestPointerLock?.(); p?.catch?.(() => { this.wantLock = false; }); } catch { this.wantLock = false; } } });
    el.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; if (this.locked) { this.lookX += e.movementX; this.lookY += e.movementY; } else if (drag) { this.lookX += (e.clientX - drag.x) * 1.4; this.lookY += (e.clientY - drag.y) * 1.4; drag.x = e.clientX; drag.y = e.clientY; } });
    addEventListener('pointerup', () => { drag = null; }); document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === el; }); document.addEventListener('pointerlockerror', () => { this.wantLock = false; });
    el.addEventListener('wheel', e => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault());
    // dokunma: sol yarı yürü, sağ yarı bak
    const T0 = new Map(); el.addEventListener('touchstart', e => { this.touch = true; this.ontouch?.(); for (const t of e.changedTouches) { const left = t.clientX < innerWidth * 0.45; if (left && !this.joy) { this.joy = { id: t.identifier, x: t.clientX, y: t.clientY, dx: 0, dy: 0 }; this.onjoy?.(this.joy); } else T0.set(t.identifier, { x: t.clientX, y: t.clientY }); } if (e.touches.length === 2 && !this.joy) { const [a, b] = e.touches; this.pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } e.preventDefault(); }, { passive: false });
    el.addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (this.joy && t.identifier === this.joy.id) { const R = 52; let dx = t.clientX - this.joy.x, dy = t.clientY - this.joy.y; const l = Math.hypot(dx, dy); if (l > R) { this.joy.x += dx * (1 - R / l); this.joy.y += dy * (1 - R / l); dx *= R / l; dy *= R / l; } this.joy.dx = dx / R; this.joy.dy = dy / R; this.onjoy?.(this.joy); } else { const q = T0.get(t.identifier); if (q) { this.lookX += (t.clientX - q.x) * 2.1; this.lookY += (t.clientY - q.y) * 2.1; q.x = t.clientX; q.y = t.clientY; } } } e.preventDefault(); }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (this.joy && t.identifier === this.joy.id) { this.joy = null; this.onjoy?.(null); } T0.delete(t.identifier); } }; el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
  }
  unlock() { if (this.locked) document.exitPointerLock?.(); }
  poll() {
    let x = 0, y = 0; const k = this.k; if (k.has('KeyW')) y += 1; if (k.has('KeyS')) y -= 1; if (k.has('KeyA')) x -= 1; if (k.has('KeyD')) x += 1; let run = k.has('ShiftLeft') || k.has('ShiftRight'); this.jumpHeld = k.has('Space') || !!this.btnJump;
    if (this.joy) { x += this.joy.dx; y -= this.joy.dy; if (Math.hypot(this.joy.dx, this.joy.dy) > 0.86) run = true; }
    const pads = navigator.getGamepads?.() || []; for (const g of pads) { if (!g) continue; const dz = v => (Math.abs(v) < 0.16 ? 0 : v); x += dz(g.axes[0] || 0); y -= dz(g.axes[1] || 0); this.lookX += dz(g.axes[2] || 0) * 16; this.lookY += dz(g.axes[3] || 0) * 11; const B = i => !!g.buttons[i]?.pressed; if (B(0) && !this.pA) { this.jump = true; this.onkey?.('PadA'); } if (B(0)) this.jumpHeld = true; if (B(2) && !this.pX) this.onkey?.('KeyE'); if (B(3) && !this.pY) this.onkey?.('KeyJ'); if (B(9) && !this.pS) this.onkey?.('Escape'); if (B(5) && !this.pR) this.onkey?.('KeyQ'); this.pR = B(5); if (B(7) || B(10)) run = true; this.pA = B(0); this.pX = B(2); this.pY = B(3); this.pS = B(9); break; }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mx = this.on ? x : 0; this.my = this.on ? y : 0; this.run = run; if (!this.on) { this.jump = false; this.jumpHeld = false; }
  }
  end() { this.jump = false; this.lookX = this.lookY = 0; this.zoom = 0; this.pressed.clear(); }
}

// ---------- oyuncu ----------
const RAD = 0.3, HEI = 1.62;
export class Player {
  constructor(person, world) { this.p = person; this.w = world; this.pos = new T.Vector3(person.x, person.y, person.z); this.v = new T.Vector3(); this.yaw = person.yaw; this.ground = true; this.air = 0; this.state = 'yer'; this.canGlide = false; this.glide = false; this.wasGround = true; this.stepD = 0; this.safe = this.pos.clone(); this.up = null; this.free = true; this.surface = 'tas'; this.speed = 0; }
  place(x, y, z, yaw) { (this.tasit || this.bis)?.birak(true); this.pos.set(x, y, z); this.v.set(0, 0, 0); if (yaw !== undefined) this.yaw = yaw; this.ground = true; this.glide = false; this.state = 'yer'; this.sync(0); }
  update(dt, inp, camYaw) {
    if (this.tasit) { this.tasit.step(dt, inp, this); return this.sync(dt); }
    const n = Math.max(1, Math.ceil(dt / (1 / 90))); for (let i = 0; i < n; i++) this.step(dt / n, inp, camYaw, i === 0); if (this.bis) { if (this.state === 'yuz') this.bis.birak(); else this.bis.takip(dt, this); } this.sync(dt);
  }
  step(dt, inp, camYaw, first) {
    const { pos, v } = this; let ix = 0, iy = 0; if (this.free) { ix = inp.mx; iy = inp.my; } const mag = Math.min(1, Math.hypot(ix, iy)); const s = Math.sin(camYaw), c = Math.cos(camYaw); // kamera ileri yönü: (-s,-c)
    let dx = -s * iy + c * ix, dz = -c * iy - s * ix; const l = Math.hypot(dx, dz); if (l > 1e-4) { dx /= l; dz /= l; }
    const th = I.heightAt(pos.x, pos.z); const lake = dist2(pos.x, pos.z, I.LAKE.x, I.LAKE.z) < (I.LAKE.r + 1) ** 2; const wl = lake ? I.LAKE.y : 0; const deep = wl - Math.max(th, -30); const swim = deep > 0.95 && pos.y < wl - 0.72 && !(this.floorY > wl - 0.9) && !this.ucus && !this.cekis;
    if (this.cekis) { v.copy(this.cekis); if (Math.hypot(v.x, v.z) > 1) this.yaw = dampAngle(this.yaw, Math.atan2(v.x, v.z), 14, dt); this.glide = false; }
    else if (this.ucus) { const cp = Math.cos(this.ucus.pitch), m = mag > 0.05 ? (inp.run ? 15 : 11) : 0, up = -Math.sin(this.ucus.pitch) * iy; v.x = damp(v.x, dx * cp * m, 3.4, dt); v.z = damp(v.z, dz * cp * m, 3.4, dt); v.y = damp(v.y, up * m + (inp.jumpHeld ? 5 : 0) + 0.35, 3.4, dt); if (mag > 0.05) this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 8, dt); this.glide = false; }
    else if (this.glide) {
      // süzülme: yön kameradan, burun aşağı hız kazanır
      const want = Math.atan2(-s, -c), tilt = clamp(iy, -1, 1); const turn = clamp(ix, -1, 1); this.yaw = dampAngle(this.yaw, want - turn * 0.5, 2.4, dt); const sp = lerp(10.4, 13.6, clamp(tilt)) * (tilt < 0 ? 1 + tilt * 0.36 : 1), sink = lerp(1.45, 2.1, clamp(tilt)) * (tilt < 0 ? 1 + tilt * 0.25 : 1);
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw); v.x = damp(v.x, fx * sp, 2.4, dt); v.z = damp(v.z, fz * sp, 2.4, dt); const lift = this.up ? this.up(pos) : 0; v.y = damp(v.y, -sink + lift, 3, dt); const lean = clamp(turn * 0.35 - wrapAngle(want - this.yaw) * 0.5, -0.5, 0.5); this.p.bank = damp(this.p.bank || 0, lean, 4, dt); this.glT += dt; if (first && inp.jump && this.glT > 1.4) { this.glide = false; this.drop = 0.3; }
    } else if (swim) {
      const sp = (inp.run ? 4.6 : 3) * mag; v.x = damp(v.x, dx * sp, 4, dt); v.z = damp(v.z, dz * sp, 4, dt); const ty = wl - 1.32 + Math.sin(this.p.t * 1.7) * 0.04; v.y = damp(v.y, (ty - pos.y) * 4, 6, dt); if (first && inp.jump && this.free) { v.y = 4.4; }
    } else {
      const sp = (inp.run ? 7.4 : 3.9) * mag * (this.slow || 1); const k = this.ground ? 13 : 3.2; if (this.bis) this.bis.sur(dt, mag, dx, dz, inp, this); else { v.x = damp(v.x, dx * sp, k, dt); v.z = damp(v.z, dz * sp, k, dt); } if (this.hop > 0) { this.hop -= dt; v.y = Math.max(0, v.y); } else v.y -= (this.tuy ? 11 : v.y > 0 && !inp.jumpHeld && !this.firla ? 30 : 21) * dt; if (v.y < 0) this.firla = false; v.y = Math.max(v.y, this.tuy ? -2.3 : -34);
      if (first && inp.jump && this.free) { if (this.ground || this.air < 0.12) { v.y = this.bis ? 5.2 : 8.1; this.ground = false; this.air = 0.13; this.jumped = true; this.onjump?.(); } else if (this.canGlide && !this.bis && !this.drop && pos.y - Math.max(th, wl) > 1.1) { this.glide = true; this.glT = 0; v.y = Math.max(v.y, -1); this.onglide?.(); } }
      if (mag > 0.05 && this.free && !this.bis) this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), this.ground ? 12 : 5, dt);
    }
    if (this.drop) this.drop = Math.max(0, this.drop - dt);
    pos.addScaledVector(v, dt); const was = this.ground; let gr = false;
    // yapılar
    const vy = v.y, d = this.w.capsule(pos, RAD, HEI); if (d.lengthSq() > 1e-9) { const up = d.y > Math.abs(dt * vy) * 0.2 && d.y > Math.hypot(d.x, d.z) * 0.55; pos.add(d); if (up && vy <= 0.5) { gr = true; if (v.y < 0) v.y = 0; } else { const l2 = d.length(); const nx = d.x / l2, ny = d.y / l2, nz = d.z / l2, dn = v.x * nx + v.y * ny + v.z * nz; if (dn < 0) { v.x -= nx * dn; v.y -= ny * dn; v.z -= nz * dn; } } this.onSolid = up;
      // alçak basamak: zıplamadan çıkılır (bank ve sedirler hariç)
      if (!up && was && mag > 0.05 && !swim && !this.glide && !(this.hop > 0)) { const f = this.w.floor(pos.x + dx * 0.38, pos.z + dz * 0.38, pos.y + 0.44); if (f > pos.y + 0.06 && f < pos.y + 0.39) { const q = this.tst ||= new T.Vector3(); q.set(pos.x + dx * 0.1, f + 0.03, pos.z + dz * 0.1); if (this.w.capsule(q, RAD, HEI).lengthSq() < 4e-4) { pos.y = f + 0.03; this.hop = 0.13; } } } } else this.onSolid = false;
    if (this.hop > 0) gr = true;
    // yürürken yapıdan yapıya inişte yere yapış
    if (!gr && v.y <= 0 && !swim && !this.glide && !this.ucus && !this.cekis) { const f = this.w.floor(pos.x, pos.z, pos.y + 0.4), e = pos.y - f; if (e < (was ? 0.42 : 0.07) && e > -0.4) { pos.y = f; gr = true; v.y = 0; this.onSolid = f > I.heightAt(pos.x, pos.z) + 0.02; } }
    const h = I.heightAt(pos.x, pos.z); if (pos.y <= h + 0.001) { pos.y = h; const nn = I.normalAt(pos.x, pos.z); if (nn[1] < 0.66 && !swim) { v.x += nn[0] * 26 * dt; v.z += nn[2] * 26 * dt; v.y = Math.min(v.y, -1); gr = nn[1] > 0.5; } else { gr = true; } if (v.y < 0) v.y = 0; this.onSolid = false; }
    this.floorY = gr ? pos.y : -99;
    // ağaç gövdeleri ve hareketli engeller
    for (const [x, z, r, y] of this.w.near(pos.x, pos.z)) { const q = dist2(pos.x, pos.z, x, z), R = r + RAD; if (q < R * R && pos.y < y + 4.5 && pos.y > y - 2) { const e = Math.sqrt(q) || 1e-3; pos.x = x + (pos.x - x) / e * R; pos.z = z + (pos.z - z) / e * R; } }
    for (const o of this.w.extra) { if (o.off) continue; const q = dist2(pos.x, pos.z, o.x, o.z), R = o.r + RAD; if (q < R * R && Math.abs(pos.y - o.y) < 1.8) { const e = Math.sqrt(q) || 1e-3; pos.x = o.x + (pos.x - o.x) / e * R; pos.z = o.z + (pos.z - o.z) / e * R; } }
    const far = Math.hypot(pos.x, pos.z); if (far > 455) { pos.x *= 455 / far; pos.z *= 455 / far; }
    if (this.glide && (gr || pos.y < wl - 0.6)) { this.glide = false; this.p.bank = 0; this.onland?.(Math.hypot(v.x, v.z)); }
    if (!gr) this.air += dt; else { if (!was && this.air > 0.3) this.onland?.(-vy); this.air = 0; this.jumped = false; if (first) { this.safeT = (this.safeT || 0) + dt; if (this.safeT > 1.5) { this.safe.copy(pos); this.safeT = 0; } } }
    this.ground = gr; this.state = this.glide ? 'sur' : swim ? 'yuz' : gr ? 'yer' : 'hava'; this.wl = wl; this.speed = Math.hypot(v.x, v.z);
    if (gr && this.speed > 0.5) { this.stepD += this.speed * dt; const L = this.speed > 5.5 ? 1.75 : 1.05; if (this.stepD > L) { this.stepD = 0; this.surface = this.bis ? 'bis' : this.onSolid ? 'tas' : I.maskAt(pos.x, pos.z, 1) > 0.4 ? 'tas' : I.maskAt(pos.x, pos.z, 0) > 0.4 ? 'toprak' : pos.y < 1.6 ? 'kum' : 'ot'; this.onstep?.(this.surface, this.speed); } }
  }
  sync(dt) { const p = this.p; p.x = this.pos.x; p.y = this.pos.y; p.z = this.pos.z; p.yaw = this.yaw; const sp = this.speed; if (this.bis) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), l = Math.sin(this.bis.lean) * 0.92; p.x += -s * 0.26 - c * l; p.z += -c * 0.26 + s * l; } if (this.hold) { p.pose = this.hold; p.gait = 0; return; } if (this.state === 'yer') { p.pose = this.carry ? 'tasi' : 'dur'; p.gait = sp < 0.25 ? 0 : clamp(sp / 5.2, 0.18, 1.5); } else if (this.state === 'yuz') { p.pose = 'yuz'; p.gait = clamp(sp / 3.4); } else if (this.state === 'sur') { p.pose = 'sur'; p.gait = 0; } else { p.pose = this.v.y > -2 ? 'zipla' : 'dus'; p.gait = 0; } void dt; }
}

// ---------- kamera ----------
export class Cam {
  constructor(cam, world) { this.c = cam; this.w = world; this.yaw = 0; this.pitch = 0.2; this.dist = 5.4; this.want = 5.4; this.pivot = new T.Vector3(); this.cur = 5.4; this.shot = null; this.k = 0; this.p0 = new T.Vector3(); this.l0 = new T.Vector3(); this.pos = new T.Vector3(); this.look = new T.Vector3(); this.d = new T.Vector3(); this.fov = 55; this.shake = 0; this.auto = 0; }
  // sahne çekimi: {pos, look, fov, speed}; null ile oyuna döner
  cut(shot, instant) { this.shot = shot; if (shot) { this.sp = shot.pos.clone?.() || shot.pos; } if (instant) this.k = shot ? 1 : 0; }
  update(dt, pl, inp) {
    const s = 0.0026 * inp.sens; if (inp.on || this.lookAlways) { this.yaw -= inp.lookX * s; this.pitch = clamp(this.pitch + inp.lookY * s * (inp.invert ? -1 : 1), -0.62, 1.32); if (inp.zoom) this.want = clamp(this.want * (1 + inp.zoom * 0.12), 2.1, 11); if (pl.state === 'sur') this.yaw -= inp.mx * 1.25 * dt; if (Math.abs(inp.lookX) + Math.abs(inp.lookY) > 0.5) this.auto = 0; else this.auto += dt; }
    // elle bakılmıyorsa kamera yavaşça yürüyüş yönüne döner
    if (this.follow !== false && pl.speed > 1.2 && this.auto > 1.1 && inp.on && pl.state !== 'sur') { const df = wrapAngle((pl.tasit ? pl.tasit.yaw : pl.yaw) + Math.PI - this.yaw); if (Math.abs(df) < 2.5) this.yaw += df * (1 - Math.exp(-(pl.tasit || pl.bis ? 1.3 : 0.75) * dt)) * smooth(1.2, 4, pl.speed); }
    const swim = pl.state === 'yuz', gl = pl.state === 'sur'; const py = (swim ? 1.62 : 1.46) * pl.p.scale; this.pivot.x = pl.pos.x; this.pivot.z = pl.pos.z; const ty = pl.pos.y + py; this.pivot.y = this.first === undefined ? ty : Math.abs(ty - this.pivot.y) > 4 ? ty : damp(this.pivot.y, ty, pl.ground ? 14 : 24, dt); this.first = 1;
    const cp = Math.cos(this.pitch), D = this.d.set(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp); const W = this.want * (gl || pl.tasit ? 1.45 : pl.bis ? 1.12 : 1); const free = this.w.clear(this.pivot, D, W + 0.3) - 0.28; const tgt = clamp(free, 0.7, W); this.cur = tgt < this.cur ? damp(this.cur, tgt, 26, dt) : damp(this.cur, tgt, 3.5, dt); const side = 0.32 * clamp((this.cur - 1) / 3);
    this.pos.copy(this.pivot).addScaledVector(D, this.cur); this.pos.x += Math.cos(this.yaw) * side; this.pos.z -= Math.sin(this.yaw) * side; const gy = I.heightAt(this.pos.x, this.pos.z) + 0.28; if (this.pos.y < gy) this.pos.y = gy; if (this.pos.y < 0.3) this.pos.y = Math.max(this.pos.y, 0.3); this.look.copy(this.pivot); this.look.x += Math.cos(this.yaw) * side; this.look.z -= Math.sin(this.yaw) * side; this.look.y += 0.12;
    let fov = gl ? 64 : 55 + 5 * smooth(5, 8, pl.speed); if (this.shot) { this.k = damp(this.k, 1, this.shot.speed || 3.2, dt); if (this.k > 0.999) this.k = 1; this.p0.copy(this.shot.pos); this.l0.copy(this.shot.look); this.sf = this.shot.fov || 42; } else { this.k = damp(this.k, 0, 4, dt); if (this.k < 0.001) this.k = 0; }
    if (this.k > 0) { const e = this.k * this.k * (3 - 2 * this.k); this.pos.lerp(this.p0, e); this.look.lerp(this.l0, e); fov = lerp(fov, this.sf, e); }
    const asp = this.c.aspect; if (asp < 0.8) fov = fov * lerp(1, 1.28, smooth(0.8, 0.45, asp)); this.fov = damp(this.fov, fov, 6, dt); if (Math.abs(this.c.fov - this.fov) > 0.01) { this.c.fov = this.fov; this.c.updateProjectionMatrix(); }
    this.c.position.copy(this.pos); if (this.shake > 0.001) { this.shake *= Math.exp(-6 * dt); this.c.position.x += (Math.random() - 0.5) * this.shake; this.c.position.y += (Math.random() - 0.5) * this.shake; } this.c.lookAt(this.look); this.c.updateMatrixWorld();
  }
}

// ---------- yaya ağı ----------
export class Nav {
  constructor(world) {
    this.n = []; const add = (x, z) => { for (let i = 0; i < this.n.length; i++) if (dist2(this.n[i].x, this.n[i].z, x, z) < 9) return i; this.n.push({ x, z, y: 0, e: [], w: 1 }); return this.n.length - 1; };
    const bad = (x, z) => { for (const id of ['meclis', 'okul', 'muze', 'onarim', 'pazar', 'sukut', 'gozlem', 'fener', 'orman', 'katipsiz', 'atolye', 'ruzgar', 'sifa', 'mahalle']) { const p = I.PLACES[id]; if (dist2(x, z, p.x, p.z) < (p.r * 0.62) ** 2) return true; } return false; };
    for (const p of I.WALK) { let last = -1; for (let i = 0; i < p.pts.length; i += 4) { const [x, z] = p.pts[i]; if (bad(x, z)) { last = -1; continue; } const k = add(x, z); this.n[k].w = Math.max(this.n[k].w, p.w); if (last >= 0 && last !== k && !this.n[k].e.includes(last)) { this.n[k].e.push(last); this.n[last].e.push(k); } last = k; } }
    const join = (a, b) => { const i = this.nearest(...a), j = this.nearest(...b); if (i !== j) { this.n[i].e.push(j); this.n[j].e.push(i); } }; this.n.forEach((q, i) => { q.i = i; }); join([0, 80], [22, 62]); join([0, 80], [-22, 62]); join([22, 62], [31, 42]); join([-22, 62], [-31, 42]);
    for (const q of this.n) q.y = world.floor(q.x, q.z, I.heightAt(q.x, q.z) + 3); this.n = this.n.map((q, i) => { q.i = i; return q; }); this.world = world;
  }
  nearest(x, z) { let b = 0, d = 1e9; for (const q of this.n) if (q.e.length) { const e = dist2(q.x, q.z, x, z); if (e < d) { d = e; b = q.i; } } return b; }
}
