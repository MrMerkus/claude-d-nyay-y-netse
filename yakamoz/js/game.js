// Oyunun omurgası: durum, kayıt, etkileşim, konuşma sahneleri, saatin ilerleyişi.
import * as T from '../vendor/three.min.js';
import * as I from './island.js';
import { MARKS } from './kit.js';
import { KARARLAR } from './content/codex.js';
import { MEKTUPLAR, KEDI_SOZ, SOKAK, SOKAK_GECE, SOKAK_SIM, FISILTI } from './content/texts.js';
import { CAST } from './content/cast.js';
import { clamp, damp, dampAngle, lerp, smooth, wrapAngle, TAU, dist2 } from './util.js';

const KEY = 'yakamoz2126';
const S0 = () => ({ v: 2, ad: '', done: [], step: {}, harf: [], kedi: [], lev: [], soz: [], arsa: null, bitki: [], sepet: [], pay: 0, aski: 0, meslek: [], yildiz: null, dilek: '', mektup: '', oneri: '', onarim: null, oy: null, sonuc: null, konusma: [], yasa: '', bitti: false, sabah: false, kanat: false, gor: {}, look: { skin: '#e8b48f', hair: '#3f2d22', top: '#1f7f86', bottom: '#33475b', accent: '#d6407f', parts: ['kisa', 'canta'] }, pos: null, dk: 0 });
const SET0 = { kalite: null, ses: 0.9, muzik: 0.55, efekt: 0.8, sens: 1, ters: false, yazi: 1, hizli: false, takip: true, sesli: false };
const SAAT = [6.45, 7.35, 8.35, 9.4, 10.5, 11.6, 12.7, 13.8, 14.9, 15.9, 16.75, 17.45, 18.25];
export const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }, del(k) { try { localStorage.removeItem(k); } catch { /* yok */ } } };

