import '@fontsource-variable/bricolage-grotesque/standard.css';
import '@fontsource-variable/figtree';
import './ui/app.css';
import * as THREE from 'three';
import { Track, Surface } from './game/track';
import { Colliders } from './game/collision';
import { loadMasks } from './game/masks';
import { clearRoads } from './game/layout';
import { placeAt } from './game/places';
import { Quests } from './game/quests';
import { CROSSING } from './game/site';
import { TouchControls, goFullscreenLandscape, isTouchDevice, rotatePrompt } from './ui/touch';
import { DT, KART_RADIUS, Kart, type Controls } from './game/physics';
import { brakeGlow, makeKart, kartById, vehicleById, vehicleThumbs, type KartView, type VehicleId } from './game/kart-model';
import { Particles, SkidMarks } from './game/effects';
import { Cones } from './game/cones';
import { Shunt } from './game/shunt';
import { GuideLine } from './world/guide';
import { ChaseCamera } from './world/camera';
import { DETAIL, World } from './world/world';
import { Input } from './game/input';
import { Sfx } from './game/audio';
import { Resolution } from './game/quality';
import { Race, GO_TICK } from './game/race';
import { Hud, UI, type ResultsData } from './ui/ui';
import { AWARDS, store, type AwardId, type Profile } from './storage';
import { renderShareCard, shareText } from './share/share-card';
import { canNativeShare, copyPicture, fileFor, nativeShare, openEmail, openWhatsApp, savePicture } from './share/share';
import { fmt } from './game/race';

const params = new URLSearchParams(location.search);
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

// ---------- Setup ----------
const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.setSize(innerWidth, innerHeight);
const touchDevice = isTouchDevice(params);
const detail = DETAIL[(params.get('detail') as 'high' | 'mid') ?? (touchDevice ? 'mid' : 'high')] ?? DETAIL.high;
const quality = new Resolution(renderer, touchDevice);

const track = new Track();
const masks = await loadMasks(detail.small);
await Promise.all([document.fonts.load("800 40px 'Bricolage Grotesque Variable'"), document.fonts.load("600 40px 'Figtree Variable'")]).catch(() => {}); // the signs are painted once, so wait for the lettering
track.setMasks(masks);
clearRoads(masks, track);
const world = new World(track, masks, renderer, detail);
const { scene, train, traffic } = world;
const colliders = new Colliders();
const cones = new Cones(track, masks, colliders);
const shunt = new Shunt(colliders, world.parked.cars, traffic.cars, train);
const guide = new GuideLine(track);
scene.add(cones.mesh, guide.mesh);
const rig = new ChaseCamera(innerWidth / innerHeight, masks);
const particles = new Particles();
const skids = new SkidMarks();
scene.add(particles.points, skids.mesh);
const sizeParticles = () => particles.setScale(renderer.domElement.height, 62);
sizeParticles();

const input = new Input();
// phones and tablets: on-screen d-pad and pedals, and a prompt to hold the phone sideways
const touch = touchDevice ? new TouchControls(input) : null;
if (touch) {
  rotatePrompt();
  matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches) pause(); });
}
const sfx = new Sfx();
const ui = new UI(input);
ui.onClick = () => sfx.ui();

let profile: Profile = store.profile();

// ---------- Secret awards ----------
let raceAwards: AwardId[] = [];
let shownHint = '';
const cup = (() => {
  const g = new THREE.Group(), m = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const add = (r0: number, r1: number, h: number, y: number, c: number) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 20), m(c)); q.position.y = y; q.castShadow = true; g.add(q); };
  add(0.27, 0.2, 0.62, 0.31, 0xf6f2e8); add(0.262, 0.23, 0.24, 0.3, 0x9a6a42); add(0.29, 0.29, 0.07, 0.65, 0x2a2d31);
  return g;
})();
/** Put the coffee on (or take it off) the player's roof. */
function carryCoffee(on: boolean) {
  cup.removeFromParent();
  if (!on || !kartView) return;
  const top = new THREE.Box3().setFromObject(kartView.body.children[0]).max.y - kartView.root.position.y;
  cup.position.set(-0.3, top, 0);
  kartView.body.add(cup);
}
const AWARD_LINES: Record<AwardId, string> = { coffee: 'Now get it to the scientists at the research tower', lab: 'Science can continue!', try: 'Straight between the posts!', train: "Phew! Don't try that in real life" };
function award(id: AwardId) {
  raceAwards.push(id);
  store.addAward(id);
  sfx.fanfare();
  if (id === 'coffee') carryCoffee(true);
  if (id === 'lab') carryCoffee(false);
  hud?.big(AWARDS[id].name, true, 1900);
  hud?.banner(AWARD_LINES[id], false, 3000);
}
function resetSideQuests() { quests.reset(); raceAwards = []; shownHint = ''; carryCoffee(false); train.reset(); shunt.reset(); traffic.reset(); cones.reset(); }
sfx.setMuted(profile.muted);

