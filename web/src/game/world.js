// HABIB WORLD: compact stylized 3D town built from reusable pieces.
import * as THREE from 'three';
import { createHabib, createCharacter } from './habib.js';

function lam(color) { return new THREE.MeshLambertMaterial({ color }); }

function makeSign(text, w, h, bg = '#ffffff', fg = '#1b2a5c') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(8, 8, c.width - 16, c.height - 16);
  g.fillStyle = fg; g.font = `bold ${Math.round(c.height * 0.46)}px sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex }));
}

function pathStrip(group, x1, z1, x2, z2, width = 3.6) {
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const m = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, len), lam(0xe8d5ac));
  m.position.set((x1 + x2) / 2, 0.03, (z1 + z2) / 2);
  m.rotation.y = Math.atan2(dx, dz);
  group.add(m);
}

function tree(group, x, z, s = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.6, 7), lam(0x8a5a33));
  trunk.position.y = 0.8; g.add(trunk);
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 0), lam(0x3f9e5a));
  top.position.y = 2.4; g.add(top);
  const top2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), lam(0x57b96e));
  top2.position.set(0.5, 3.1, 0.2); g.add(top2);
  g.position.set(x, 0, z); g.scale.setScalar(s);
  group.add(g);
}

function lamp(group, x, z) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 6), lam(0x2c3340));
  pole.position.y = 1.6; g.add(pole);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe6a3 }));
  bulb.position.y = 3.3; g.add(bulb);
  g.position.set(x, 0, z);
  group.add(g);
}

function building(group, { x, z, w, h, d, color, roof, sign, signColor = '#ffffff', signFg = '#1b2a5c', accent = 0x2f6fe0 }) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(color));
  body.position.y = h / 2; g.add(body);
  const roofMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.7, d + 1.6), lam(roof));
  roofMesh.position.y = h + 0.35; g.add(roofMesh);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.3, d + 0.3), lam(accent));
  trim.position.y = 0.15; g.add(trim);
  // door (front is +z)
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.4, 0.25), lam(0x5a3a22));
  door.position.set(0, 1.7, d / 2 + 0.08); g.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), lam(0xf2c14e));
  knob.position.set(0.8, 1.7, d / 2 + 0.25); g.add(knob);
  // windows
  const winMat = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });
  const cols = Math.max(2, Math.floor((w - 4) / 3.6));
  for (let i = 0; i < cols; i++) {
    const wx = -w / 2 + 2.2 + i * ((w - 4.4) / Math.max(1, cols - 1));
    if (Math.abs(wx) < 2) continue;
    for (const side of [1, -1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 0.12), winMat);
      win.position.set(wx, h * 0.55, side * (d / 2 + 0.06)); g.add(win);
    }
  }
  // sign above the door
  if (sign) {
    const s = makeSign(sign, Math.min(w - 4, 12), 1.7, signColor, signFg);
    s.position.set(0, h - 1.15, d / 2 + 0.14); g.add(s);
  }
  // step
  const step = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 1.6), lam(0xd8c9a8));
  step.position.set(0, 0.125, d / 2 + 0.8); g.add(step);
  g.position.set(x, 0, z);
  group.add(g);
  return g;
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x9fd8ff);
  scene.fog = new THREE.Fog(0xa9dcff, 70, 150);

  const hemi = new THREE.HemisphereLight(0xdff3ff, 0x6aa55c, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.55);
  sun.position.set(30, 50, 20);
  scene.add(sun);

  const world = new THREE.Group();
  scene.add(world);

  // Ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), lam(0x86c96f));
  ground.rotation.x = -Math.PI / 2;
  world.add(ground);

  // Plaza
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 0.08, 32), lam(0xecd9b0));
  plaza.position.y = 0.04; world.add(plaza);
  const ring = new THREE.Mesh(new THREE.RingGeometry(9.6, 10.4, 40), new THREE.MeshBasicMaterial({ color: 0xd9b77a, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.1; world.add(ring);

  // Roads
  pathStrip(world, 0, -11, 0, -28, 4.2);
  pathStrip(world, 9, -1.5, 22, 6, 3.8);
  pathStrip(world, -9, -1.5, -22, 6, 3.8);
  pathStrip(world, 0, 11, 0, 33.5, 4.2);
  pathStrip(world, 8, -7, 24, -19, 3);
  pathStrip(world, -8, -7, -24, -19, 3);

  // Fountain
  const fountain = new THREE.Group();
  const fBase = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.6, 0.7, 18), lam(0xd7c9ae));
  fBase.position.y = 0.35; fountain.add(fBase);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.15, 18), new THREE.MeshBasicMaterial({ color: 0x4fb6e8 }));
  water.position.y = 0.72; fountain.add(water);
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.6, 10), lam(0xd7c9ae));
  pillar.position.y = 1.5; fountain.add(pillar);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.6, 0.35, 14), lam(0xd7c9ae));
  bowl.position.y = 2.3; fountain.add(bowl);
  const bowlWater = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.12, 14), new THREE.MeshBasicMaterial({ color: 0x7fd3f7 }));
  bowlWater.position.y = 2.48; fountain.add(bowlWater);
  world.add(fountain);

  // Buildings
  building(world, { x: 0, z: -34, w: 26, h: 8.6, d: 12, color: 0xf7e8c6, roof: 0x2c5fd6, sign: 'HABIB ACADEMY', signColor: '#2048c8', signFg: '#ffffff', accent: 0xf2a93b });
  building(world, { x: 30, z: 4, w: 16, h: 7.4, d: 12, color: 0xf6c98f, roof: 0xb5532e, sign: 'HABIB COFFEE & KITCHEN', signColor: '#7a3418', signFg: '#ffe9c7', accent: 0x8a3d1d });
  building(world, { x: -30, z: 4, w: 16, h: 8.4, d: 12, color: 0xc9ecff, roof: 0x1f7fb8, sign: 'HABIB AI', signColor: '#0f3d6b', signFg: '#8fe6ff', accent: 0x1f9fd8 });
  building(world, { x: 0, z: 38, w: 10, h: 5.6, d: 9, color: 0xfbe0d2, roof: 0x9c4f64, sign: 'HOME', signColor: '#9c4f64', signFg: '#ffffff', accent: 0x9c4f64 });

  // Decorative market stalls and community board (future expansion spots)
  building(world, { x: 28, z: -22, w: 8, h: 4.2, d: 6, color: 0xffe3a8, roof: 0xe0743f, sign: 'MARKETPLACE', signColor: '#e0743f', signFg: '#ffffff', accent: 0xe0743f });
  building(world, { x: -28, z: -22, w: 8, h: 4.2, d: 6, color: 0xd8f0d0, roof: 0x3d9a63, sign: 'COMMUNITY', signColor: '#2f7a4d', signFg: '#ffffff', accent: 0x3d9a63 });

  // Trees and lamps
  const treeSpots = [[-14, -12], [14, -12], [-16, 18], [16, 18], [-10, -22], [10, -22], [-40, -8], [40, -8], [-40, 22], [40, 22], [-14, 34], [14, 34], [20, 30], [-20, 30], [44, -18], [-44, -18]];
  treeSpots.forEach(([x, z], i) => tree(world, x, z, 0.9 + (i % 3) * 0.15));
  [[-8, 8], [8, 8], [-8, -8], [8, -8], [0, 16], [0, -16], [20, 12], [-20, 12], [20, -6], [-20, -6], [0, 26], [0, -22]].forEach(([x, z]) => lamp(world, x, z));

  // Flower patches for colour
  const flowerColors = [0xff6f91, 0xffd166, 0xff8c42, 0xc084fc];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const r = 12.2 + (i % 3) * 0.9;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), lam(flowerColors[i % flowerColors.length]));
    f.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
    world.add(f);
  }

  // HABIB at the AI center entrance
  const habib = createHabib(1.12);
  habib.root.position.set(-28.2, 0, 15.2);
  habib.root.rotation.y = Math.PI + 0.25; // face the square / player
  world.add(habib.root);

  // NPCs
  const npcs = [];
  const npcDefs = [
    { x: -5.5, z: -22.5, shirt: 0xd94f70, rot: 0.4 },
    { x: 26.5, z: 14.5, shirt: 0x2f9e8f, rot: -0.5 },
    { x: 5.2, z: 2.2, shirt: 0xf2a93b, rot: -1.2 },
    { x: 5.8, z: 31.5, shirt: 0x7c5cd6, rot: 0.2 },
  ];
  for (const d of npcDefs) {
    const rig = createCharacter({ shirt: d.shirt, pantsPattern: false });
    rig.root.position.set(d.x, 0, d.z);
    rig.root.rotation.y = d.rot;
    world.add(rig.root);
    npcs.push(rig);
  }

  const zones = [
    { id: 'academy', kind: 'academy', x: 0, z: -26.5, r: 6.2 },
    { id: 'cafe', kind: 'cafe', x: 30, z: 11.5, r: 5.0 },
    { id: 'ai', kind: 'ai', x: -30, z: 11.5, r: 5.0 },
    { id: 'home', kind: 'home', x: 0, z: 34.5, r: 4.6 },
  ];

  // Circular blockers around solid objects
  const blockers = [
    { x: 0, z: -34, r: 11.2 },
    { x: 30, z: 4, r: 8.2 },
    { x: -30, z: 4, r: 8.2 },
    { x: 0, z: 38, r: 5.4 },
    { x: 28, z: -22, r: 4.9 },
    { x: -28, z: -22, r: 4.9 },
    { x: 0, z: 0, r: 2.7 },
  ];

  // Visual markers at interaction spots (small glowing rings)
  for (const z of zones) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.2, 24), new THREE.MeshBasicMaterial({ color: 0xfff3a0, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    m.rotation.x = -Math.PI / 2; m.position.set(z.x, 0.07, z.z);
    world.add(m);
  }

  const tmpColor = new THREE.Color();
  let markerPulse = 0;
  const update = (dt, time, talking = false) => {
    markerPulse += dt;
    const waveOn = Math.sin(time * 0.6) > 0.2;
    habib.update(dt, 0, talking ? 'talk' : waveOn ? 'wave' : 'idle');
    for (const n of npcs) n.update(dt, 0, 'idle');
    fountain.rotation.y += dt * 0.3;
    world.children.forEach((c) => {});
    // gentle pulse of zone rings
    const s = 1 + Math.sin(markerPulse * 3) * 0.08;
    for (const c of world.children) {
      if (c.geometry && c.geometry.type === 'RingGeometry') c.scale.setScalar(s);
    }
  };

  return { zones, blockers, npcs, habib, update, sun, hemi };
}
