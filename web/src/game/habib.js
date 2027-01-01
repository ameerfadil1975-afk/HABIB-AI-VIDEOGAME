// Official HABIB character rig and reusable NPC builder (low-poly, mobile friendly).
// Fixed look: friendly boy, dark eyes, black cap, royal-blue top, purple patterned trousers.
import * as THREE from 'three';

const SKIN = 0xe9b58f;
const SHIRT = 0x2148c8; // royal blue
const PANTS = 0x6a2f9e; // purple
const CAP = 0x15151a;   // black
const GOLD = 0xf2c14e;

let pantsTexture = null;
function getPantsTexture() {
  if (pantsTexture) return pantsTexture;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#6a2f9e'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#9b5bd6';
  for (let y = 8; y < 64; y += 16) {
    for (let x = 8; x < 64; x += 16) {
      g.beginPath();
      g.moveTo(x, y - 4); g.lineTo(x + 4, y); g.lineTo(x, y + 4); g.lineTo(x - 4, y); g.closePath();
      g.fill();
    }
  }
  pantsTexture = new THREE.CanvasTexture(c);
  pantsTexture.magFilter = THREE.NearestFilter;
  return pantsTexture;
}

function mat(color, opts = {}) { return new THREE.MeshLambertMaterial({ color, ...opts }); }

export function createCharacter(opts = {}) {
  const shirt = opts.shirt ?? SHIRT;
  const pantsTex = opts.pantsPattern === false ? null : getPantsTexture();
  const root = new THREE.Group();
  const body = new THREE.Group(); // bobs and leans
  root.add(body);

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.48, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02;
  root.add(shadow);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.82, 0.42), mat(shirt));
  torso.position.y = 1.26;
  body.add(torso);

  // collar and trim
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.1, 0.44), mat(GOLD));
  collar.position.y = 1.66;
  body.add(collar);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.02), mat(GOLD));
  placket.position.set(0, 1.3, 0.215);
  body.add(placket);

  // head
  const head = new THREE.Group();
  head.position.y = 2.04;
  body.add(head);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), mat(SKIN));
  head.add(face);
  // ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), mat(SKIN));
    ear.position.set(0.35 * s, 0, 0); head.add(ear);
  }
  // dark eyes
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), mat(0x141414));
    eye.position.set(0.13 * s, 0.05, 0.33); head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.02), mat(0x1c1c1c));
    brow.position.set(0.13 * s, 0.16, 0.33); head.add(brow);
  }
  // smile
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 12, Math.PI), mat(0x7a3b2e));
  smile.rotation.z = Math.PI; smile.position.set(0, -0.08, 0.34); head.add(smile);
  // black traditional cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.17, 16), mat(CAP));
  cap.position.y = 0.27; head.add(cap);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(CAP));
  capTop.position.y = 0.34; capTop.scale.y = 0.5; head.add(capTop);
  // black hair under cap
  const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.1, 16), mat(0x101014));
  hair.position.y = 0.17; head.add(hair);

  // arms with shoulder pivots
  const armGeo = new THREE.BoxGeometry(0.2, 0.68, 0.22);
  function makeArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(0.47 * side, 1.6, 0);
    const arm = new THREE.Mesh(armGeo, mat(shirt));
    arm.position.y = -0.3; pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat(SKIN));
    hand.position.y = -0.68; pivot.add(hand);
    body.add(pivot);
    return pivot;
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // legs with hip pivots
  const pantsMat = pantsTex ? new THREE.MeshLambertMaterial({ map: pantsTex }) : mat(PANTS);
  function makeLeg(side) {
    const pivot = new THREE.Group();
    pivot.position.set(0.19 * side, 0.86, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.72, 0.28), pantsMat);
    leg.position.y = -0.36; pivot.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.42), mat(0x22252b));
    shoe.position.set(0, -0.78, 0.06); pivot.add(shoe);
    body.add(pivot);
    return pivot;
  }
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  if (opts.scale) root.scale.setScalar(opts.scale);

  const rig = { root, body, head, leftArm, rightArm, leftLeg, rightLeg, phase: Math.random() * 6, time: 0 };
  rig.update = (dt, moveSpeed = 0, state = 'idle') => {
    rig.time += dt;
    const t = rig.time;
    if (state === 'jump') {
      rig.leftLeg.rotation.x = -0.5; rig.rightLeg.rotation.x = 0.35;
      rig.leftArm.rotation.x = -1.1; rig.rightArm.rotation.x = -1.1;
      rig.body.position.y = 0;
      return;
    }
    if (state === 'wave') {
      rig.phase += dt * 2;
      rig.leftLeg.rotation.x = 0; rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = 0; rig.leftArm.rotation.z = 0;
      rig.rightArm.rotation.x = -2.5; rig.rightArm.rotation.z = -0.25 + Math.sin(t * 8) * 0.35;
      rig.body.position.y = Math.sin(t * 3) * 0.02;
      rig.head.rotation.y = Math.sin(t * 2) * 0.08;
      return;
    }
    if (state === 'talk') {
      rig.phase += dt * 2;
      rig.leftLeg.rotation.x = 0; rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = Math.sin(t * 3) * 0.15; rig.leftArm.rotation.z = 0.08;
      rig.rightArm.rotation.x = -0.9 + Math.sin(t * 5) * 0.25; rig.rightArm.rotation.z = -0.25;
      rig.head.rotation.x = Math.sin(t * 6) * 0.06;
      rig.head.rotation.y = Math.sin(t * 1.5) * 0.1;
      rig.body.position.y = 0;
      return;
    }
    if (state === 'cheer') {
      rig.phase += dt * 2;
      const hop = Math.abs(Math.sin(t * 7)) * 0.12;
      rig.body.position.y = hop;
      rig.leftArm.rotation.x = -2.6; rig.rightArm.rotation.x = -2.6;
      rig.leftArm.rotation.z = 0.3; rig.rightArm.rotation.z = -0.3;
      rig.head.rotation.x = 0; rig.head.rotation.y = 0;
      return;
    }
    rig.rightArm.rotation.z = 0;
    rig.head.rotation.x = 0; rig.head.rotation.y = 0;
    if (moveSpeed > 0.1) {
      const run = moveSpeed > 6.2;
      rig.phase += dt * (run ? 11 : 7.5);
      const amp = run ? 0.95 : 0.6;
      const s = Math.sin(rig.phase);
      rig.leftLeg.rotation.x = s * amp;
      rig.rightLeg.rotation.x = -s * amp;
      rig.leftArm.rotation.x = -s * amp * 0.9;
      rig.rightArm.rotation.x = s * amp * 0.9;
      rig.body.position.y = Math.abs(Math.cos(rig.phase)) * (run ? 0.09 : 0.04);
      rig.body.rotation.x = run ? 0.3 : 0.12;
      rig.head.rotation.x = run ? -0.28 : -0.1;
    } else {
      rig.phase += dt * 2.5;
      const s = Math.sin(rig.phase);
      rig.leftLeg.rotation.x = 0; rig.rightLeg.rotation.x = 0;
      rig.leftArm.rotation.x = s * 0.05; rig.rightArm.rotation.x = -s * 0.05;
      rig.body.position.y = s * 0.015;
      rig.body.rotation.x = 0;
    }
  };
  return rig;
}

export function createHabib(scale = 1.12) {
  return createCharacter({ shirt: SHIRT, pantsPattern: true, scale });
}