const kart = new Kart();
const quests = new Quests(kart, train, award);
let kartView: KartView;
let ghostView: KartView;
let builtFor = '';
/** (Re)build the player's vehicle and the ghost (shown as whatever the best race was driven in). */
function buildKartViews() {
  const ghostVehicle: VehicleId = store.best()?.vehicle ?? profile.vehicle;
  const k = `${profile.kart}/${profile.vehicle}/${ghostVehicle}`;
  kart.vehicle = vehicleById(profile.vehicle);
  sfx.setVehicle(profile.vehicle);
  if (k === builtFor) return;
  builtFor = k;
  if (kartView) { scene.remove(kartView.root); kartView.dispose(); }
  if (ghostView) { scene.remove(ghostView.root); ghostView.dispose(); }
  const style = kartById(profile.kart);
  kartView = makeKart(style, profile.vehicle);
  ghostView = makeKart(style, ghostVehicle, true);
  ghostView.root.visible = false;
  scene.add(kartView.root, ghostView.root);
}
buildKartViews();

const gridPose = () => {
  const s = track.samples[track.start - 8];
  // in the left-hand lane, as you would be driving in
  return { x: s.x + s.tz * 1.7, z: s.z - s.tx * 1.7, heading: Math.atan2(s.tz, s.tx) };
};
{ const p = gridPose(); kart.place(p.x, p.z, p.heading); }

// ---------- State ----------
type Mode = 'menu' | 'race' | 'paused' | 'results';
let mode: Mode = 'menu';
let race: Race | null = null;
let hud: Hud | null = null;
let finishAt = 0;
let captureFrame = false;
let frameCopy: HTMLCanvasElement | null = null;
let lastResults: ResultsData | null = null;
const ctl: Controls = { throttle: 0, brake: 0, steer: 0, drift: false };
let lastCharge = 0;

function setLamps(n: number, go = false) {
  world.lamps.forEach((m, i) => {
    m.emissive.setHex(go ? 0x2bd96b : i < n ? 0xff3322 : 0x000000);
    m.color.setHex(go ? 0x2bd96b : i < n ? 0xff3322 : 0x222831);
  });
}

function toTitle() {
  mode = 'menu';
  race = null;
  hud?.destroy(); hud = null;
  setLamps(0);
  ghostView.root.visible = false;
  const p = gridPose(); kart.place(p.x, p.z, p.heading);
  resetSideQuests();
  ui.title({
    best: store.best(),
    awards: store.awards(),
    returning: !!profile.nickname,
    onRace: () => { sfx.unlock(); profile.nickname ? toPicker() : toGarage(true); },
    onGarage: () => { sfx.unlock(); toGarage(false); },
    onHelp: () => ui.help(toTitle),
  });
}

function toGarage(firstTime: boolean) {
  mode = 'menu';
  hud?.destroy(); hud = null;
  ui.garage(profile, {
    firstTime,
    onBack: toTitle,
    onDone: p => {
      profile = p;
      store.saveProfile(profile);
      sfx.setMuted(profile.muted);
      toPicker();
    },
  });
}

const thumbCache = new Map<string, Record<VehicleId, string>>();
/** Before every race: choose a vehicle and colour. */
function toPicker() {
  mode = 'menu';
  race = null;
  hud?.destroy(); hud = null;
  ghostView.root.visible = false;
  ui.picker(profile, {
    thumbs: colour => {
      let t = thumbCache.get(colour);
      if (!t) thumbCache.set(colour, (t = vehicleThumbs(kartById(colour))));
      return t;
    },
    onBack: toTitle,
    onGo: p => {
      profile = p;
      store.saveProfile(profile);
      buildKartViews();
      startRace();
    },
  });
}