export class Game {
  constructor(E, ui, au, inp) {
    Object.assign(this, { E, ui, au, inp }); this.S = S0(); this.set = { ...SET0, ...(store.get(KEY + '-ayar') || {}) }; this.acts = []; this.npc = {}; this.busy = 0; this.tasks = []; this.active = null; this.phase = 'menu'; this.v = new T.Vector3(); this.tmp = new T.Vector3(); this.tweens = []; this.hooks = []; this.scr = { x: 0, y: 0, z: 0 }; this.ui.done = new Set(); this.talkT = 4; this.mood = '';
  }
  // ---- kayıt ----
  saved() { const s = store.get(KEY); return s && s.v === 2 ? s : null; }
  load(s) { this.S = { ...S0(), ...s }; this.syncDone(); }
  fresh() { this.S = S0(); store.del(KEY); this.syncDone(); }
  save() { if (this.phase !== 'oyun') return; const p = this.E.pl.pos; if (this.E.pl.ground && !this.busy) this.S.pos = [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2), +this.E.pl.yaw.toFixed(2)]; this.S.aktif = this.active; this.S.hedef = this.gl || null; this.S.t = Date.now(); store.set(KEY, this.S); }
  saveSet() { store.set(KEY + '-ayar', this.set); }
  syncDone() { this.ui.done = new Set(this.S.done.map(id => KARARLAR.find(k => k.id === id)?.no)); this.E.mach.setPips(this.ui.done); this.E.stelae(this.ui.done); this.ui.clock(this.S.done.length, 6 + this.S.done.length); }
  isDone(id) { return this.S.done.includes(id); }
  step(id, v) { if (v !== undefined) { this.S.step[id] = v; this.save(); } return this.S.step[id] || 0; }
  hourFor(n) { return SAAT[clamp(n, 0, 12)]; }
  // ---- zamanlayıcılar ----
  tween(dur, fn, ease = t => t * t * (3 - 2 * t)) { return new Promise(r => this.tweens.push({ t: 0, dur, fn, ease, r })); }
  wait(s) { return this.tween(s, () => {}); }
  onframe(fn) { this.hooks.push(fn); return () => { const i = this.hooks.indexOf(fn); if (i >= 0) this.hooks.splice(i, 1); }; }
  // ---- etkileşim ----
  act(o) { const a = { r: 2.4, on: () => true, h: 1.2, ...o }; if (a.mark) { a.p = MARKS[a.mark].p.clone(); } this.acts.push(a); return a; }
  unact(id) { this.acts = this.acts.filter(a => a.id !== id); }
  M(n) { return MARKS[n]; }
  place(name, at, yaw, pose, y) { // kişiyi yerleştir
    const n = this.npc[name]; let x, z, ry; if (typeof at === 'string') { const m = MARKS[at]; x = m.p.x; z = m.p.z; ry = yaw ?? m.ry; y = y ?? m.p.y; } else { [x, z] = at; ry = yaw; } n.p.x = x; n.p.z = z; n.p.y = y ?? this.E.world.floor(x, z, I.heightAt(x, z) + 3); n.p.yaw = ry; n.home = ry; if (pose) { n.p.pose = pose; n.pose = pose; } n.ob.x = x; n.ob.z = z; n.ob.y = n.p.y; n.p.first = true; n.p.lookAt = null; return n;
  }
  cast(id, at, yaw, pose = 'dur', o = {}) {
    const c = CAST[id], p = this.E.ppl.add({ ...c.look, x: 0, y: 0, z: 0 }); p.seat = undefined; const ob = { x: 0, z: 0, y: 0, r: 0.34 }; this.E.world.extra.push(ob); const n = this.npc[id] = { id, c, p, ob, pose, ...o }; this.place(id, at, yaw, pose, o.y); if (o.sit !== undefined) { p.seat = o.sit; }
    if (o.talk) n.act = this.act({ id: 'k:' + id, npc: n, r: 2.7, label: () => `Konuş: ${c.ad}`, on: () => p.visible && !n.gone && (!o.on || o.on()), run: () => this.talk(id, o.talk) }); return n;
  }
  pos(n) { const p = typeof n === 'string' ? this.npc[n].p : n; return this.v.set(p.x, p.y, p.z); }
  // ---- sahne: girdi kapanır, kamera çekime geçer ----
  async talk(id, fn) { const n = this.npc[id]; await this.scene(async () => { this.frame(id); await fn(this, n); }); }
  async scene(fn, o = {}) {
    this.E.pl.bis?.birak(); this.busy++; this.focusNpc = null; this.inp.on = false; this.inp.unlock(); this.E.pl.free = false; this.ui.prompt(null); if (!o.hud) this.ui.show(false); this.ui.hush(); this.ui.toastOff(); this.ui.bubble(null); try { return await fn(); } finally { this.busy--; if (!this.busy) { this.E.cam.cut(null); this.E.pl.free = true; this.inp.on = !this.ui.stack.length; this.ui.show(true); for (const k in this.npc) { const n = this.npc[k]; n.p.lookAt = null; if (n.p.pose === 'konus') n.p.pose = n.pose; n.face = undefined; } this.E.bird.lookAt = null; this.save(); } }
  }
  // kişinin göz hizası: ayakta, oturarak ya da yerde
  headY(p) { return p.y + (1.55 + p.a[2]) * p.scale; }
  // kamerayla konu arasında kimse ya da ağaç var mı
  blocked(cam, look, skip) {
    const dx = look.x - cam.x, dz = look.z - cam.z, L = dx * dx + dz * dz || 1; let c = 0; const hit = (x, z, r, y0, y1) => { const u = clamp(((x - cam.x) * dx + (z - cam.z) * dz) / L, 0, 0.84), px = cam.x + dx * u - x, pz = cam.z + dz * u - z; if (px * px + pz * pz > r * r) return; const y = cam.y + (look.y - cam.y) * u; if (y > y0 && y < y1) c++; };
    for (const p of this.E.ppl.list) if (p.visible && p !== skip && dist2(p.x, p.z, look.x, look.z) < 36) hit(p.x, p.z, 0.5, p.y, p.y + 1.85 * p.scale); for (const [x, z, r, y] of this.E.world.near(look.x, look.z)) hit(x, z, r + 0.28, y - 1, y + 5); return c;
  }
  // konuya bakan en açık yönü seçer: f yönünün iki yanını dener
  aim(at, f, R, skip, side = 0.5, ups = [0.04, 0.24]) {
    const D = this.tmpD ||= new T.Vector3(); let best = null; const cy = this.E.cam.yaw; for (const a of [0.5, -0.5, 0.26, -0.26, 0.76, -0.76, 1.05, -1.05, 0, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5]) for (const up of ups) { D.set(Math.sin(f + a), up, Math.cos(f + a)).normalize(); const c = Math.min(R, this.E.world.clear(at, D, R + 0.2) - 0.14); if (c < 0.75) continue; const pos = at.clone().addScaledVector(D, c); const near = dist2(pos.x, pos.z, this.E.pl.pos.x, this.E.pl.pos.z) < 0.7 ? 0.7 : 0; const s = c / R - Math.abs(Math.abs(a) - side) * 0.24 - up * 0.4 - this.blocked(pos, at, skip) * 0.7 - near + (a > 0 ? 0.05 : 0) + Math.cos(f + a - cy) * 0.06; if (!best || s > best.s) best = { s, pos, dir: D.clone(), c }; }
    if (!best) { const dir = new T.Vector3(Math.sin(f), 0.1, Math.cos(f)).normalize(); best = { pos: at.clone().addScaledVector(dir, 0.9), dir, c: 0.9 }; } return best;
  }
  // konu ekranın solunda durur, konuşma kâğıdı sağda; dik ekranda konu üstte, kâğıt altta
  compose(b, at, { fov, dx, dy, speed = 3.4 }) {
    const asp = innerWidth / innerHeight, wide = asp > 1.15, tf = Math.tan(fov * Math.PI / 360) * (asp < 0.8 ? 1.2 : 1), off = wide ? dx * tf * asp * b.c : 0, look = new T.Vector3(at.x + b.dir.z * off, at.y - (wide ? dy : dy + 0.16) * tf * b.c, at.z - b.dir.x * off); this.E.cam.cut({ pos: b.pos, look, fov, speed, kus: true });
  }
  frame(id, o = {}) {
    const n = this.npc[id], q = n.p, pl = this.E.pl, sit = ['otur', 'saz', 'yerde'].includes(n.pose), sc = 0.5 + 0.5 * q.scale, at = new T.Vector3(q.x, this.headY(q), q.z), f = o.yaw ?? (sit ? q.yaw : Math.atan2(pl.pos.x - q.x, pl.pos.z - q.z)), b = this.aim(at, f, (o.r ?? 2.5) * sc, q, 0.5);
    this.compose(b, at, { fov: o.fov || clamp(2 * Math.atan(0.88 * sc / b.c) * 180 / Math.PI, 34, 62), dx: 0.42, dy: 0.36, speed: o.speed }); this.focusNpc = id; if (o.turn !== false && !pl.hold) { pl.yaw = Math.atan2(q.x - pl.pos.x, q.z - pl.pos.z); pl.sync(0); }
  }
  // eşya, levha, sergi: oyuncu önünü kapatmasın
  frameObj(p, { s = 1, yaw, r, dy = 0.12 } = {}) {
    const pl = this.E.pl, f = yaw ?? Math.atan2(pl.pos.x - p.x, pl.pos.z - p.z), at = new T.Vector3(p.x, p.y, p.z), b = this.aim(at, f, r ?? 1.3 + s * 1.9, null, yaw === undefined ? 0.95 : 0.35, [0.2, 0.36]); this.compose(b, at, { fov: 42, dx: 0.4, dy, speed: 3 }); this.focusNpc = null; pl.yaw = Math.atan2(p.x - pl.pos.x, p.z - pl.pos.z); pl.sync(0);
  }
  shot(pos, look, fov = 45, speed = 2.6) { const P = q => (q.isVector3 ? q.clone() : new T.Vector3(q[0], q[1], q[2])); this.E.cam.cut({ pos: P(pos), look: P(look), fov, speed }); this.focusNpc = null; }
  async say(id, t, secim, o = {}) {
    const n = this.npc[id], c = CAST[id]; if (n) { if (o.frame !== false && this.busy && this.focusNpc !== id) this.frame(id); const pl = this.E.pl.pos; const sit = ['otur', 'saz', 'yerde'].includes(n.pose); if (!sit) n.face = Math.atan2(pl.x - n.p.x, pl.z - n.p.z); n.p.lookAt = [pl.x, pl.y + 1.5, pl.z]; if (!sit && !o.still && t !== '…') n.p.pose = 'konus'; }
    this.speaker = n?.p; this.pitch = c.ses || 1; this.vk = null; const r = await this.ui.say({ kim: c.ad, rol: c.rol, renk: c.renk, t: this.T(t), secim: secim?.map(s => this.T(s)), sessiz: t === '…', ...o }); this.speaker = null; if (n && n.p.pose === 'konus') n.p.pose = n.pose; return r;
  }
  async kat(t, secim, o = {}) { this.speaker = null; this.vk = 'kus'; this.E.bird.talk = 1; this.speak(this.T(t)); const r = await this.ui.say({ kim: 'Kâtip', renk: '#0c3b44', t: this.T(t), secim: secim?.map(s => this.T(s)), ...o }); this.vk = null; this.E.bird.talk = 0; this.shut(); return r; }
  // Kâtip'in sesi: oyuncu isterse söylediklerini yüksek sesle de okur
  async voiceInit() { try { const t = await globalThis.claude?.use?.('tts'); if (!t) return; this.tts = t; t.onState(({ state, reason }) => { this.sp = state !== 'idle'; this.au.duck(this.sp ? 0.4 : 1); if (reason === 'not_granted' || reason === 'unavailable') this.tts = null; }); } catch { /* yok */ } }
  get sesli() { return !!(this.tts && this.set.sesli); }
  speak(t) { if (!this.sesli || !/\p{L}{2}/u.test(t)) return; this.tts.speak(t, { language: 'tr' }).catch(e => { if (e?.code === 'not_granted' || e?.code === 'unavailable') this.tts = null; }); }
  shut() { if (this.sp) this.tts?.stop?.().catch(() => {}); }
  T(t) { return t.replaceAll('{ad}', this.S.ad || 'misafir'); }
  fis(t, ms) { if (this.phase !== 'oyun' || this.silent || !this.E.bird.on) return; (this.fq ||= []).push([this.T(t), ms]); if (this.fq.length > 3) this.fq.shift(); }
  whispers(dt) { this.fw = Math.max(0, (this.fw || 0) - dt); if (!this.fq?.length || this.fw > 0 || this.busy || this.ui.stack.length || this.fot) return; const [t, ms] = this.fq.shift(); if (this.silent || !this.E.bird.on) return; this.fw = (ms || 2600 + t.length * 52) / 1000 + 0.5; this.ui.whisper(t, ms); if (this.sesli) this.speak(t); else for (let i = 0; i < 5; i++) setTimeout(() => this.au.voice(1, 'kus'), i * 85); }
  // soru menüsü: istediğin kadar sor, sonra bitir
  async hub(id, intro, list, bye, o = {}) {
    const key = 'h:' + (o.key || id), seen = new Set(this.S.gor[key] || []); let first = true; for (;;) { const ops = list.map(q => q[0]); const ai = this.ai?.ok && !o.noai; if (ai) ops.push('(Kendi sorunu yaz)'); ops.push(bye); const r = await (id === 'katip' ? this.kat(intro, ops, { gorulen: seen }) : this.say(id, first ? intro : o.again || 'Başka?', ops, { gorulen: seen })); first = false; if (r === ops.length - 1) return; if (ai && r === ops.length - 2) { await this.askFree(id); continue; } seen.add(r); this.S.gor[key] = [...seen]; const a = list[r][1]; if (typeof a === 'function') await a(); else for (const t of Array.isArray(a) ? a : [a]) { if (t.startsWith('K:')) await this.kat(t.slice(2)); else await (id === 'katip' ? this.kat(t) : this.say(id, t)); } }
  }
  async askFree(id) { const c = CAST[id]; const q = await this.ui.say({ kim: this.S.ad || 'Sen', renk: '#a62a69', t: `${c ? c.ad + '’e' : 'Kâtip’e'} ne sormak istersin?`, giris: { yer: 'Sorunu yaz', max: 240, dug: 'Sor' }, sessiz: true }); if (!q) return; const n = this.npc[id]; if (n) { n.p.pose = 'dur'; } this.ui.say({ kim: c?.ad || 'Kâtip', renk: c?.renk || '#0c3b44', t: '…', sessiz: true }); const a = await this.ai.ask(q, id); this.ui.closeSay(); for (const part of a.split(/\n{2,}/).slice(0, 4)) await (id === 'katip' ? this.kat(part) : this.say(id, part)); }
  // ---- hedef satırı ----
  goal(t) { const n = this.S.done.length; if (t !== undefined) this.gl = t; const s = this.gl || (this.S.bitti ? 'On iki saat bitti. Ada senin.' : n >= 11 ? 'Meclis seni bekliyor' : `Bir durak seç. ${n} saat geçti, ${12 - n} saat var.`); this.ui.goal(this.where || 'Yakamoz', s); }
  // ---- durağın bitişi ----
  async complete(id, o = {}) {
    const k = KARARLAR.find(q => q.id === id); if (this.isDone(id)) return; this.S.done.push(id); this.S.soz.push(id); this.active = null; const p = this.E.pl.pos; this.au.sfx('zafer'); this.E.fx.burst(this.tmp.set(p.x, p.y + 2.2, p.z), 46, ['#ffd27a', '#ff8fc4', '#9fe6e0', '#ffffff'], { sp: 3.4, up: 2.6, life: 1.7, size: 0.13, grav: 2.2 }); if (o.card !== false) { await this.wait(0.7); this.au.sfx('ac'); await this.ui.card(k); } this.syncDone(); this.gl = null; this.goal(); this.save(); this.ui.b.defter.append(Object.assign(document.createElement('i'), { className: 'yeni' })); await this.passHour(this.S.done.length, o); this.afterHour(id);
  }
  async passHour(n, o = {}) { const from = this.E.hour, to = this.hourFor(n); if (to <= from) return; const nm = String(6 + n).padStart(2, '0') + ':00'; if (!o.quiet) { this.ui.toast(nm, `${n}. saat bitti`); for (let i = 0; i < Math.min(3, n); i++) this.au.sfx('can', { d: i * 1.1, v: 0.6 }); } this.lapse = 1; await this.tween(o.fast ? 2.5 : 6.5, t => { this.E.setTime(lerp(from, to, t)); }); this.lapse = 0; }
  afterHour(id) {
    const n = this.S.done.length; const L = { 1: 'Bir saat bitti. Kuledeki ışığı gördün mü? İstediğin yerden devam et, sıra önemli değil.', 2: 'Yol uzun gelirse kenardaki bisikleti al. Kimsenin değil, herkesin.', 3: 'Üç saat. İnsanlar sana selam vermeye başladı, fark ettin mi?', 4: 'Deniz çağırırsa iskelenin yanında sandal var. Yelkeni de var, beklemesi bile güzel.', 5: 'Yolda mektup görürsen al. Yüz yılı onlardan daha iyi anlatan yok.', 6: 'Yarı yol. İtirazların birikti mi? Biriksin. Akşam lazım olacak.', 8: 'Sekiz saat. Bana en çok neyi sormak isterdin? Üstteki uçak simgesinden sorabilirsin.', 10: 'İki durak kaldı. Akşamki önergeyi Deniz yazdı. Onu sevmeni beklemiyorum, ama dinle.' }[n]; if (L) setTimeout(() => this.fis(L), 1200); if (n === 11) setTimeout(() => this.fis('Güneş alçalıyor. Meclis toplanıyor, kubbeye gidelim.'), 1200); void id;
  }
  // ---- çevre: mektuplar, kediler, sokak sözleri ----
  letters() {
    const E = this.E, g = new T.PlaneGeometry(0.5, 0.36), c = document.createElement('canvas'); c.width = 128; c.height = 92; const x = c.getContext('2d'); x.fillStyle = '#fbf6ea'; x.fillRect(0, 0, 128, 92); x.strokeStyle = '#c9b48c'; x.lineWidth = 3; x.strokeRect(2, 2, 124, 88); x.beginPath(); x.moveTo(2, 2); x.lineTo(64, 52); x.lineTo(126, 2); x.stroke(); x.fillStyle = '#c2387f'; x.beginPath(); x.arc(64, 52, 11, 0, TAU); x.fill(); const m = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), side: T.DoubleSide, fog: false }); m.map.colorSpace = T.SRGBColorSpace;
    this.L = MEKTUPLAR.map((o, i) => { let px, pz, y; if (o.at[0] === 'iskele') { px = o.at[1]; pz = o.at[2]; } else { const P = I.PLACES[o.at[0]]; px = P.x + o.at[1]; pz = P.z + o.at[2]; } y = E.world.floor(px, pz, I.heightAt(px, pz) + 2.6) + 0.85; const q = new T.Mesh(g, m); q.position.set(px, y, pz); q.visible = !this.S.harf.includes(i); E.scene.add(q); this.act({ id: 'harf' + i, p: q.position, r: 2.3, label: () => 'Mektubu aç', on: () => q.visible, run: () => this.letter(i, q) }); return { q, y, i }; });
  }
  async letter(i, q) { const o = MEKTUPLAR[i]; q.visible = false; this.au.sfx('ac'); this.E.fx.burst(q.position, 14, ['#ffe2a6', '#fff'], { sp: 1.4, up: 0.8, size: 0.08 }); this.S.harf.push(i); this.save(); await this.ui.mektup(o); const n = this.S.harf.length; if (n === MEKTUPLAR.length) this.ui.toast('Yüzyılın mektupları', 'Hepsini buldun'); else this.ui.toast(`${n} / ${MEKTUPLAR.length} mektup`, '', 1900, true); }
  cats() { for (const c of this.E.cats.list) this.act({ id: 'kedi:' + c.id, p: c.g.position, h: 0.7, r: 1.9, label: () => (this.S.kedi.includes(c.id) ? `Sev: ${c.ad}` : 'Kediyi sev'), run: async () => { c.purr = 3; this.au.sfx('kedi'); setTimeout(() => this.au.sfx('mir'), 350); this.E.fx.burst(this.tmp.copy(c.g.position).setY(c.g.position.y + 0.55), 7, ['#ff8fc4', '#ffc2dd'], { sp: 0.7, up: 0.7, size: 0.1, life: 1.3 }); const p = this.E.pl; p.hold = 'comel'; p.yaw = Math.atan2(c.g.position.x - p.pos.x, c.g.position.z - p.pos.z); p.free = false; if (!this.S.kedi.includes(c.id)) { this.S.kedi.push(c.id); this.ui.toast(c.ad, KEDI_SOZ[c.id], 4600); if (this.S.kedi.length === 9) setTimeout(() => this.ui.toast('Kedi Kabinesi tamam', 'Adayı asıl yönetenlerle tanıştın', 4200), 5000); this.save(); } await this.wait(1.7); p.hold = null; p.free = !this.busy; } }); }
  chatter(dt) {
    this.talkT -= dt; const C = this.E.crowd, pl = this.E.pl.pos; if (this.bub) { this.bub.t -= dt; const p = this.bub.p; const v = this.v.set(p.x, p.y + 1.95 * p.scale, p.z); if (this.bub.t < 0 || dist2(p.x, p.z, pl.x, pl.z) > 80 || this.busy) { this.bub = null; this.ui.bubble(null); } else { this.proj(v); if (this.scr.z < 1) this.ui.bubble(this.bub.txt, this.scr.x, this.scr.y); else this.ui.bubble(null); } }
    if (this.talkT > 0 || this.busy || this.bub || this.ui.stack.length) return; this.talkT = 1.2; let b = null, bd = 16; for (const w of C.walk) { const p = w.p; if (!p.visible) continue; const d = dist2(p.x, p.z, pl.x, pl.z); if (d < bd && Math.abs(p.y - pl.y) < 2) { bd = d; b = p; } } if (!b) return; const src = this.sim ? SOKAK_SIM : this.E.U.uNight.value > 0.8 ? SOKAK_GECE : SOKAK; this.si = ((this.si ?? Math.floor(Math.random() * 30)) + 1 + Math.floor(Math.random() * 3)); const txt = src[this.si % src.length]; this.bub = { p: b, txt, t: 2.4 + txt.length * 0.055 }; b.talk = 1.6; b.lookAt = [pl.x, pl.y + 1.5, pl.z]; this.talkT = 7 + Math.random() * 6; for (let i = 0; i < 7; i++) setTimeout(() => this.au.voice(b.scale < 0.85 ? 1.9 : 0.8 + (b.id % 7) * 0.12), i * 80);
  }
  proj(v) { const c = this.E.camera; this.tmp.copy(v).project(c); this.scr.x = (this.tmp.x * 0.5 + 0.5) * innerWidth; this.scr.y = (-this.tmp.y * 0.5 + 0.5) * innerHeight; this.scr.z = this.tmp.z; return this.scr; }
  tags() {
    const pl = this.E.pl.pos, show = !this.busy && !this.sim && this.phase === 'oyun' && !this.S.bitti && !this.finale, L = [], W = innerWidth, H = innerHeight; for (const k of KARARLAR) { const P = I.PLACES[k.id]; if (!show || this.isDone(k.id) || this.active === k.id) { this.ui.label(k.id, null); continue; } const d = Math.hypot(P.x - pl.x, P.z - pl.z), hy = { meclis: 21, fener: 30, gozlem: 13, sifa: 17, pazar: 9, okul: 9, atolye: 8, ruzgar: 11 }[k.id] || 7; if (d >= P.r + 3) this.proj(this.v.set(P.x, P.h + hy, P.z)); if (d < P.r + 3 || this.scr.z > 1 || this.scr.x < -40 || this.scr.x > W + 40 || this.scr.y < 40 || this.scr.y > H) { this.ui.label(k.id, null); continue; } L.push({ k, d, x: this.scr.x, y: this.scr.y }); }
    // yakındaki önce yer kapar, çakışan uzaklar yalnız iğne olur
    L.sort((a, b) => a.d - b.d); const box = []; for (const o of L) { const w = o.k.yer.length * 4.4 + 8, R = [o.x - w, o.y - 82, o.x + w, o.y], pin = [o.x - 17, o.y - 82, o.x + 17, o.y - 40], hit = q => box.some(b => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]); const hud = o.y - 78 < 74 && (o.x - w < Math.min(330, W * 0.5) || o.x + w > W - (W < 760 ? 210 : 290)); if (hud || hit(pin)) { this.ui.label(o.k.id, null); continue; } const yalin = hit(R); box.push(yalin ? pin : R); this.ui.label(o.k.id, { no: o.k.no, ad: o.k.yer, m: Math.round(o.d) + ' m', x: o.x, y: o.y, a: clamp(1.15 - o.d / 520, 0.45, 1) * (this.ui.tOn ? 0.25 : 1), yalin }); }
  }
  // en yakın etkileşim
  nearest() { const pl = this.E.pl.pos, c = this.E.cam; let b = null, bs = 1e9; const fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), px = Math.sin(this.E.pl.yaw), pz = Math.cos(this.E.pl.yaw); for (const a of this.acts) { if (!a.on()) continue; let x, y, z; if (a.npc) { x = a.npc.p.x; y = a.npc.p.y; z = a.npc.p.z; } else { const p = typeof a.p === 'function' ? a.p() : a.p; x = p.x; y = p.y - (a.h || 0); z = p.z; } const dx = x - pl.x, dz = z - pl.z, d = Math.hypot(dx, dz); if (d > a.r || Math.abs(y - pl.y) > (a.dy || 2.1)) continue; const l = d || 1, f = (dx * fx + dz * fz) / l * 0.5 + (dx * px + dz * pz) / l * 0.5; const s = d - f * 0.9 - (a.pri || 0); if (s < bs) { bs = s; b = a; } } return b; }
  use() { if (this.busy || this.ui.stack.length || this.phase !== 'oyun' || !this.cur) return; const a = this.cur; if (!a.on()) return; this.cur = null; this.ui.prompt(null); this.au.sfx('tik'); Promise.resolve(a.run(a)).catch(e => { console.error(e); }); }
  // yer adı ve ilk varış fısıltısı
  region() { const p = this.E.pl.pos; let w = null; for (const id of I.IDS) { const P = I.PLACES[id]; if (id !== 'gol' && dist2(p.x, p.z, P.x, P.z) < (P.r + 4) ** 2 && Math.abs(p.y - P.h) < 24) { w = id; break; } } if (w === this.reg) return; this.reg = w; if (w) { this.where = I.PLACES[w].ad; this.goal(); if (!this.S.gor['y:' + w]) { this.S.gor['y:' + w] = 1; if (!this.busy && !this.sim) { this.ui.toast(I.PLACES[w].ad, KARARLAR.find(k => k.id === w) ? `${KARARLAR.find(k => k.id === w).no}. saat` : ''); if (FISILTI[w] && !this.finale && !this.S.bitti) setTimeout(() => { if (this.reg === w && !this.busy) this.fis(FISILTI[w]); }, 1500); } } } this.onregion?.(w); }
  update(dt) {
    for (let i = this.tweens.length - 1; i >= 0; i--) { const t = this.tweens[i]; t.t += dt; const k = Math.min(1, t.t / t.dur); t.fn(t.ease(k), k); if (k >= 1) { this.tweens.splice(i, 1); t.r(); } }
    for (const h of [...this.hooks]) h(dt); for (const k in this.npc) { const n = this.npc[k]; if (n.face !== undefined) n.p.yaw = dampAngle(n.p.yaw, n.face, 7, dt); else if (!n.free) n.p.yaw = dampAngle(n.p.yaw, n.home, 3, dt); n.ob.off = !n.p.visible || n.gone; if (!n.free) { n.ob.x = n.p.x; n.ob.z = n.p.z; n.ob.y = n.p.y; } if (!this.busy && n.p.visible && n.pose !== 'yerde') { const d = dist2(n.p.x, n.p.z, this.E.pl.pos.x, this.E.pl.pos.z); n.p.lookAt = d < 26 ? [this.E.pl.pos.x, this.E.pl.pos.y + 1.5, this.E.pl.pos.z] : null; } }
    { const c = this.E.camera.position, p = this.E.pl.pos, k = this.E.cam.shot ? 0.95 : 0.55; this.E.ppl.show(this.E.me, !this.ghost && !(dist2(c.x, c.z, p.x, p.z) < k * k && c.y > p.y - 0.2 && c.y < p.y + 2.2)); }
    if (this.speaker) this.speaker.talk = this.typing ? 0.2 : 0; if (this.typing && !(this.vk === 'kus' && this.sesli)) this.au.voice(this.pitch || 1, this.vk); if (this.phase !== 'oyun') return; this.region(); this.whispers(dt); this.tags(); this.chatter(dt); if (this.L) for (const l of this.L) if (l.q.visible) { l.q.rotation.y += dt * 1.1; l.q.position.y = l.y + Math.sin(this.E.time * 1.6 + l.i) * 0.08; if (Math.random() < dt * 0.8 && dist2(l.q.position.x, l.q.position.z, this.E.pl.pos.x, this.E.pl.pos.z) < 3600) this.E.fx.spawn(l.q.position.x + (Math.random() - 0.5) * 0.6, l.y - 0.2, l.q.position.z + (Math.random() - 0.5) * 0.6, 0, 0.35, 0, '#ffd98a', 0.06, 1.3); }
    if (!this.busy && !this.ui.stack.length) { this.cur = this.nearest(); this.ui.prompt(this.cur ? (typeof this.cur.label === 'function' ? this.cur.label() : this.cur.label) : null); } this.svT = (this.svT || 0) + dt; this.S.dk += dt / 60; if (this.svT > 12) { this.svT = 0; this.save(); }
  }
  // ortam sesi ve müzik ruh hâli
  ambience() { const E = this.E, p = E.pl.pos, h = I.heightAt(p.x, p.z), n = E.U.uNight.value; let sea = 0; for (const [dx, dz] of [[0, 0], [22, 0], [-22, 0], [0, 22], [0, -22]]) sea = Math.max(sea, I.heightAt(p.x + dx, p.z + dz) < 0.4 ? 1 - Math.hypot(dx, dz) / 60 : 0); sea = Math.max(sea, clamp(1 - Math.max(0, h) / 40) * 0.3); let st = 0; for (let i = 0; i < I.STREAMPTS.length; i += 4) { const s = I.STREAMPTS[i]; const d = Math.hypot(s[0] - p.x, s[2] - p.z); if (d < 26) st = Math.max(st, 1 - d / 26); } const gl = E.pl.state === 'sur'; const tw = (id, r) => clamp(1.3 - Math.hypot(p.x - I.PLACES[id].x, p.z - I.PLACES[id].z) / r); return { deniz: sea * (p.y < 40 ? 1 : 0.4), ruzgar: gl ? 1 : clamp((p.y - 22) / 70) * 0.75 + 0.08, dere: st, kalabalik: this.sim ? 0 : Math.max(tw('meydan', 44), tw('pazar', 36), tw('meclis', 40)) * (1 - n * 0.6), yesil: this.sim ? 0 : clamp(0.35 + h / 60) * (this.silent ? 0.5 : 1), gece: n }; }
}
export { KEY, SET0, SAAT, smooth, wrapAngle, damp };
