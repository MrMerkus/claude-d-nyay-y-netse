// Dünyayı kurar ve her karede çalıştırır. Oyun mantığını bilmez.
import * as T from '../vendor/three.min.js';
import { U, bakeTextures, Post } from './gfx.js';
import { Sky } from './sky.js';
import * as I from './island.js';
import { terrain, water } from './terrain.js';
import { Foliage, meadow, plant } from './foliage.js';
import { Kit, kitMaterial, MARKS } from './kit.js';
import * as City from './city.js';
import * as P1 from './places.js';
import * as P2 from './places2.js';
import { People } from './people.js';
import { World, Player, Cam, Nav } from './player.js';
import * as Life from './life.js';
import { Crowd } from './crowd.js';
import { stelaeKit, signKit, plaqueKit, paintSigns, fonts, roadside } from './signs.js';
import { evYerleri, evler, kaideler, kaideYeri, EV } from './evler.js';
import { saray, sisKubbe, sisDuvari, armalar, SY } from './saray.js';
import { YOLLAR } from './content/yollar.js';
import { Tasitlar, bisikletYerleri } from './tasit.js';
import { Yunus, Suru, Top } from './canli.js';
import { clamp, damp, rng, TAU } from './util.js';

export const QUALITY = {
  dusuk:  { ad: 'Düşük',  px: 0.85, msaa: 0, csm: false, shadow: 1024, shadowFar: 60,  grass: 5200,  blades: 4, grassField: 46, flowers: 800,  lod: 42,  trees: 0.62, bloom: false, people: 24, petals: 60,  far: 1 },
  orta:   { ad: 'Orta',   px: 1.1,  msaa: 0, csm: true,  shadow: 1024, shadowFar: 105, grass: 12500, blades: 4, grassField: 60, flowers: 1800, lod: 62,  trees: 0.85, bloom: true,  people: 40, petals: 120, far: 1 },
  yuksek: { ad: 'Yüksek', px: 1.5,  msaa: 4, csm: true,  shadow: 2048, shadowFar: 165, grass: 26000, blades: 5, grassField: 78, flowers: 3600, lod: 95,  trees: 1,    bloom: true,  people: 60, petals: 170, far: 1 },
  ultra:  { ad: 'Ultra',  px: 2,    msaa: 4, csm: true,  shadow: 4096, shadowFar: 230, grass: 52000, blades: 5, grassField: 104, flowers: 7000, lod: 150, trees: 1,   bloom: true,  people: 76, petals: 240, far: 1 },
};
const tick = () => new Promise(r => setTimeout(r, 0));