function startRace() {
  sfx.unlock();
  if (touch) void goFullscreenLandscape();
  ui.clear();
  hud?.destroy();
  buildKartViews();
  hud = new Hud(track, hex(kartById(profile.kart).body), () => { if (mode === 'race') startRace(); }, () => {
    if (mode !== 'race') return;
    sfx.engine(false, 0, 0, 0, false);
    toTitle();
  });
  ui.root.append(hud.el);
  const p = gridPose();
  kart.place(p.x, p.z, p.heading);
  rig.snap(p.heading);
  if (mode === 'menu') rig.startIntro();
  particles.clear(); skids.clear();
  resetSideQuests();
  setLamps(0);
  const best = store.best();
  const ghost = profile.ghost ? store.ghost() : null;
  ghostView.root.visible = !!ghost;
  race = new Race(track, kart, ghost, ghost && best ? best.splitTicks : null, {
    lamp: n => { setLamps(n); sfx.beep(); hud?.big(String(4 - n), false, 700); },
    go: () => { setLamps(3, true); sfx.beep(true); hud?.big('Go!', true, 700); if (kart.boostTime > 0) { sfx.boost(); hud?.banner('Perfect start!', false, 1200); } },
    split: (i, ticks, delta) => {
      if (i < track.splits.length - 1) { sfx.lap(); if (delta == null) hud?.banner(fmt(ticks), false, 1500); }
      if (delta != null) hud?.delta(delta);
    },
    finish: onFinish,
  });
  mode = 'race';
  acc = 0;
}

function onFinish() {
  if (!race) return;
  sfx.fanfare();
  hud?.big('Finish!', true, 1600);
  setLamps(3, true);
  finishAt = performance.now();
  frameCopy = null;
  const total = race.raceTicks;
  const splits = race.splitTicks.slice();
  const prev = store.best();
  const newBestRace = !prev || total < prev.totalTicks;
  store.saveBest({
    totalTicks: newBestRace ? total : prev!.totalTicks,
    splitTicks: newBestRace ? splits : prev!.splitTicks,
    races: (prev?.races ?? 0) + 1,
    date: newBestRace ? new Date().toISOString() : prev!.date,
    vehicle: newBestRace ? profile.vehicle : prev!.vehicle ?? profile.vehicle,
  });
  if (newBestRace) store.saveGhost(race.recording());
  lastResults = {
    nickname: profile.nickname, kartName: `${kartById(profile.kart).name} ${vehicleById(profile.vehicle).name}`, totalTicks: total, splitTicks: splits, previousSplits: prev?.splitTicks ?? null,
    newBestRace, previousBest: prev?.totalTicks ?? null, awards: [...raceAwards],
  };
}

function showResults() {
  if (!lastResults) return;
  mode = 'results';
  hud?.destroy(); hud = null;
  ui.results(lastResults, { onShare: openShare, onAgain: toPicker, onGarage: () => toGarage(false) });
}

let shareUrl: string | null = null;
async function openShare() {
  if (!lastResults || !frameCopy) return;
  const d = lastResults;
  const blob = await renderShareCard(frameCopy, d, hex(kartById(profile.kart).body));
  const name = `innovation-kart-${fmt(d.totalTicks).replace(/[:.]/g, '-')}.png`;
  const file = fileFor(blob, name);
  const text = shareText(d);
  if (shareUrl) URL.revokeObjectURL(shareUrl);
  shareUrl = URL.createObjectURL(blob);
  ui.share({
    imageUrl: shareUrl,
    canNative: canNativeShare(file),
    onNative: () => nativeShare(file, text),
    onWhatsApp: async () => openWhatsApp(blob, name, text),
    onEmail: async () => openEmail(blob, name, text),
    onSave: async () => savePicture(blob, name),
    onCopy: () => copyPicture(blob),
    onBack: showResults,
  });
}

function pause() {
  if (mode !== 'race') return;
  mode = 'paused';
  sfx.engine(false, 0, 0, 0, false);
  ui.pause({
    onResume: () => { ui.clear(); mode = 'race'; acc = 0; },
    onRestart: startRace,
    onQuit: toTitle,
  });
}

input.onGame(a => {
  if (a === 'mute') { profile.muted = !profile.muted; store.saveProfile(profile); sfx.setMuted(profile.muted); return; }
  if (mode === 'race' && race) {
    if (a === 'pause') pause();
    else if (a === 'restart') startRace();
    else if (a === 'reset' && race.phase === 'racing') {
      const p = race.resetPose();
      kart.place(p.x, p.z, p.heading);
      skids.add(0, null, 0); skids.add(1, null, 0);
    }
  } else if (mode === 'paused' && a === 'pause') {
    ui.clear(); mode = 'race'; acc = 0;
  }
});

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  rig.resize(innerWidth / innerHeight);
  sizeParticles();
});
let autoPause = !params.has('test');
document.addEventListener('visibilitychange', () => { if (document.hidden && autoPause) pause(); });

// ---------- Loop ----------
let acc = 0;
let last = performance.now();
let time = 0;
const tmpV = { x: 0, z: 0 };

function wheelWorld(lx: number, lz: number, out: { x: number; z: number }) {
  const c = Math.cos(kart.heading), s = Math.sin(kart.heading);
  out.x = kart.x + lx * c - lz * s;
  out.z = kart.z + lx * s + lz * c;
  return out;
}

function effects(dt: number) {
  const sp = kart.speed;
  const onDirt = kart.surface === Surface.Gravel, onGrass = kart.surface === Surface.Grass;
  const sliding = kart.drifting || kart.slip > 0.45;
  for (const side of [0, 1] as const) {
    const w = wheelWorld(-1.45, side ? 0.82 : -0.82, tmpV);
    if (sliding && sp > 5 && !onGrass) skids.add(side, w, onDirt ? 0.6 : 0.9);
    else skids.add(side, null, 0);
    const rate = dt * 60;
    if ((onDirt || onGrass) && sp > 4 && Math.random() < rate * (onDirt ? 0.9 : 0.4)) {
      particles.emit(w.x, 0.4, w.z, -kart.vx * 0.15 + (Math.random() - 0.5) * 2, 1.2 + Math.random(), -kart.vz * 0.15 + (Math.random() - 0.5) * 2, onDirt ? 0xb9a88c : 0x9aa55c, 0.7, 0.7, 1.6);
    } else if (sliding && sp > 6 && Math.random() < rate * 0.6) {
      particles.emit(w.x, 0.3, w.z, (Math.random() - 0.5) * 1.5, 1.0, (Math.random() - 0.5) * 1.5, 0xe9ecf2, 0.8, 0.7, 2.4);
    }
    if (kart.drifting && kart.charge > 0 && Math.random() < rate * 0.8) {
      particles.emit(w.x, 0.3, w.z, (Math.random() - 0.5) * 4, 2 + Math.random() * 2, (Math.random() - 0.5) * 4, kart.charge === 2 ? 0xff9a2e : 0x4fa8ff, 0.2, 0.3, 0);
    }
  }
  if (kart.boostTime > 0 && Math.random() < dt * 40) {
    const w = wheelWorld(-2.3, 0, tmpV);
    particles.emit(w.x, 0.7, w.z, -kart.vx * 0.2, 0.5, -kart.vz * 0.2, 0xffd23f, 0.55, 0.3, 0.6);
  }
  // tyre smoke from cars being shoved sideways
  for (const b of shunt.moving) if (b.y < 0.05 && Math.hypot(b.vx, b.vz) > 5 && Math.random() < dt * 34) {
    const end = Math.random() < 0.5 ? 1.3 : -1.3, side = Math.random() < 0.5 ? 0.8 : -0.8, c = Math.cos(b.h), s = Math.sin(b.h);
    particles.emit(b.x + c * end - s * side, 0.3, b.z + s * end + c * side, b.vx * 0.1, 1.0, b.vz * 0.1, 0xe9ecf2, 0.8, 0.7, 2.4);
  }
  particles.update(dt);
}

function poseKartView(v: KartView, x: number, z: number, heading: number) {
  v.root.position.set(x, 0, z);
  v.root.rotation.y = -heading;
}

let autopilot = false;
let freeCam: THREE.PerspectiveCamera | null = null;
function simStep() {
  if (!race) return;
  input.controls(ctl);
  if (autopilot) autoDrive(ctl);
  if (race.phase === 'countdown') { ctl.throttle = ctl.brake = ctl.steer = 0; ctl.drift = false; }
  if (race.phase === 'finished') { ctl.throttle = 0; ctl.brake = 0.35; ctl.drift = false; }
  race.step(input.throttleHeld || (autopilot && race.tick > GO_TICK - 20));
  kart.step(ctl, track, colliders);
  if (kart.hitSpeed > 3) { sfx.bump(kart.hitSpeed); rig.bump(kart.hitSpeed); }
  if (race.phase !== 'countdown') quests.step();
  world3d();
}