export async function createEngine(canvas, qName, progress = () => {}) {
  const q = { ...QUALITY[qName] }, E = { q, qName, U, T, I, MARKS };
  await progress(0.03, 'Işık yakılıyor');
  const r = E.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = false; r.setClearColor(0x000000, 1);
  const scene = E.scene = new T.Scene(); scene.fog = new T.Fog(0xffffff, 1, 1000); scene.matrixWorldAutoUpdate = true;
  const cam = E.camera = new T.PerspectiveCamera(55, 1, 0.12, 8000);
  E.post = new Post(r); E.post.bloom = q.bloom;
  await progress(0.08, 'Ada sisin içinden çıkıyor'); I.build(); I.clearGrass(150, 284, 8.6); await tick();
  await progress(0.2, 'Haritada olmayan sokaklar çiziliyor'); const lots = E.lots = City.layout(); evYerleri(); await tick();
  const tex = E.tex = bakeTextures(r); const sky = E.sky = new Sky(scene, q); E.ground = terrain(scene, tex); E.sea = water(scene, tex); await tick();
  await progress(0.34, 'Evler, kubbeler, köprüler kuruluyor'); const kmat = E.kmat = kitMaterial(tex); const kits = [];
  for (const k of ['meydan', 'pazar', 'mahalle', 'okul', 'sifa']) kits.push(P1[k]()); await tick(); await progress(0.42, 'Evler, kubbeler, köprüler kuruluyor');
  for (const k of ['atolye', 'orman', 'ruzgar', 'onarim', 'muze', 'sukut', 'gozlem', 'meclis', 'fener', 'katipsiz', 'plaj', 'iskele', 'adacik', 'sise', 'bridges']) kits.push(P2[k]()); await tick();
  await progress(0.5, 'Yirmi iki kapı yerine takılıyor'); kits.push(...evler(), saray(), stelaeKit(), signKit(), plaqueKit()); const bisYer = bisikletYerleri(roadside); City.occupy(150, 284, 9); City.occupy(280, -60, 11); kits.push(...City.buildHouses(lots), City.streetFurniture()); const cols = [], lamps = []; E.kits = {}; for (const k of kits) { const m = k.mesh(kmat); scene.add(m); if (k.id) E.kits[k.id] = m; cols.push(k.col); lamps.push(...k.lamps); k.p = k.n = k.c = k.u = k.k = k.i = null; } await tick();
  await progress(0.62, 'Ağaçlar fısıldamayı kesiyor'); const F = E.foliage = new Foliage(scene, q); heroes(F); plant(F, q, City.blocked); F.finalize(); await tick(); meadow(scene, q); await tick();
  await progress(0.76, 'Kartlar dağıtılıyor'); await fonts(); paintSigns(E); await tick(); const world = E.world = new World(cols, F.trunks); await tick(); E.nav = new Nav(world); E.glow = Life.glows(scene, lamps, world); E.lamps = lamps; { const P = {}, Y = { kamil: 'marika', tiran: 'nermin', hata: 'dilek', munzevi: 'aylin', hayal: 'selim', kule: 'ogretmen', karanlik: 'ishak', yargic: 'esma', ana: 'bahar' }; for (const y of YOLLAR) P[y.id] = MARKS['kd_' + y.id] ? MARKS['kd_' + y.id].p : kaideYeri(E, Y[y.id]); E.kaide = kaideler(E, P); } E.kubbe = sisKubbe(scene); E.duvar = sisDuvari(scene); E.kubbe.material.uniforms.uCloud.value = E.duvar.uCloud.value = U.uCloud.value; E.arma = armalar(E); E.SY = SY;
  await progress(0.86, 'Kediler nöbeti devralıyor'); E.fx = new Life.Fx(scene); E.ppl = new People(scene); E.gulls = new Life.Gulls(scene, qName === 'dusuk' ? 12 : 26); E.cats = new Life.Cats(scene, kmat, world); E.boats = new Life.Boats(scene, kmat); E.mach = new Life.Machines(scene, kmat); E.drift = Life.drift(scene, q.petals); E.bird = new Life.Bird(scene, E.fx); E.ferry = Life.ferry(kmat); scene.add(E.ferry); await tick();
  const B = MARKS.baslangic; const me = E.ppl.add({ skin: '#e8b48f', hair: '#3f2d22', top: '#1f7f86', bottom: '#33475b', accent: '#d6407f', parts: ['kisa', 'canta'], x: B.p.x, y: B.p.y, z: B.p.z, yaw: B.ry }); E.me = me; E.pl = new Player(me, world); E.cam = new Cam(cam, world); E.cam.yaw = B.ry + Math.PI; E.pl.up = updraft; E.tas = new Tasitlar(E, bisYer); E.yunus = new Yunus(E); E.suru = new Suru(E, 280, -60); E.top = new Top(E, 150, 284);
  await progress(0.93, 'Şapkalar takılıyor'); E.crowd = new Crowd(E); await tick();
  E.fener = new T.PointLight('#ffd6b4', 0, 17, 1.3); scene.add(E.fener); E.time = 0; E.timeScale = 1; E.dyn = 1; E.pxCap = q.px; E.ms = 16;
  E.resize = () => { const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, 3); const px = Math.max(0.4, Math.min(dpr, E.pxCap) * E.dyn); const W = Math.max(2, Math.round(w * px)), H = Math.max(2, Math.round(h * px)); if (W === E.W && H === E.H && E.ms_ === q.msaa) return; E.W = W; E.H = H; E.ms_ = q.msaa; r.setPixelRatio(1); r.setSize(W, H, false); E.post.resize(W, H, q.msaa); cam.aspect = w / h; cam.updateProjectionMatrix(); E.fx.m.material.uniforms.uH.value = H / (2 * Math.tan(cam.fov * Math.PI / 360)); };
  // çalışırken değiştirilebilen ayarlar
  E.setQuality = n => { Object.assign(q, QUALITY[n]); E.qName = n; E.pxCap = q.px; E.dyn = 1; E.post.bloom = q.bloom; const L = sky.light; if (L.shadow && L.shadow.mapSize.x !== q.shadow) { L.shadow.mapSize.setScalar(q.shadow); L.shadow.map?.dispose(); L.shadow.map = null; } if (sky.light.isSunLight) L.shadow.camera.far = q.shadowFar; E.resize(); };
  E.sis = 0.0125; E.setTime = h => { E.hour = h; sky.set(h); U.uSis.value = E.sis * U.uNight.value; E.post.final.uniforms.uExp.value = sky.exposure; E.mach.setClock(h); };
  // gri sisin üstünde ışık kızıl değil, renksizdir
  E.salon = v => { E.salon_ = v; if (!v) { E.kubbe.material.uniforms.uAc.value = 0; E.setTime(E.hour); return; } sky.light.color.set('#d9d3e6'); sky.light.intensity = 1.15; sky.hemi.color.set('#8b86a0'); sky.hemi.groundColor.set('#4a4459'); sky.hemi.intensity = 2.1; U.uHor.value.set('#3a3644'); U.uZen.value.set('#26222f'); U.uGlow.value.set('#5a2a38'); };
  E.setTime(6.45); E.resize();
  E.update = dt => { E.time += dt; U.uTime.value = E.time; const p = E.pl.pos; U.uPlayer.value.copy(p); E.ppl.update(dt, cam.position); E.gulls.update(dt, E.time); E.cats.update(dt, p, cam.position); E.boats.update(dt, E.time); E.mach.update(dt, E.time); E.tas.update(dt); E.yunus.update(dt); E.suru.update(dt); E.top.update(dt, E.crowd?.still_); E.fx.update(dt); { const f = E.fener, b = E.bird, q = b?.on ? b.pos : p; f.position.x = damp(f.position.x, b?.on ? (q.x + p.x) / 2 : p.x + 0.6, 5, dt); f.position.z = damp(f.position.z, b?.on ? (q.z + p.z) / 2 : p.z + 0.6, 5, dt); f.position.y = damp(f.position.y, p.y + 2.7, 5, dt); f.intensity = U.uNight.value * 8.5; } E.kubbe.visible = cam.position.y > SY - 90; };
  E.render = () => { sky.follow(E.focus || E.pl.pos); F.update(cam.position); E.ground.userData.update(cam.position); r.info.reset(); E.post.render(scene, cam); };
  // kare süresine göre çözünürlük ayarı
  // yavaşsa önce çözünürlük düşer; işe yaramıyorsa kalite kademesi; o da yaramıyorsa (30 kareye kilitli ekran gibi) eski hâline döner
  let acc = 0, n = 0, calm = 0, prev = 0, bad = 0, warm = 4; E.adapt = ms => {
    if (E.noAdapt) return; acc += ms; if (++n < 45) return; const a = E.ms = acc / n; acc = n = 0; if (warm > 0) { warm--; return; }
    if (a > 24) { calm = 0; if (prev && a > prev * 0.92) bad++; prev = a; if (bad >= 2 || E.dyn < 0.56) { const low = E.dyn < 0.56 && bad < 2; bad = prev = 0; if (E.onslow?.()) warm = 2; else if (!low) { E.dyn = 1; E.resize(); E.noAdapt = true; } return; } E.dyn = Math.max(0.55, E.dyn * (a > 40 ? 0.75 : 0.87)); E.resize(); }
    else { bad = prev = 0; if (a < 13.5 && E.dyn < 1) { if (++calm > 5) { calm = 0; E.dyn = Math.min(1, E.dyn * 1.12); E.resize(); } } else calm = 0; }
  };
  await progress(0.98, 'Kızıl ay yükseliyor'); return E;
}
// Rüzgâr Sırtı'nda ve falezlerde yükselen hava
export function updraft(p) { const R = I.PLACES.ruzgar; let u = 0; const d = Math.hypot(p.x - (R.x - 40), p.z - R.z); u += 5.4 * clamp(1 - d / 60) * (p.y < 105 ? 1 : 0); const c = Math.hypot(p.x - I.PLACES.gozlem.x, p.z - (I.PLACES.gozlem.z - 10)); u += 3.6 * clamp(1 - c / 46) * (p.y < 135 ? 1 : 0); if (p.y < 9 && I.heightAt(p.x, p.z) < 0) u += 0; return u; }
function heroes(F) {
  const P = I.PLACES, r = rng(66); const near = (id, k, dx, dz, s = 1, y) => F.add(k, P[id].x + dx, P[id].z + dz, s, r() * TAU, undefined, y !== undefined ? P[id].h + y : undefined);
  near('meydan', 'cinar', 17, 8.8, 1.18, 0.1); near('onarim', 'cinar', 0, 0, 1.32, 0.05); near('mahalle', 'mese', -13, 12, 1.05); near('mahalle', 'portakal', 14, -7, 1.1); near('mahalle', 'erguvan', 15.5, 8, 1.1);
  for (const [x, z] of [[-24, -20], [24, -20], [-29, 17], [29.5, 12]]) near('meydan', 'erguvan', x, z, 1.15); for (const [x, z] of [[-20, 20], [20.5, 19], [-21, 11], [21.5, 9]]) near('okul', 'badem', x, z, 1.2); near('okul', 'zeytin', -2, 22, 1.15); for (const [x, z] of [[-16, -13], [16, -13], [-12, 23], [17, 12]]) near('sifa', 'sogut', x, z, 1.05); near('sifa', 'erguvan', -20, 2, 1.2); near('sifa', 'erguvan', 20, 3, 1.1);
  // gıda ormanı: portakal, badem, zeytin halkaları
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + 0.1, R = 18 + (i % 3) * 3.6, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.hypot(x - 6, z - 8) < 11 || Math.hypot(x + 12, z + 13) < 10 || Math.hypot(x - 18, z + 15) < 5 || I.maskAt(P.orman.x + x, P.orman.z + z, 0) > 0.1) continue; near('orman', ['portakal', 'badem', 'zeytin', 'portakal'][i % 4], x, z, r.range(0.95, 1.25)); if (i % 2) near('orman', 'lavanta', x + 2, z + 1.4, 1.2); }
  // sükût: servi halkası
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + 0.2; if (Math.abs(Math.cos(a)) < 0.3 && Math.sin(a) > 0) continue; const R = 25.5; if (I.maskAt(P.sukut.x + Math.cos(a) * R, P.sukut.z + Math.sin(a) * R, 0) > 0.1) continue; near('sukut', 'servi', Math.cos(a) * R, Math.sin(a) * R, r.range(0.9, 1.25)); }
  // meclise çıkan yolun iki yanı: servi ve lavanta
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = 126 - i * 5.4; F.add('servi', s * 8.4, z, 0.82 + 0.1 * (i % 2)); F.add('lavanta', s * 6.9, z + 2.6, 1.15); F.add('lavanta', s * 7.2, z + 1.3, 0.95); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) F.add('erguvan', s * (38 + i * 1.5), 48 + i * 9, 1.1); for (const [x, z] of [[-7, 13], [8, 12], [-15, 4], [15, 8]]) near('ruzgar', 'lavanta', x, z, 1.4); for (const [x, z] of [[-14, 15], [15, -13], [-19, -3]]) near('katipsiz', 'zeytin', x, z, 1.1); near('fener', 'zeytin', 7, 10, 0.9); F.add('zeytin', P.adacik.x + 0.4, P.adacik.z + 0.9, 1.02); near('muze', 'erguvan', -19, 13, 1.2); near('muze', 'badem', 19, 14, 1.1); near('gozlem', 'servi', -13, -8, 0.8); near('gozlem', 'lavanta', 13, 3, 1.2); near('atolye', 'cam', -21, -8, 0.95); near('atolye', 'zeytin', 21, -13, 1.1); near('pazar', 'mese', -23, 9, 1); near('pazar', 'erguvan', 3, -23, 1.15);
  // evlerin önüne begonvil
  for (const h of City.OCC.slice(0, 0)) void h; void damp;
}
export { Kit, City };