let hornFor = -1, tootAt = 0;
/** train and traffic, in the fixed step so every race is the same */
function world3d() {
  if (!race) return;
  const ringing = train.ringing;
  train.step(DT);
  if (train.ringing && !ringing) hornFor = 1;
  if (race.phase !== 'countdown') traffic.step(DT, kart, train.ringing);
  const h = train.collide(kart, KART_RADIUS);
  if (h) {
    kart.x += h.nx * h.depth; kart.z += h.nz * h.depth;
    const vn = kart.vx * h.nx + kart.vz * h.nz;
    if (vn < 3) { const k = 7 - vn; kart.vx += h.nx * k; kart.vz += h.nz * k; if (vn < -1.5) { sfx.bump(-vn + 6); rig.bump(-vn + 8); hud?.banner('The train wins', true, 1600); } }
  }
  const t = shunt.hitBy(kart);
  shunt.step(DT);
  const crunch = shunt.takeCrunch(); if (crunch > 2.5) sfx.bump(crunch * 0.6);
  if (t.speed > 2) { sfx.bump(t.speed); rig.bump(t.speed); if (t.driver && time - tootAt > 1.2) { tootAt = time; sfx.toot(); } }
  const c = cones.collide(kart);
  if (c) { const k = Math.max(0.8, 1 - 0.05 * c); kart.vx *= k; kart.vz *= k; if (kart.speed > 2) sfx.bump(3 + c); }
  cones.update(DT);
  if (train.armHit(kart)) { kart.vx *= 0.55; kart.vz *= 0.55; sfx.bump(9); rig.bump(8); }
}

/** Dev/test autopilot: chase a point ahead in the left-hand half of the road, waiting for the train. */
function autoDrive(c: Controls) {
  if (!race) return;
  const look = Math.round(5 + kart.speed * 0.36), t = track.samples[track.clamp(race.progressIdx + look)];
  const want = Math.atan2(t.z + t.tx * pilot.side * t.halfWidth - kart.z, t.x - t.tz * pilot.side * t.halfWidth - kart.x);
  let d = want - kart.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
  c.steer = Math.max(-1, Math.min(1, d * 2.6));
  let target = 60;
  for (let i = 0; i < 60; i += 2) { const k = Math.abs(track.samples[track.clamp(race.progressIdx + i)].curv); target = Math.min(target, Math.sqrt((pilot.grip / Math.max(k, 1e-3)) + 2 * 22 * i)); }
  if (train.ringing && !pilot.reckless) for (const at of [1303, 3160]) { const m = at - race.progressIdx; if (m > 0 && m < 60) target = Math.min(target, Math.max(0, (m - 4) * 0.9)); }
  c.throttle = kart.speed < target ? 1 : 0;
  c.brake = kart.speed > target + 1.5 ? 1 : 0;
  c.drift = false;
}
const pilot = { side: 0, grip: 15, reckless: false };

function frame(now: number) { requestAnimationFrame(frame); tick(now); }
function tick(now: number) {
  const rawMs = now - last;
  const dt = Math.max(0, Math.min(0.1, rawMs / 1000));
  last = Math.max(last, now);
  time += dt;
  quality.frame(rawMs);
  input.poll();
  touch?.visible(mode === 'race');

  guide.mesh.visible = !!race && race.phase !== 'finished' && (mode === 'race' || mode === 'paused');
  if ((mode === 'race') && race) {
    acc += dt;
    let steps = 0;
    while (acc >= DT && steps < 8) {
      simStep();
      acc -= DT;
      steps++;
    }
    if (steps === 8) acc = 0;
    if (kart.charge === 0 && lastCharge > 0 && kart.boostTime > 0) sfx.boost();
    lastCharge = kart.charge;
    const a = acc / DT;
    const x = kart.px + (kart.x - kart.px) * a, z = kart.pz + (kart.z - kart.pz) * a;
    let dh = kart.heading - kart.ph; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    poseKartView(kartView, x, z, kart.ph + dh * a);
    const g = race.ghostPose(a);
    ghostView.root.visible = !!g && profile.ghost;
    if (g) poseKartView(ghostView, g.x, g.z, g.heading);
    rig.follow(x, z, kart.ph + dh * a, kart.vx, kart.vz, kart.speed, kart.steerVis, kart.boostTime > 0, dt);
    guide.update(race.progressIdx, dt, time);
    if (train.ringing) { const v = Math.max(0, 1 - Math.hypot(x - CROSSING.x, z - CROSSING.z) / 260); sfx.bell(v * v); if (hornFor > 0) { hornFor = -1; sfx.horn(0.25 + v * 0.75); } }
    sfx.engine(true, kart.speed, ctl.throttle, kart.slip, kart.boostTime > 0);
    hud?.update({
      fraction: race.fraction, place: race.phase === 'countdown' ? 'Ready' : placeAt(race.progressIdx), ticks: race.raceTicks,
      best: store.best()?.totalTicks ?? null, train: train.front,
      progress: race.progressIdx, speed: kart.speed, charge: kart.drifting ? kart.charge : 0, boosting: kart.boostTime > 0,
      kart: { x, z }, ghost: g,
    });
    // only touch the banner when the hint changes, so other banners can show
    const hint = race.phase !== 'racing' ? '' : race.wrongWay ? 'Wrong way!' : race.lost ? (touch ? 'Off the route: turn back' : 'Off the route: press R') : '';
    if (hint !== shownHint) { shownHint = hint; hud?.banner(hint || null, true, 0); }
    // grab the share-card frame once the kart has rolled clear of the gantry
    if (race.phase === 'finished' && finishAt && !frameCopy && now - finishAt > 900) captureFrame = true;
    if (race.phase === 'finished' && finishAt && now - finishAt > 1800) { finishAt = 0; sfx.engine(false, 0, 0, 0, false); showResults(); }
  } else if (mode === 'menu') {
    rig.title(time);
    poseKartView(kartView, kart.x, kart.z, kart.heading);
  }

  // kart body animation
  const speed = kart.speed;
  kartView.body.rotation.x = -kart.steerVis * Math.min(1, speed / 20) * 0.055;
  kartView.body.rotation.z = Math.max(-0.03, Math.min(0.03, (ctl.brake * 0.02 - ctl.throttle * 0.008) * Math.min(1, speed / 8)));
  kartView.frontWheels.forEach(w => (w.rotation.y = -kart.steerVis * 0.45));
  kartView.wheels.forEach(w => (w.rotation.z -= (kart.forwardSpeed * dt) / 0.36));

  if (mode === 'race') effects(dt); else particles.update(dt);
  brakeGlow.value += ((mode === 'race' && ctl.brake > 0 ? 1 : 0) - brakeGlow.value) * Math.min(1, dt * 14);
  if (mode === 'race' || mode === 'menu') { if (mode === 'menu') { train.step(dt); if (train.t > 130) train.reset(); traffic.step(dt, kart, train.ringing); shunt.step(dt); } train.pose(); traffic.pose(); }

  const cam = freeCam ?? rig.camera;
  cam.updateMatrixWorld();
  world.follow(cam, time, !!freeCam);
  renderer.render(scene, cam);
  if (captureFrame) {
    captureFrame = false;
    frameCopy = document.createElement('canvas');
    frameCopy.width = canvas.width; frameCopy.height = canvas.height;
    frameCopy.getContext('2d')!.drawImage(canvas, 0, 0);
  }
}

toTitle();
requestAnimationFrame(frame);
document.getElementById('loading')?.remove();

// Expose for debugging in dev
if (import.meta.env.DEV || params.has('test')) Object.assign(window, {
  kart, track, race: () => race, renderer, scene, rig, startRace, world, train, traffic, pilot, colliders, masks, cones, guide, shunt,
  /** put a camera anywhere, looking along a heading (for comparing with Street View); null goes back to the chase view */
  view: (x: number, z: number, heading: number, y = 2.4, pitch = 0, fov = 75) => { freeCam = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.3, 3200); freeCam.position.set(x, y, z); freeCam.lookAt(x + Math.cos(heading), y + Math.tan(pitch), z + Math.sin(heading)); },
  chase: () => (freeCam = null),
  setAutopilot: (on: boolean) => (autopilot = on),
  /** the cars themselves, for looking at them up close */
  cars: () => ({ player: kartView, ghost: ghostView, carryCoffee, brakeGlow }),
  /** run the simulation synchronously for n seconds (tests: hidden tabs throttle rAF) */
  frame: (n = 1) => { for (let i = 0; i < n; i++) tick(last + 1000 / 60); },
  noAutoPause: () => (autoPause = false),
  ff: (sec: number) => { for (let i = 0; i < sec * 120; i++) simStep(); },
});
