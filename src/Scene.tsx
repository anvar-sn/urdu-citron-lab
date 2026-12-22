import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  getLevelBiome,
  HALL_BIOMES,
  type GameState,
  type HallBiome,
  type ItemKind,
  type Level,
  type ObstacleKind,
  type RobotModelKind,
} from './game';

export type SceneProps = {
  level: Level;
  state: GameState;
  robotModel?: RobotModelKind;
  cameraAngle: number; // 0, 1, 2, 3 (90-degree isometric steps)
  quality: 'high' | 'low';
  motion: boolean;
  errorPulse: number;
};

type FaceMood = 'normal' | 'blink' | 'glanceL' | 'glanceR' | 'happy' | 'error';

type RobotParts = {
  kind: RobotModelKind;
  root: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group | null;
  tailGroup: THREE.Group | null;
  earLeft: THREE.Object3D | null;
  earRight: THREE.Object3D | null;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  backLeftLeg: THREE.Group | null;
  backRightLeg: THREE.Group | null;
  hoverShadow: THREE.Mesh | null;
  thrusterMats: THREE.MeshBasicMaterial[];
  rotors: THREE.Object3D[];
  beacon: THREE.Object3D | null;
  carriedCartridge: THREE.Group;
  carriedCat: THREE.Group;
  carriedBattery: THREE.Group;
  carriedCoffee: THREE.Group;
  carriedCable: THREE.Group;
  carriedEsp32: THREE.Group;
  visorMat: THREE.MeshBasicMaterial;
  antennaMat: THREE.MeshStandardMaterial;
  faceTextures: Record<FaceMood, THREE.CanvasTexture>;
};

// ============================================================================
// PROCEDURAL CANVAS TEXTURES
// ============================================================================

function createBewareAcidTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  // Dark teal industrial poster base
  ctx.fillStyle = '#0d1a20';
  ctx.fillRect(0, 0, 256, 320);

  // Outer metallic frame & hazard border
  ctx.strokeStyle = '#6ad4c5';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 300);

  ctx.fillStyle = '#142a30';
  ctx.fillRect(20, 20, 216, 280);

  // Top text: BEWARE ACID
  ctx.fillStyle = '#9be7dc';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BEWARE', 128, 66);
  ctx.fillStyle = '#7bf5a0';
  ctx.font = 'bold 42px "JetBrains Mono", monospace';
  ctx.fillText('ACID', 128, 110);

  // Acid puddle splash at bottom
  const grad = ctx.createRadialGradient(128, 252, 10, 128, 252, 85);
  grad.addColorStop(0, '#a8ff8e');
  grad.addColorStop(0.65, '#4ade80');
  grad.addColorStop(1, 'rgba(34,197,94,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(128, 256, 86, 30, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bubbles & fumes
  ctx.fillStyle = '#d9ffcf';
  for (const [bx, by, r] of [
    [82, 245, 7],
    [164, 248, 9],
    [120, 262, 6],
    [146, 232, 5],
    [98, 224, 4],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cute slipping mini-robot pictogram
  ctx.save();
  ctx.translate(128, 194);
  ctx.rotate(-0.24);
  ctx.fillStyle = '#d8eef2';
  ctx.fillRect(-30, -34, 60, 52);
  ctx.fillStyle = '#0d1a20';
  ctx.fillRect(-20, -24, 40, 28);
  // Surprised eyes
  ctx.fillStyle = '#7bf5e8';
  ctx.fillRect(-12, -16, 7, 10);
  ctx.fillRect(5, -16, 7, 10);
  ctx.fillRect(-5, -2, 10, 4);
  // Antenna
  ctx.fillStyle = '#7bf5e8';
  ctx.fillRect(-3, -46, 6, 12);
  ctx.beginPath();
  ctx.arc(0, -48, 6, 0, Math.PI * 2);
  ctx.fill();
  // Little limbs flailing
  ctx.strokeStyle = '#d8eef2';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-30, -10);
  ctx.lineTo(-52, -26);
  ctx.moveTo(30, -10);
  ctx.lineTo(54, -22);
  ctx.moveTo(-14, 18);
  ctx.lineTo(-28, 42);
  ctx.moveTo(14, 18);
  ctx.lineTo(30, 38);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoomStencilTexture(roomCode: string, accentHex = '#9be7dc'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 96);
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.52;
  ctx.font = 'bold 50px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(roomCode, 128, 48);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

type BiomeVisualPalette = {
  sceneBg: string;
  tileA: number;
  tileB: number;
  wallColor: number;
  wallTop: number;
  plinth: number;
  ledStrip: number;
  keyLight: number;
  rimLight: number;
  hemiSky: number;
  hemiGround: number;
  particleHex: number;
};

const BIOME_PALETTES: Record<HallBiome, BiomeVisualPalette> = {
  drone_arena: {
    sceneBg: '#071220',
    tileA: 0x526478,
    tileB: 0x47586b,
    wallColor: 0x3b4d61,
    wallTop: 0x6f8ca8,
    plinth: 0x0d1826,
    ledStrip: 0x38bdf8,
    keyLight: 0xe8f6ff,
    rimLight: 0x38bdf8,
    hemiSky: 0xbae6fd,
    hemiGround: 0x102033,
    particleHex: 0x7dd3fc,
  },
  sapper_zone: {
    sceneBg: '#120e08',
    tileA: 0x575249,
    tileB: 0x4a463e,
    wallColor: 0x454038,
    wallTop: 0x8f7a52,
    plinth: 0x1a150e,
    ledStrip: 0xf59e0b,
    keyLight: 0xfff4db,
    rimLight: 0xf97316,
    hemiSky: 0xfde68a,
    hemiGround: 0x241b0f,
    particleHex: 0xfbbf24,
  },
  humanoid_ai: {
    sceneBg: '#071410',
    tileA: 0x456151,
    tileB: 0x3b5446,
    wallColor: 0x3d5447,
    wallTop: 0x678a75,
    plinth: 0x112018,
    ledStrip: 0x4ade80,
    keyLight: 0xfff8dc,
    rimLight: 0x4ade80,
    hemiSky: 0xd9f99d,
    hemiGround: 0x14261c,
    particleHex: 0x86efac,
  },
  iot_hardware: {
    sceneBg: '#120d0a',
    tileA: 0x5e4f44,
    tileB: 0x51433a,
    wallColor: 0x4b3f37,
    wallTop: 0x8f7562,
    plinth: 0x1c1410,
    ledStrip: 0xfbbf24,
    keyLight: 0xffedd5,
    rimLight: 0x38e89e,
    hemiSky: 0xfde68a,
    hemiGround: 0x241913,
    particleHex: 0xfcd34d,
  },
  server_software: {
    sceneBg: '#060c18',
    tileA: 0x26384d,
    tileB: 0x1e2d3f,
    wallColor: 0x223247,
    wallTop: 0x3f5b7d,
    plinth: 0x0c1320,
    ledStrip: 0x818cf8,
    keyLight: 0xdbeafe,
    rimLight: 0x818cf8,
    hemiSky: 0x93c5fd,
    hemiGround: 0x0f172a,
    particleHex: 0x60a5fa,
  },
  urdu_observatory: {
    sceneBg: '#070b1a',
    tileA: 0x263561,
    tileB: 0x1e2b50,
    wallColor: 0x212f57,
    wallTop: 0x6e85c9,
    plinth: 0x0c1229,
    ledStrip: 0xf472b6,
    keyLight: 0xfff1f2,
    rimLight: 0xfbbf24,
    hemiSky: 0xfbcfe8,
    hemiGround: 0x111936,
    particleHex: 0xfde047,
  },
};

function createHallMonitorTexture(biome: HallBiome, roomCode: string): THREE.CanvasTexture {
  const meta = HALL_BIOMES[biome];
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 160;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#09111d';
  ctx.fillRect(0, 0, 384, 160);
  ctx.strokeStyle = meta.accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 372, 148);

  // Header strip
  ctx.fillStyle = meta.accentHex;
  ctx.globalAlpha = 0.2;
  ctx.fillRect(10, 10, 364, 34);
  ctx.globalAlpha = 1;

  ctx.fillStyle = meta.accentHex;
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.fillText(`FLOOR 0${meta.floorNum} // ${roomCode}`, 22, 33);

  // Main neon hall title
  ctx.fillStyle = '#f8fafc';
  ctx.shadowColor = meta.accentHex;
  ctx.shadowBlur = 14;
  ctx.font = '900 32px "JetBrains Mono", monospace';
  ctx.fillText(meta.banner, 22, 88);
  ctx.shadowBlur = 0;

  // Live telemetry equalizer bars at bottom
  for (let i = 0; i < 16; i++) {
    const bh = 12 + ((i * 19 + meta.floorNum * 11) % 28);
    ctx.fillStyle = i % 3 === 0 ? '#f8fafc' : meta.accentHex;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(22 + i * 21, 142 - bh, 14, bh);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildEspressoBar(): THREE.Group {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x3b2a22, roughness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ec, roughness: 0.25, metalness: 0.7 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.56, 0.3), baseMat);
  counter.position.y = 0.28;
  counter.castShadow = true;
  g.add(counter);

  const machine = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.22), chromeMat);
  machine.position.set(-0.08, 0.73, 0);
  machine.castShadow = true;
  g.add(machine);

  const gauge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.02), glowMat);
  gauge.position.set(-0.08, 0.8, 0.115);
  g.add(gauge);

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.04, 0.1, 10),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 })
  );
  cup.position.set(0.2, 0.61, 0.02);
  g.add(cup);
  return g;
}

function buildHoloBeacon(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: 0x1c2536, roughness: 0.4, metalness: 0.6 })
  );
  ped.position.y = 0.11;
  g.add(ped);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  core.position.y = 0.64;
  core.name = 'holoCore';
  g.add(core);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.022, 8, 28),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  ring.position.y = 0.64;
  ring.rotation.x = Math.PI / 3;
  ring.name = 'holoRing';
  g.add(ring);

  return g;
}

function createAcidTileTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Dark metallic rim
  ctx.fillStyle = '#1b2726';
  ctx.fillRect(0, 0, 256, 256);

  // Glowing toxic green center
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 118);
  grad.addColorStop(0, '#c6ffbe');
  grad.addColorStop(0.55, '#7ff58f');
  grad.addColorStop(0.88, '#38c76b');
  grad.addColorStop(1, '#1b6e42');
  ctx.fillStyle = grad;
  ctx.fillRect(16, 16, 224, 224);

  // Stylized geometric pixel bubbles like screenshots
  ctx.fillStyle = 'rgba(240, 255, 232, 0.72)';
  for (const [x, y, w, h] of [
    [48, 52, 26, 26],
    [166, 62, 30, 30],
    [98, 134, 34, 28],
    [54, 174, 22, 22],
    [172, 168, 26, 26],
  ]) {
    ctx.fillRect(x, y, w, h);
  }
  ctx.fillStyle = 'rgba(38, 160, 88, 0.45)';
  for (const [x, y, w, h] of [
    [118, 44, 22, 18],
    [40, 118, 28, 22],
    [182, 120, 24, 24],
    [114, 192, 32, 18],
  ]) {
    ctx.fillRect(x, y, w, h);
  }

  // Corner hazard brackets
  ctx.strokeStyle = '#12221c';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 224, 224);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createServerFrontTexture(seed: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#141b24';
  ctx.fillRect(0, 0, 128, 256);

  // Horizontal server blades
  for (let row = 0; row < 5; row++) {
    const y = 14 + row * 47;
    ctx.fillStyle = '#1f2936';
    ctx.fillRect(10, y, 108, 38);
    ctx.strokeStyle = '#0c1118';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, y, 108, 38);

    // Vent slots on right
    ctx.fillStyle = '#0e141c';
    for (let s = 0; s < 4; s++) {
      ctx.fillRect(68, y + 6 + s * 7, 40, 4);
    }
  }

  // Bright glowing LED clusters (green / yellow / orange / red)
  const palette = ['#4ade80', '#86efac', '#facc15', '#fb923c', '#f87171', '#38e89e'];
  for (let row = 0; row < 5; row++) {
    const y = 24 + row * 47;
    for (let col = 0; col < 4; col++) {
      const idx = (seed * 7 + row * 5 + col * 3) % 9;
      if (idx < 6) {
        const color = palette[idx];
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fillRect(18 + col * 11, y, 7, 7);
        ctx.fillRect(18 + col * 11, y + 12, 7, 7);
      }
    }
  }
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createKioskScreenTexture(delivered: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#101824';
  ctx.fillRect(0, 0, 128, 256);

  // Header status bar
  ctx.fillStyle = delivered ? '#38e89e' : '#38bdf8';
  ctx.fillRect(12, 14, 104, 16);

  // Diagnostic colored blocks (matches Screenshot #1 kiosk!)
  const blocks = delivered
    ? ['#38e89e', '#4ade80', '#6ee7b7', '#2dd4bf', '#34d399', '#a7f3d0']
    : ['#f472b6', '#38bdf8', '#fb923c', '#a78bfa', '#4ade80', '#facc15'];
  for (let i = 0; i < 12; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    ctx.fillStyle = blocks[i % blocks.length];
    ctx.fillRect(14 + col * 34, 44 + row * 28, 26, 18);
  }

  // Waveform / log lines
  ctx.fillStyle = delivered ? '#4ade80' : '#94a3b8';
  for (let l = 0; l < 4; l++) {
    ctx.fillRect(14, 164 + l * 12, 60 + ((l * 19) % 40), 5);
  }

  // Cartridge slot indicator at bottom
  ctx.fillStyle = '#070b11';
  ctx.fillRect(18, 220, 92, 20);
  ctx.strokeStyle = delivered ? '#38e89e' : '#fb923c';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 220, 92, 20);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRobotFaceTexture(mood: FaceMood): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Dark glossy visor background
  ctx.fillStyle = '#0d1522';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle screen bezel
  ctx.strokeStyle = '#24344c';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  if (mood === 'normal' || mood === 'glanceL' || mood === 'glanceR') {
    const shiftX = mood === 'glanceL' ? -12 : mood === 'glanceR' ? 12 : 0;
    ctx.fillStyle = '#8efcf6';
    ctx.strokeStyle = '#8efcf6';
    ctx.shadowColor = '#38e8f8';
    ctx.shadowBlur = 20;
    // Tall expressive glowing cyan eyes
    ctx.beginPath();
    ctx.roundRect(64 + shiftX, 56, 38, 72, 16);
    ctx.roundRect(154 + shiftX, 56, 38, 72, 16);
    ctx.fill();
    // Bright lively specular catchlights inside both eyes (makes Drone & Cyber Dog feel ALIVE!)
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(76 + shiftX, 74, 8, 0, Math.PI * 2);
    ctx.arc(166 + shiftX, 74, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(90 + shiftX, 106, 4.5, 0, Math.PI * 2);
    ctx.arc(180 + shiftX, 106, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Warm friendly smile
    ctx.strokeStyle = '#8efcf6';
    ctx.shadowColor = '#38e8f8';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(128 + shiftX * 0.4, 150, 44, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();
  } else if (mood === 'blink') {
    ctx.strokeStyle = '#8efcf6';
    ctx.shadowColor = '#38e8f8';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    // Natural friendly blink lines
    ctx.beginPath();
    ctx.moveTo(60, 96);
    ctx.quadraticCurveTo(84, 84, 108, 96);
    ctx.moveTo(148, 96);
    ctx.quadraticCurveTo(172, 84, 196, 96);
    ctx.stroke();
    // Friendly smile stays gently glowing
    ctx.beginPath();
    ctx.arc(128, 152, 42, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  } else if (mood === 'happy') {
    ctx.strokeStyle = '#42f59e';
    ctx.shadowColor = '#38e89e';
    ctx.shadowBlur = 20;
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    // ^ ^ eyes
    ctx.beginPath();
    ctx.moveTo(58, 114);
    ctx.lineTo(86, 76);
    ctx.lineTo(114, 114);
    ctx.moveTo(142, 114);
    ctx.lineTo(170, 76);
    ctx.lineTo(198, 114);
    ctx.stroke();
    // Big happy grin
    ctx.beginPath();
    ctx.arc(128, 142, 52, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#ff5a5f';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 20;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    // X X dizzy eyes
    ctx.beginPath();
    ctx.moveTo(64, 70);
    ctx.lineTo(108, 114);
    ctx.moveTo(108, 70);
    ctx.lineTo(64, 114);
    ctx.moveTo(148, 70);
    ctx.lineTo(192, 114);
    ctx.moveTo(192, 70);
    ctx.lineTo(148, 114);
    ctx.stroke();
    // Wavy frown
    ctx.beginPath();
    ctx.arc(128, 206, 40, 1.18 * Math.PI, 1.82 * Math.PI);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDoorSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 80;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 80);
  grad.addColorStop(0, '#96faf4');
  grad.addColorStop(1, '#3bc5c0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 80);
  ctx.fillStyle = '#ecfeff';
  ctx.beginPath();
  ctx.moveTo(64, 14);
  ctx.lineTo(94, 48);
  ctx.lineTo(76, 48);
  ctx.lineTo(76, 68);
  ctx.lineTo(52, 68);
  ctx.lineTo(52, 48);
  ctx.lineTo(34, 48);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// 3D PROP BUILDERS
// ============================================================================

function buildVentGrate(): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.6, metalness: 0.35 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xa6fff9,
    emissive: 0x52f5ec,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.4, 0.08), frameMat);
  group.add(frame);

  const backGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.3), glowMat);
  backGlow.position.z = 0.044;
  group.add(backGlow);

  // Horizontal dark louvers over the bright cyan glow
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.02, 0.04), frameMat);
    slat.position.set(0, i * 0.056, 0.054);
    slat.rotation.x = 0.22;
    group.add(slat);
  }
  return group;
}

function buildDoorway(withGlowStrips: boolean, signTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2d3540, roughness: 0.55, metalness: 0.3 });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x0b1017, roughness: 0.9 });
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });

  // Sleek recessed outer portal frame (flush against wall so it NEVER clips robots/drones!)
  const outer = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.38, 0.14), frameMat);
  outer.position.y = 0.69;
  outer.castShadow = true;
  outer.receiveShadow = true;
  g.add(outer);

  // Dark interior recess
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.2, 0.04), innerMat);
  cavity.position.set(0, 0.6, 0.065);
  g.add(cavity);

  // Optional glowing server-door light bars
  if (withGlowStrips) {
    const barMat = new THREE.MeshStandardMaterial({
      color: 0x92faf4,
      emissive: 0x42e8e0,
      emissiveIntensity: 1.35,
    });
    for (let i = 0; i < 7; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.045, 0.02), barMat);
      bar.position.set(0, 0.16 + i * 0.155, 0.088);
      g.add(bar);
    }
  }

  // Overhead header lightbox sign
  const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.38, 0.08), frameMat);
  signBox.position.set(0, 1.58, 0.02);
  g.add(signBox);

  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.32), signMat);
  signFace.position.set(0, 1.58, 0.064);
  g.add(signFace);

  return g;
}

function buildCrate(kind: 'crate' | 'crate_amber'): THREE.Group {
  const g = new THREE.Group();
  const isAmber = kind === 'crate_amber';

  const frameColor = isAmber ? 0x262c34 : 0x3b444e;
  const panelColor = isAmber ? 0x3b424c : 0x76808a;
  const topColor = isAmber ? 0x515964 : 0xcbd5df;
  const trimColor = isAmber ? 0xd97706 : 0x3b6e68;

  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.65, metalness: 0.25 });
  const panelMat = new THREE.MeshStandardMaterial({ color: panelColor, roughness: 0.55, metalness: 0.18 });
  const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.45, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    emissive: isAmber ? 0x6b3200 : 0x12332f,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  const core = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), frameMat);
  core.position.y = 0.36;
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  // Recessed side panels
  const sideX = new THREE.Mesh(new THREE.BoxGeometry(0.79, 0.56, 0.6), panelMat);
  sideX.position.y = 0.36;
  g.add(sideX);

  const sideZ = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.56, 0.79), panelMat);
  sideZ.position.y = 0.36;
  g.add(sideZ);

  // Bright top lid plate
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.66), topMat);
  lid.position.y = 0.73;
  lid.castShadow = true;
  lid.receiveShadow = true;
  g.add(lid);

  // Corner vertical accent bars
  for (const sx of [-0.365, 0.365]) {
    for (const sz of [-0.365, 0.365]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.06), trimMat);
      post.position.set(sx, 0.37, sz);
      g.add(post);
    }
  }

  return g;
}

function buildServerRack(seed: number): { group: THREE.Group; beaconMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d242e, roughness: 0.55, metalness: 0.4 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x45806f, roughness: 0.45, metalness: 0.3 });
  const topCapMat = new THREE.MeshStandardMaterial({ color: 0x8999a8, roughness: 0.5, metalness: 0.25 });
  const frontTex = createServerFrontTexture(seed);
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    emissiveMap: frontTex,
    emissive: 0xffffff,
    emissiveIntensity: 0.95,
    roughness: 0.35,
  });

  // Base support feet
  for (const sx of [-0.34, 0.34]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.72), bodyMat);
    foot.position.set(sx, 0.04, 0);
    g.add(foot);
  }

  // Main tall cabinet
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.24, 0.62), bodyMat);
  cab.position.y = 0.68;
  cab.castShadow = true;
  cab.receiveShadow = true;
  g.add(cab);

  // Slanted emerald side trim rails (iconic look from Screenshot #1!)
  for (const sx of [-0.385, 0.385]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.18, 0.66), trimMat);
    rail.position.set(sx, 0.68, 0);
    g.add(rail);
  }

  // Slanted top hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 0.66), topCapMat);
  hood.position.set(0, 1.32, 0);
  hood.rotation.x = 0.08;
  hood.castShadow = true;
  g.add(hood);

  // Glowing front & back LED faces (so servers look awesome from every camera angle!)
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.14), frontMat);
  frontFace.position.set(0, 0.68, 0.316);
  g.add(frontFace);

  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.14), frontMat);
  backFace.position.set(0, 0.68, -0.316);
  backFace.rotation.y = Math.PI;
  g.add(backFace);

  // Top glowing violet/blue status beacon
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xa78bfa,
    emissive: 0x8b5cf6,
    emissiveIntensity: 1.5,
  });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 8), bodyMat);
  stem.position.set(-0.22, 1.43, -0.14);
  g.add(stem);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), beaconMat);
  bulb.position.set(-0.22, 1.51, -0.14);
  g.add(bulb);

  return { group: g, beaconMat };
}

function buildDesk(): THREE.Group {
  const g = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d242e, roughness: 0.6, metalness: 0.3 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0x2b3544, roughness: 0.45, metalness: 0.25 });
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.9,
  });

  // Tabletop
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 0.88), topMat);
  top.position.y = 0.62;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Cyan glowing rim strip
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.025, 0.9), stripMat);
  rim.position.y = 0.66;
  g.add(rim);

  // Lower shelf / drawer cabinet
  const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.72), darkMat);
  drawer.position.y = 0.36;
  drawer.castShadow = true;
  g.add(drawer);

  // 4 legs
  for (const sx of [-0.38, 0.38]) {
    for (const sz of [-0.38, 0.38]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.6, 0.07), darkMat);
      leg.position.set(sx, 0.3, sz);
      g.add(leg);
    }
  }

  return g;
}

function buildCartridgeModel(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xe68422,
    emissive: 0x7c3806,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.2,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x191e26, roughness: 0.6, metalness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.8,
  });

  // Thick industrial orange data cartridge
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.38), orangeMat);
  body.castShadow = true;
  g.add(body);

  // Dark connector edge + grip cutouts (matches Screenshot #1 cartridge in robot hands!)
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.1), darkMat);
  edge.position.z = -0.15;
  g.add(edge);

  const label = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.14), darkMat);
  label.position.set(-0.04, 0.005, 0.05);
  g.add(label);

  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.135, 0.05), goldMat);
  chip.position.set(0.12, 0.005, 0.06);
  g.add(chip);

  g.scale.setScalar(scale);
  return g;
}

function buildCyberCatModel(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0x38e89e, emissive: 0x22c55e, emissiveIntensity: 0.9 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  const noseMat = new THREE.MeshBasicMaterial({ color: 0xf472b6 });

  // Cute voxel sitting cat body
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), furMat);
  torso.position.y = 0.14;
  torso.castShadow = true;
  g.add(torso);

  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.05), creamMat);
  belly.position.set(0, 0.12, 0.16);
  g.add(belly);

  // Cyber glowing collar
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.24), collarMat);
  collar.position.set(0, 0.26, 0.08);
  g.add(collar);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.24), furMat);
  head.position.set(0, 0.36, 0.12);
  head.castShadow = true;
  g.add(head);

  // Pointed ears
  for (const sx of [-0.09, 0.09]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 4), furMat);
    ear.position.set(sx, 0.51, 0.12);
    ear.rotation.y = Math.PI / 4;
    g.add(ear);
  }

  // Glowing cyan cat eyes + pink nose
  for (const sx of [-0.06, 0.06]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.02), eyeMat);
    eye.position.set(sx, 0.38, 0.245);
    g.add(eye);
  }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.02), noseMat);
  nose.position.set(0, 0.33, 0.248);
  g.add(nose);

  // Cute raised curved tail
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.055), furMat);
  tail.position.set(0, 0.26, -0.18);
  tail.rotation.x = -0.35;
  g.add(tail);

  g.scale.setScalar(scale);
  return g;
}

function buildBatteryModel(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.8,
  });

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 12), coreMat);
  core.position.y = 0.2;
  core.castShadow = true;
  g.add(core);

  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), capMat);
  botCap.position.y = 0.04;
  g.add(botCap);

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), capMat);
  topCap.position.y = 0.38;
  g.add(topCap);

  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), ringMat);
  tip.position.y = 0.43;
  g.add(tip);

  g.scale.setScalar(scale);
  return g;
}

function buildCatBed(rescued: boolean): { group: THREE.Group; catInside: THREE.Group; rimMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const rimMat = new THREE.MeshStandardMaterial({
    color: rescued ? 0x38e89e : 0xf59e0b,
    emissive: rescued ? 0x16a34a : 0xd97706,
    emissiveIntensity: 0.85,
    roughness: 0.45,
  });
  const cushionMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.18, 16), rimMat);
  base.position.y = 0.09;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.14, 16), cushionMat);
  cushion.position.y = 0.14;
  g.add(cushion);

  const catInside = buildCyberCatModel(0.95);
  catInside.position.y = 0.18;
  catInside.visible = rescued;
  g.add(catInside);

  return { group: g, catInside, rimMat };
}

function buildPottedPlant(): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x064e3b, emissiveIntensity: 0.35, roughness: 0.5 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x15803d, emissiveIntensity: 0.25, roughness: 0.45 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 10), potMat);
  pot.position.y = 0.12;
  pot.castShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 10), soilMat);
  soil.position.y = 0.24;
  g.add(soil);

  // Layered lush voxel leaves (matches Screenshot #4 campus office plants!)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.26, 0.04), i % 2 === 0 ? leafMat1 : leafMat2);
    leaf.position.set(Math.cos(a) * 0.11, 0.36 + (i % 2) * 0.07, Math.sin(a) * 0.11);
    leaf.rotation.y = -a;
    leaf.rotation.z = 0.42;
    leaf.castShadow = true;
    g.add(leaf);
  }
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 6), leafMat2);
  crown.position.y = 0.5;
  crown.castShadow = true;
  g.add(crown);
  return g;
}

function buildWaterCooler(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.15 });
  const jugMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.82,
    roughness: 0.18,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.58, 0.32), bodyMat);
  base.position.y = 0.29;
  base.castShadow = true;
  g.add(base);

  const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 12), jugMat);
  jug.position.y = 0.75;
  g.add(jug);
  return g;
}

function buildCoffeeModel(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0x78350f, emissiveIntensity: 0.45 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x38e89e, emissive: 0x10b981, emissiveIntensity: 0.65 });
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 });

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.28, 12), mugMat);
  cup.position.y = 0.15;
  cup.castShadow = true;
  g.add(cup);

  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.144, 0.132, 0.11, 12), sleeveMat);
  sleeve.position.y = 0.15;
  g.add(sleeve);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 12), coffeeMat);
  top.position.y = 0.285;
  g.add(top);

  // Cute rising steam puffs
  for (let i = 0; i < 2; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.038 - i * 0.008, 8, 8), steamMat);
    puff.position.set(i === 0 ? -0.03 : 0.04, 0.37 + i * 0.09, 0);
    g.add(puff);
  }

  g.scale.setScalar(scale);
  return g;
}

function buildCableModel(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const spoolMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.45 });
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 1.0,
    roughness: 0.3,
  });
  const plugMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.2 });

  const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14), spoolMat);
  bot.position.y = 0.03;
  g.add(bot);

  const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 14), wireMat);
  coil.position.y = 0.13;
  coil.castShadow = true;
  g.add(coil);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14), spoolMat);
  top.position.y = 0.23;
  g.add(top);

  const plug = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.14), plugMat);
  plug.position.set(0.16, 0.14, 0.1);
  g.add(plug);

  g.scale.setScalar(scale);
  return g;
}

function buildEsp32Model(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0c3a5e, roughness: 0.45, metalness: 0.25 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ef, roughness: 0.25, metalness: 0.8 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.78 });
  const ledMat = new THREE.MeshBasicMaterial({ color: 0x38e89e });

  const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.24), pcbMat);
  pcb.position.y = 0.06;
  pcb.castShadow = true;
  g.add(pcb);

  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.14), shieldMat);
  shield.position.set(-0.04, 0.095, 0);
  g.add(shield);

  const usb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.08), shieldMat);
  usb.position.set(0.16, 0.085, 0);
  g.add(usb);

  // Dual gold GPIO header rails
  const pinA = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.024), goldMat);
  pinA.position.set(0, 0.082, 0.095);
  const pinB = pinA.clone();
  pinB.position.z = -0.095;
  g.add(pinA, pinB);

  const wifiLed = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.035), ledMat);
  wifiLed.position.set(0.09, 0.095, 0.04);
  g.add(wifiLed);

  g.scale.setScalar(scale);
  return g;
}

function buildOscilloscopeBench(): THREE.Group {
  const g = new THREE.Group();
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x2b2420, roughness: 0.65 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 });
  const scopeScreen = new THREE.MeshBasicMaterial({ color: 0x38e89e });

  const table = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.54, 0.32), benchMat);
  table.position.y = 0.27;
  table.castShadow = true;
  g.add(table);

  const scope = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.22), bodyMat);
  scope.position.set(-0.1, 0.68, 0);
  scope.castShadow = true;
  g.add(scope);

  const crt = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.16), scopeScreen);
  crt.position.set(-0.14, 0.69, 0.115);
  g.add(crt);

  const miniEsp = buildEsp32Model(0.62);
  miniEsp.position.set(0.18, 0.54, 0.04);
  g.add(miniEsp);
  return g;
}

function buildDroneGateArch(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const left = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.84, 0.06), postMat);
  left.position.set(-0.28, 0.42, 0);
  const right = left.clone();
  right.position.x = 0.28;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.06), neonMat);
  top.position.set(0, 0.84, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 22), neonMat);
  ring.position.set(0, 0.52, 0);
  g.add(left, right, top, ring);
  return g;
}

function buildMineProp(): { group: THREE.Group; domeMat: THREE.MeshStandardMaterial; ringMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1f2733, roughness: 0.5, metalness: 0.55 });
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0xff3b5c,
    emissive: 0xef4444,
    emissiveIntensity: 1.7,
    roughness: 0.2,
  });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.09, 8), baseMat);
  base.position.y = 0.045;
  base.castShadow = true;
  g.add(base);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 16), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.095;
  g.add(ring);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.y = 0.09;
  g.add(dome);

  return { group: g, domeMat, ringMat };
}

function buildGoldBitCoin(): THREE.Group {
  const g = new THREE.Group();
  const coinMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    metalness: 0.65,
    roughness: 0.22,
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.045, 16), coinMat);
  disc.rotation.x = Math.PI / 2;
  g.add(disc);
  return g;
}

function buildKiosk(delivered: boolean): { group: THREE.Group; screenMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.5, metalness: 0.35 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x4b5868, roughness: 0.4, metalness: 0.35 });
  const screenMat = new THREE.MeshBasicMaterial({ map: createKioskScreenTexture(delivered) });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.1, 0.52), rimMat);
  base.position.y = 0.05;
  base.castShadow = true;
  g.add(base);

  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.38, 0.38), bodyMat);
  tower.position.y = 0.74;
  tower.castShadow = true;
  tower.receiveShadow = true;
  g.add(tower);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.12, 0.41), rimMat);
  bezel.position.y = 0.8;
  g.add(bezel);

  // Glowing diagnostic screens on front & side so visible from rotated views
  const frontScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 1.0), screenMat);
  frontScreen.position.set(0, 0.8, 0.21);
  g.add(frontScreen);

  const backScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 1.0), screenMat);
  backScreen.position.set(0, 0.8, -0.21);
  backScreen.rotation.y = Math.PI;
  g.add(backScreen);

  return { group: g, screenMat };
}

function buildRobot(kind: RobotModelKind = 'rover'): RobotParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const rotors: THREE.Object3D[] = [];
  const thrusterMats: THREE.MeshBasicMaterial[] = [];
  let beacon: THREE.Object3D | null = null;
  let headGroup: THREE.Group | null = null;
  let tailGroup: THREE.Group | null = null;
  let earLeft: THREE.Object3D | null = null;
  let earRight: THREE.Object3D | null = null;
  let backLeftLeg: THREE.Group | null = null;
  let backRightLeg: THREE.Group | null = null;
  let hoverShadow: THREE.Mesh | null = null;

  const shellMat = new THREE.MeshStandardMaterial({
    color: kind === 'sapper' ? 0xf59e0b : kind === 'dog' ? 0xf4f7fb : kind === 'drone' ? 0xf1f5f9 : 0xb7c2ce,
    roughness: kind === 'dog' || kind === 'drone' ? 0.24 : 0.38,
    metalness: kind === 'drone' ? 0.32 : kind === 'dog' ? 0.18 : 0.26,
  });
  const darkJointMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.46, metalness: 0.45 });
  const visorFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22, metalness: 0.55 });
  const accentColor =
    kind === 'drone' ? 0x38bdf8 : kind === 'sapper' ? 0xfbbf24 : kind === 'dog' ? 0x3b82f6 : 0x8efcf6;
  const antennaMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.5,
  });

  const faceTextures: Record<FaceMood, THREE.CanvasTexture> = {
    normal: createRobotFaceTexture('normal'),
    blink: createRobotFaceTexture('blink'),
    glanceL: createRobotFaceTexture('glanceL'),
    glanceR: createRobotFaceTexture('glanceR'),
    happy: createRobotFaceTexture('happy'),
    error: createRobotFaceTexture('error'),
  };
  const visorMat = new THREE.MeshBasicMaterial({ map: faceTextures.normal });

  let leftArm = new THREE.Group();
  let rightArm = new THREE.Group();
  let leftLeg = new THREE.Group();
  let rightLeg = new THREE.Group();

  if (kind === 'drone') {
    // 🚁 SLEEK FUTURISTIC LIVELY 3D QUADCOPTER DRONE
    // Expressive blinking cyber-eyes visor pod + sculpted white/carbon hull + prop guards + aviation LEDs!
    hoverShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 20),
      new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.42 })
    );
    hoverShadow.rotation.x = -Math.PI / 2;
    hoverShadow.position.y = 0.012;
    root.add(hoverShadow);

    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x172030, roughness: 0.42, metalness: 0.55 });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    });
    const navGreenMat = new THREE.MeshBasicMaterial({ color: 0x38e89e });
    const navRedMat = new THREE.MeshBasicMaterial({ color: 0xff4d6d });

    // Sculpted aerodynamic lower chassis + rounded pearl-white upper fuselage dome
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.42), carbonMat);
    lowerHull.position.set(0, 0.74, 0);
    lowerHull.castShadow = true;
    body.add(lowerHull);

    const upperShell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), shellMat);
    upperShell.scale.set(0.96, 0.62, 1.12);
    upperShell.position.set(0, 0.83, -0.01);
    upperShell.castShadow = true;
    body.add(upperShell);

    // Glowing cyan spine battery strip along top canopy
    const spineLed = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.24), cyanGlowMat);
    spineLed.position.set(0, 0.97, -0.03);
    body.add(spineLed);

    // Prominent lively front cyber-face pod (angled slightly so expressive blinking eyes shine!)
    const facePod = new THREE.Group();
    facePod.position.set(0, 0.8, 0.22);
    facePod.rotation.x = 0.12;
    const faceBezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.08), visorFrameMat);
    facePod.add(faceBezel);
    const camEye = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.175), visorMat);
    camEye.position.set(0, 0, 0.044);
    facePod.add(camEye);
    // Cute side cyber ear-antennas on the drone face pod
    for (const sx of [-0.175, 0.175]) {
      const earFin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.05), cyanGlowMat);
      earFin.position.set(sx, 0.05, -0.01);
      earFin.rotation.z = sx < 0 ? 0.22 : -0.22;
      facePod.add(earFin);
    }
    body.add(facePod);
    headGroup = facePod;

    // Bottom camera gimbal lens
    const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), carbonMat);
    gimbal.position.set(0, 0.65, 0.08);
    body.add(gimbal);

    // 4 swept carbon-fiber arms + circular prop-guards + aviation LEDs + thruster glow rings!
    const rotorDiscMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    });
    const guardMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.35 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.55 });

    const motorCoords: Array<[number, number, boolean]> = [
      [-0.31, 0.3, true],
      [0.31, 0.3, true],
      [-0.31, -0.3, false],
      [0.31, -0.3, false],
    ];
    for (const [ax, az, isFront] of motorCoords) {
      const armLen = Math.hypot(ax, az);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.038, armLen), carbonMat);
      arm.position.set(ax * 0.52, 0.78, az * 0.52);
      arm.rotation.y = Math.atan2(ax, az);
      arm.castShadow = true;
      body.add(arm);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.09, 12), carbonMat);
      pod.position.set(ax, 0.8, az);
      body.add(pod);

      // Front emerald / Rear crimson real UAV navigation LED on motor pod
      const navLed = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 8, 8),
        isFront ? navGreenMat : navRedMat
      );
      navLed.position.set(ax * 1.14, 0.79, az * 1.14);
      body.add(navLed);

      // Pulsing cyan hover-thruster glow under motor
      const thrMat = new THREE.MeshBasicMaterial({
        color: isFront ? 0x38e89e : 0x38bdf8,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      });
      thrusterMats.push(thrMat);
      const thrRing = new THREE.Mesh(new THREE.RingGeometry(0.045, 0.095, 16), thrMat);
      thrRing.rotation.x = -Math.PI / 2;
      thrRing.position.set(ax, 0.74, az);
      body.add(thrRing);

      // Sleek outer white prop-guard ring
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.014, 8, 22), guardMat);
      guard.rotation.x = Math.PI / 2;
      guard.position.set(ax, 0.85, az);
      body.add(guard);

      // High-speed spinning twin blades + soft motion-blur ring
      const rotorGroup = new THREE.Group();
      rotorGroup.position.set(ax, 0.86, az);
      const bladeA = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.01, 0.032), bladeMat);
      const bladeB = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.01, 0.29), bladeMat);
      const blurDisc = new THREE.Mesh(new THREE.CircleGeometry(0.145, 18), rotorDiscMat);
      blurDisc.rotation.x = -Math.PI / 2;
      const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.025, 10), cyanGlowMat);
      rotorGroup.add(bladeA, bladeB, blurDisc, hubCap);
      body.add(rotorGroup);
      rotors.push(rotorGroup);
    }

    // Sleek articulated landing skids with struts
    for (const sx of [-0.16, 0.16]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 8), carbonMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.58, 0);
      body.add(skid);
      for (const sz of [-0.11, 0.11]) {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), carbonMat);
        strut.position.set(sx * 0.85, 0.66, sz);
        strut.rotation.z = sx < 0 ? -0.25 : 0.25;
        body.add(strut);
      }
    }
    body.add(leftArm, rightArm);
    root.add(leftLeg, rightLeg);
  } else if (kind === 'sapper') {
    // 🚜 REAL 3D EOD SAPPER ROBOT (Tracked chassis, hazard beacon, heavy EOD defusal claw!)
    for (const sx of [-0.26, 0.26]) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.68), darkJointMat);
      tread.position.set(sx, 0.13, 0);
      tread.castShadow = true;
      root.add(tread);
    }

    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.56), shellMat);
    hull.position.y = 0.34;
    hull.castShadow = true;
    hull.receiveShadow = true;
    body.add(hull);

    // Hazard visor faceplate
    const visorBezel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.05), visorFrameMat);
    visorBezel.position.set(0, 0.36, 0.28);
    body.add(visorBezel);
    const visorPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.16), visorMat);
    visorPlane.position.set(0, 0.36, 0.308);
    body.add(visorPlane);

    // Rotating amber EOD warning beacon on top
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(-0.14, 0.56, -0.1);
    const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 10), antennaMat);
    beaconGroup.add(beaconDome);
    body.add(beaconGroup);
    beacon = beaconGroup;

    // Articulated heavy EOD manipulator arms
    const makeEodArm = (side: -1 | 1) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.25, 0.42, 0.14);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.42), darkJointMat);
      boom.position.set(0, 0.02, 0.2);
      boom.castShadow = true;
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.12), shellMat);
      jaw.position.set(0, 0.02, 0.44);
      arm.add(boom, jaw);
      return arm;
    };
    leftArm = makeEodArm(-1);
    rightArm = makeEodArm(1);
    body.add(leftArm, rightArm);
    root.add(leftLeg, rightLeg);
  } else if (kind === 'dog') {
    // 🐕 FUTURISTIC 3D CYBER PUPPY / ROBOT DOG (White pearl shell, cobalt blue collar, spherical omni-wheel paws, wagging tail & lively blinking visor eyes!)
    const blueMetalMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.65,
    });
    const cyanLedMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    });
    const noseMat = new THREE.MeshStandardMaterial({ color: 0x0b111c, roughness: 0.18, metalness: 0.4 });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.3 });

    // Sleek rounded canine torso (Capsule rotated horizontally along +Z)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.34, 10, 18), shellMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.38, -0.02);
    torso.castShadow = true;
    torso.receiveShadow = true;
    body.add(torso);

    // Dark sculpted belly / chest armor plate
    const chestArmor = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), darkJointMat);
    chestArmor.scale.set(0.95, 0.82, 1.05);
    chestArmor.position.set(0, 0.34, 0.12);
    body.add(chestArmor);

    // Metallic cobalt-blue collar ring + glowing circular chest core medallion
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.032, 10, 20), blueMetalMat);
    collar.rotation.x = Math.PI / 2 - 0.35;
    collar.position.set(0, 0.51, 0.16);
    body.add(collar);

    const chestMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.024, 14), cyanLedMat);
    chestMedallion.rotation.x = Math.PI / 2;
    chestMedallion.position.set(0, 0.41, 0.265);
    body.add(chestMedallion);

    // Blue cyber accent stripes along both flanks
    for (const sx of [-0.152, 0.152]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.036, 0.26), blueMetalMat);
      stripe.position.set(sx, 0.4, -0.04);
      body.add(stripe);
    }

    // Adorable Expressive Robot Puppy Head Group (bobs & tilts playfully!)
    const head = new THREE.Group();
    head.position.set(0, 0.65, 0.19);
    body.add(head);
    headGroup = head;

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.185, 18, 16), shellMat);
    cranium.scale.set(0.98, 0.95, 1.04);
    cranium.castShadow = true;
    head.add(cranium);

    // Cute rounded snout + glossy black button puppy nose
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), shellMat);
    snout.scale.set(1.02, 0.82, 1.18);
    snout.position.set(0, -0.045, 0.155);
    snout.castShadow = true;
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), noseMat);
    nose.scale.set(1.18, 0.85, 0.9);
    nose.position.set(0, -0.015, 0.275);
    head.add(nose);

    // Sleek glossy black curved visor + lively blinking cyan eyes!
    const visorShell = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.145, 0.1), visorFrameMat);
    visorShell.position.set(0, 0.045, 0.13);
    head.add(visorShell);

    const visorPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.125), visorMat);
    visorPlane.position.set(0, 0.045, 0.184);
    head.add(visorPlane);

    // Pointed futuristic white/charcoal puppy ears with cobalt-blue headphone-ring joints!
    const makeDogEar = (side: -1 | 1) => {
      const earG = new THREE.Group();
      earG.position.set(side * 0.165, 0.06, -0.01);
      const jointRing = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.036, 14), blueMetalMat);
      jointRing.rotation.z = Math.PI / 2;
      earG.add(jointRing);
      const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.2, 8), shellMat);
      earOuter.scale.set(0.55, 1.0, 1.05);
      earOuter.position.set(side * 0.018, 0.115, -0.01);
      earOuter.rotation.z = side * -0.18;
      earOuter.castShadow = true;
      earG.add(earOuter);
      const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.15, 8), innerEarMat);
      earInner.scale.set(0.45, 1.0, 0.85);
      earInner.position.set(side * 0.012, 0.11, 0.018);
      earInner.rotation.z = side * -0.18;
      earG.add(earInner);
      return earG;
    };
    earLeft = makeDogEar(-1);
    earRight = makeDogEar(1);
    head.add(earLeft, earRight);

    // Playful wagging cyber tail at rear!
    const tail = new THREE.Group();
    tail.position.set(0, 0.44, -0.25);
    const tailShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.034, 0.22, 10), darkJointMat);
    tailShaft.position.set(0, 0.09, -0.07);
    tailShaft.rotation.x = -0.68;
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), cyanLedMat);
    tailTip.position.set(0, 0.18, -0.14);
    tail.add(tailShaft, tailTip);
    body.add(tail);
    tailGroup = tail;

    // 4 Articulated Quadruped Legs with Spherical Omni-Wheel Paws (exact Screenshot 2 look!)
    const makeDogLeg = (sx: -1 | 1, sz: number) => {
      const leg = new THREE.Group();
      leg.position.set(sx * 0.185, 0.34, sz);
      // Shoulder hub
      const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.05, 12), blueMetalMat);
      hip.rotation.z = Math.PI / 2;
      leg.add(hip);
      // White leg strut
      const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.15, 6, 10), shellMat);
      limb.position.set(0, -0.12, sz > 0 ? 0.03 : -0.03);
      limb.rotation.x = sz > 0 ? -0.18 : 0.18;
      limb.castShadow = true;
      leg.add(limb);
      // Dark knee joint cap
      const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.06, 10), darkJointMat);
      knee.rotation.z = Math.PI / 2;
      knee.position.set(0, -0.12, sz > 0 ? 0.04 : -0.04);
      leg.add(knee);
      // Spherical white omni-wheel paw with glossy dark center wheel tread!
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), shellMat);
      paw.position.set(0, -0.255, sz > 0 ? 0.065 : -0.055);
      paw.castShadow = true;
      leg.add(paw);
      const treadRing = new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.013, 8, 18), darkJointMat);
      treadRing.rotation.y = Math.PI / 2;
      treadRing.position.copy(paw.position);
      leg.add(treadRing);
      return leg;
    };

    leftLeg = makeDogLeg(-1, 0.16); // Front-Left
    rightLeg = makeDogLeg(1, 0.16); // Front-Right
    backLeftLeg = makeDogLeg(-1, -0.17); // Back-Left
    backRightLeg = makeDogLeg(1, -0.17); // Back-Right
    root.add(leftLeg, rightLeg, backLeftLeg, backRightLeg);
    body.add(leftArm, rightArm);
  } else {
    // 🤖 CLASSIC CITRON-MINI ROVER BOT
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.6, 0.46), shellMat);
    torso.position.y = 0.66;
    torso.castShadow = true;
    torso.receiveShadow = true;
    body.add(torso);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.38), shellMat);
    topCap.position.y = 0.975;
    body.add(topCap);

    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.12), darkJointMat);
    backpack.position.set(0, 0.65, -0.26);
    backpack.castShadow = true;
    body.add(backpack);

    const visorBezel = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.44, 0.05), visorFrameMat);
    visorBezel.position.set(0, 0.67, 0.225);
    body.add(visorBezel);

    const visorPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), visorMat);
    visorPlane.position.set(0, 0.67, 0.252);
    body.add(visorPlane);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.16, 10), darkJointMat);
    stem.position.set(0, 1.07, 0);
    body.add(stem);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), antennaMat);
    bulb.position.set(0, 1.18, 0);
    body.add(bulb);

    const makeArm = (side: -1 | 1) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.31, 0.62, 0.04);
      const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), darkJointMat);
      shoulder.rotation.z = Math.PI / 2;
      arm.add(shoulder);
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.34), shellMat);
      upper.position.set(side * 0.02, -0.02, 0.17);
      upper.castShadow = true;
      arm.add(upper);
      const clawTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.11), darkJointMat);
      clawTop.position.set(side * 0.02, 0.02, 0.36);
      arm.add(clawTop);
      const clawBot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.11), darkJointMat);
      clawBot.position.set(side * 0.02, -0.06, 0.36);
      arm.add(clawBot);
      return arm;
    };

    leftArm = makeArm(-1);
    rightArm = makeArm(1);
    body.add(leftArm, rightArm);

    const makeLeg = (side: -1 | 1) => {
      const leg = new THREE.Group();
      leg.position.set(side * 0.14, 0.34, 0);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.09), shellMat);
      shin.position.y = -0.14;
      shin.castShadow = true;
      leg.add(shin);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.22), darkJointMat);
      foot.position.set(0, -0.31, 0.04);
      foot.castShadow = true;
      leg.add(foot);
      return leg;
    };

    leftLeg = makeLeg(-1);
    rightLeg = makeLeg(1);
    root.add(leftLeg, rightLeg);
  }

  // Carried item models attached cleanly to EVERY robot model (Cyber Dog carries on its sleek back saddle!)
  const carryY = kind === 'drone' ? 0.56 : kind === 'dog' ? 0.57 : kind === 'sapper' ? 0.44 : 0.52;
  const carryZ = kind === 'drone' ? 0.0 : kind === 'dog' ? -0.06 : 0.5;

  const carriedCartridge = buildCartridgeModel(1.0);
  carriedCartridge.position.set(0, carryY + 0.04, carryZ);
  carriedCartridge.visible = false;
  body.add(carriedCartridge);

  const carriedCat = buildCyberCatModel(0.9);
  carriedCat.position.set(0, carryY - 0.05, carryZ);
  carriedCat.visible = false;
  body.add(carriedCat);

  const carriedBattery = buildBatteryModel(0.86);
  carriedBattery.position.set(0, carryY - 0.05, carryZ);
  carriedBattery.visible = false;
  body.add(carriedBattery);

  const carriedCoffee = buildCoffeeModel(0.92);
  carriedCoffee.position.set(0, carryY - 0.03, carryZ);
  carriedCoffee.visible = false;
  body.add(carriedCoffee);

  const carriedCable = buildCableModel(0.92);
  carriedCable.position.set(0, carryY - 0.02, carryZ);
  carriedCable.visible = false;
  body.add(carriedCable);

  const carriedEsp32 = buildEsp32Model(0.98);
  carriedEsp32.position.set(0, carryY, carryZ);
  carriedEsp32.visible = false;
  body.add(carriedEsp32);

  return {
    kind,
    root,
    body,
    headGroup,
    tailGroup,
    earLeft,
    earRight,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    backLeftLeg,
    backRightLeg,
    hoverShadow,
    thrusterMats,
    rotors,
    beacon,
    carriedCartridge,
    carriedCat,
    carriedBattery,
    carriedCoffee,
    carriedCable,
    carriedEsp32,
    visorMat,
    antennaMat,
    faceTextures,
  };
}

// Direction -> Three.js Y-rotation (+Z is dir=2 forward!)
function dirToYaw(dir: number): number {
  if (dir === 2) return 0; // South (+Z)
  if (dir === 1) return Math.PI / 2; // East (+X)
  if (dir === 0) return Math.PI; // North (-Z)
  return -Math.PI / 2; // West (-X)
}

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

// ============================================================================
// REACT THREE.JS COMPONENT
// ============================================================================

export function Scene({ level, state, robotModel, cameraAngle, quality, motion, errorPulse }: SceneProps) {
  const activeRobotModel: RobotModelKind = robotModel || level.recommendedRobot || 'rover';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<{ renderer: THREE.WebGLRenderer; quality: 'high' | 'low' } | null>(null);
  const stateRef = useRef(state);
  const angleRef = useRef(cameraAngle);
  const motionRef = useRef(motion);
  const errorPulseRef = useRef(errorPulse);
  const shakeUntilRef = useRef(0);

  stateRef.current = state;
  angleRef.current = cameraAngle;
  motionRef.current = motion;

  // Keep a single persistent WebGLRenderer across room/robot swaps so rapid hall switching
  // never hits browser WebGL context limits or flashes white.
  useEffect(() => {
    return () => {
      if (rendererRef.current) {
        const r = rendererRef.current.renderer;
        r.renderLists.dispose();
        r.dispose();
        r.forceContextLoss();
        r.domElement.remove();
        rendererRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (errorPulse > 0 && errorPulse !== errorPulseRef.current) {
      errorPulseRef.current = errorPulse;
      shakeUntilRef.current = performance.now() + 550;
    }
  }, [errorPulse]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const biome = getLevelBiome(level);
    const biomeMeta = HALL_BIOMES[biome];
    const palette = BIOME_PALETTES[biome];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.sceneBg);

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    const aspect = width / height;

    // Fit orthographic frustum comfortably to room dimensions
    const span = Math.max(level.width, level.height);
    const frustumSize = span * 1.38 + 2.2;
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      100
    );

    let renderer: THREE.WebGLRenderer;
    if (rendererRef.current && rendererRef.current.quality === quality) {
      renderer = rendererRef.current.renderer;
    } else {
      if (rendererRef.current) {
        const prev = rendererRef.current.renderer;
        prev.renderLists.dispose();
        prev.dispose();
        prev.forceContextLoss();
        prev.domElement.remove();
        rendererRef.current = null;
      }
      renderer = new THREE.WebGLRenderer({
        antialias: quality === 'high',
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25));
      renderer.shadowMap.enabled = quality === 'high';
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      rendererRef.current = { renderer, quality };
    }

    renderer.setSize(width, height);
    renderer.setClearColor(new THREE.Color(palette.sceneBg), 1);
    if (renderer.domElement.parentElement !== container) {
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
    }

    // ========================================================================
    // LIGHTING (Dynamic per-hall 3D Campus Biome Atmosphere!)
    // ========================================================================
    const hemiLight = new THREE.HemisphereLight(palette.hemiSky, palette.hemiGround, 0.96);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(palette.keyLight, 1.42);
    keyLight.position.set(8, 15, 9);
    if (quality === 'high') {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 35;
      const d = span + 3;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const cyanFill = new THREE.DirectionalLight(palette.rimLight, 0.56);
    cyanFill.position.set(-9, 7, -6);
    scene.add(cyanFill);

    // ========================================================================
    // ROOM GEOMETRY HELPERS
    // ========================================================================
    const tileCenter = (gx: number, gy: number) => ({
      x: gx - (level.width - 1) / 2,
      z: gy - (level.height - 1) / 2,
    });

    const roomW = level.width;
    const roomD = level.height;
    const halfW = roomW / 2;
    const halfD = roomD / 2;
    const wallH = 2.08;
    const wallThick = 0.14;

    // Raised dark diorama plinth underneath the tiled floor
    const plinthMat = new THREE.MeshStandardMaterial({ color: palette.plinth, roughness: 0.78, metalness: 0.24 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(roomW + 0.18, 0.36, roomD + 0.18), plinthMat);
    plinth.position.y = -0.22;
    plinth.receiveShadow = true;
    scene.add(plinth);

    // Individual beveled concrete tiles with dark recessed seams (Biome-colored!)
    const tileGeo = new THREE.BoxGeometry(0.93, 0.08, 0.93);
    const tileMatA = new THREE.MeshStandardMaterial({ color: palette.tileA, roughness: 0.74, metalness: 0.12 });
    const tileMatB = new THREE.MeshStandardMaterial({ color: palette.tileB, roughness: 0.78, metalness: 0.12 });
    const acidTex = createAcidTileTexture();
    const acidMat = new THREE.MeshStandardMaterial({
      map: acidTex,
      emissiveMap: acidTex,
      emissive: 0x5cf588,
      emissiveIntensity: 0.78,
      roughness: 0.25,
    });
    const acidSet = new Set(level.acids.map(([ax, ay]) => `${ax},${ay}`));
    const acidMeshes: THREE.Mesh[] = [];

    for (let gx = 0; gx < level.width; gx++) {
      for (let gy = 0; gy < level.height; gy++) {
        const pos = tileCenter(gx, gy);
        const isAcid = acidSet.has(`${gx},${gy}`);
        const tile = new THREE.Mesh(
          tileGeo,
          isAcid ? acidMat : (gx + gy) % 2 === 0 ? tileMatA : tileMatB
        );
        tile.position.set(pos.x, isAcid ? -0.025 : -0.04, pos.z);
        tile.receiveShadow = true;
        scene.add(tile);

        if (isAcid) {
          acidMeshes.push(tile);
          if (quality === 'high' && acidMeshes.length <= 4) {
            const pLight = new THREE.PointLight(0x52ff88, 0.95, 2.8, 2);
            pLight.position.set(pos.x, 0.32, pos.z);
            scene.add(pLight);
          }
        }
      }
    }

    // ========================================================================
    // 4 DYNAMIC WALLS (Biome architecture + glowing LED crown strip!)
    // ========================================================================
    const wallMat = new THREE.MeshStandardMaterial({ color: palette.wallColor, roughness: 0.74, metalness: 0.14 });
    const wallTopMat = new THREE.MeshStandardMaterial({ color: palette.wallTop, roughness: 0.52, metalness: 0.24 });
    const ledCrownMat = new THREE.MeshBasicMaterial({ color: palette.ledStrip });
    const posterTex = createBewareAcidTexture();
    const stencilTex = createRoomStencilTexture(level.roomCode, biomeMeta.accentHex);
    const monitorTex = createHallMonitorTexture(biome, level.roomCode);
    const doorSignTex = createDoorSignTexture();
    const hasServers = level.obstacles.some(o => o.kind === 'server');

    const makeWallGroup = (length: number, posX: number, posZ: number, rotY: number) => {
      const wg = new THREE.Group();
      wg.position.set(posX, 0, posZ);
      wg.rotation.y = rotY;

      const slab = new THREE.Mesh(new THREE.BoxGeometry(length + wallThick, wallH, wallThick), wallMat);
      slab.position.set(0, wallH / 2 - 0.06, 0);
      slab.receiveShadow = true;
      slab.castShadow = true;
      wg.add(slab);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(length + wallThick + 0.02, 0.06, wallThick + 0.04), wallTopMat);
      cap.position.set(0, wallH - 0.05, 0);
      wg.add(cap);

      // Glowing biome LED crown strip along inner upper rim
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(length - 0.18, 0.036, 0.02), ledCrownMat);
      ledStrip.position.set(0, wallH - 0.14, wallThick / 2 + 0.012);
      wg.add(ledStrip);

      scene.add(wg);
      return wg;
    };

    // Wall West (x = -halfW): faces +X (back-left wall at default angle 0!)
    const wallWest = makeWallGroup(roomD, -halfW - wallThick / 2, 0, Math.PI / 2);
    // Wall North (z = -halfD): faces +Z (back-right wall at default angle 0!)
    const wallNorth = makeWallGroup(roomW, 0, -halfD - wallThick / 2, 0);
    // Wall East (x = +halfW): faces -X
    const wallEast = makeWallGroup(roomD, halfW + wallThick / 2, 0, -Math.PI / 2);
    // Wall South (z = +halfD): faces -Z
    const wallSouth = makeWallGroup(roomW, 0, halfD + wallThick / 2, Math.PI);

    // Helper: check if an edge grid cell is completely clear of robot spawn, terminal, obstacles & hazards
    // so floor-standing wall decor NEVER clips into a Drone, Robot Dog, Crate, or Kiosk!
    const occupiedEdge = new Set<string>([
      `${level.robot.x},${level.robot.y}`,
      `${level.terminal.x},${level.terminal.y}`,
      ...level.obstacles.map(o => `${o.x},${o.y}`),
      ...level.acids.map(([ax, ay]) => `${ax},${ay}`),
      ...(level.mines || []).map(([mx, my]) => `${mx},${my}`),
      ...(level.switches || []).map(([sx, sy]) => `${sx},${sy}`),
      ...(level.lasers || []).map(([lx, ly]) => `${lx},${ly}`),
    ]);
    const isEdgeCellClear = (gx: number, gy: number) => !occupiedEdge.has(`${gx},${gy}`);

    // Decorate Wall West (Back-Left: BEWARE ACID poster, cyan vent, room code stencil, doorway!)
    {
      const posterFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.94, 0.04),
        new THREE.MeshStandardMaterial({ color: 0x1d2630, roughness: 0.5 })
      );
      posterFrame.position.set(-roomD / 2 + 0.62, 1.0, wallThick / 2 + 0.02);
      wallWest.add(posterFrame);

      const poster = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.86),
        new THREE.MeshBasicMaterial({ map: posterTex })
      );
      poster.position.set(-roomD / 2 + 0.62, 1.0, wallThick / 2 + 0.045);
      wallWest.add(poster);

      const ventW = buildVentGrate();
      ventW.position.set(-roomD / 2 + 1.44, 1.38, wallThick / 2 + 0.02);
      wallWest.add(ventW);

      if (quality === 'high') {
        const ventGlow = new THREE.PointLight(0x52f2ea, 0.72, 3.4, 2);
        ventGlow.position.set(-roomD / 2 + 1.44, 1.36, wallThick / 2 + 0.45);
        wallWest.add(ventGlow);
      }

      const stencil = new THREE.Mesh(
        new THREE.PlaneGeometry(0.94, 0.36),
        new THREE.MeshBasicMaterial({ map: stencilTex, transparent: true })
      );
      stencil.position.set(0.46, 1.4, wallThick / 2 + 0.015);
      wallWest.add(stencil);

      // Flush recessed entry doorway at top-left corner (skip only if kiosk sits right on (0,0)!)
      const kioskAtTopLeft = level.terminal.type === 'kiosk' && level.terminal.x === 0 && level.terminal.y === 0;
      if (!kioskAtTopLeft) {
        const door = buildDoorway(hasServers, doorSignTex);
        door.position.set(roomD / 2 - 0.56, 0, wallThick / 2 + 0.01);
        wallWest.add(door);
      }

      // Potted plant ONLY when bottom-left corner tile (0, height-1) is clear of robot/terminal/obstacles!
      if (isEdgeCellClear(0, level.height - 1)) {
        const plantW = buildPottedPlant();
        plantW.position.set(-roomD / 2 + 0.22, 0, wallThick / 2 + 0.14);
        wallWest.add(plantW);
      }
    }

    // Decorate Wall North (Back-Right: cyan vent, wall monitor, zero-clip biome props, safe exit doorway!)
    {
      const ventN = buildVentGrate();
      ventN.position.set(-roomW / 2 + 1.45, 1.38, wallThick / 2 + 0.02);
      wallNorth.add(ventN);

      if (isEdgeCellClear(0, 0)) {
        const plantN = buildPottedPlant();
        plantN.position.set(-roomW / 2 + 0.24, 0, wallThick / 2 + 0.14);
        wallNorth.add(plantN);
      }

      // Biome-signature 3D wall props ONLY placed when tile (1, 0) is clear (never clips drones/robots/crates!)
      let holoBeacon: THREE.Group | null = null;
      if (isEdgeCellClear(1, 0)) {
        if (biome === 'drone_arena') {
          const gate = buildDroneGateArch();
          gate.position.set(-roomW / 2 + 1.1, 0, wallThick / 2 + 0.14);
          wallNorth.add(gate);
        } else if (biome === 'iot_hardware') {
          const scope = buildOscilloscopeBench();
          scope.position.set(-roomW / 2 + 1.1, 0, wallThick / 2 + 0.14);
          wallNorth.add(scope);
        } else if (biome === 'humanoid_ai') {
          const plantExtra1 = buildPottedPlant();
          plantExtra1.scale.setScalar(1.15);
          plantExtra1.position.set(-roomW / 2 + 1.1, 0, wallThick / 2 + 0.14);
          wallNorth.add(plantExtra1);
        } else if (biome === 'sapper_zone' || biome === 'urdu_observatory') {
          holoBeacon = buildHoloBeacon(palette.ledStrip);
          holoBeacon.position.set(-roomW / 2 + 1.1, 0, wallThick / 2 + 0.14);
          wallNorth.add(holoBeacon);
        } else {
          const cooler = buildWaterCooler();
          cooler.position.set(-roomW / 2 + 1.05, 0, wallThick / 2 + 0.14);
          wallNorth.add(cooler);
        }
      }

      // Widescreen Glowing Hall Telemetry Wall Monitor (mounted high on wall — never clips!)
      const screenFrame = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 0.68, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x101827, roughness: 0.4, metalness: 0.5 })
      );
      screenFrame.position.set(0.35, 1.32, wallThick / 2 + 0.03);
      wallNorth.add(screenFrame);

      const screenPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.48, 0.6),
        new THREE.MeshBasicMaterial({ map: monitorTex })
      );
      screenPlane.position.set(0.35, 1.32, wallThick / 2 + 0.06);
      wallNorth.add(screenPlane);

      if (quality === 'high') {
        const ventGlow = new THREE.PointLight(palette.ledStrip, 0.72, 3.8, 2);
        ventGlow.position.set(0.35, 1.32, wallThick / 2 + 0.55);
        wallNorth.add(ventGlow);
      }

      // Ambient floating energy dust particles inside the hall
      const dustCount = quality === 'high' ? 42 : 18;
      const dustPos = new Float32Array(dustCount * 3);
      for (let i = 0; i < dustCount; i++) {
        dustPos[i * 3] = (Math.random() - 0.5) * (roomW - 0.6);
        dustPos[i * 3 + 1] = 0.25 + Math.random() * 1.9;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * (roomD - 0.6);
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
      const dustMat = new THREE.PointsMaterial({
        color: palette.particleHex,
        size: 0.055,
        transparent: true,
        opacity: 0.55,
      });
      const dustPoints = new THREE.Points(dustGeo, dustMat);
      scene.add(dustPoints);
      scene.userData.dustPoints = dustPoints;
      scene.userData.holoBeacon = holoBeacon;

      if (hasServers && isEdgeCellClear(level.width - 1, 0)) {
        const exitDoor = buildDoorway(false, doorSignTex);
        exitDoor.position.set(roomW / 2 - 0.52, 0, wallThick / 2 + 0.01);
        wallNorth.add(exitDoor);
      }
    }

    // Simple subtle vents on East/South walls so rotated camera angles also look rich
    const ventE = buildVentGrate();
    ventE.position.set(0, 1.38, wallThick / 2 + 0.02);
    wallEast.add(ventE);

    const ventS = buildVentGrate();
    ventS.position.set(0, 1.38, wallThick / 2 + 0.02);
    wallSouth.add(ventS);

    const wallEntries = [
      { group: wallWest, normal: new THREE.Vector3(1, 0, 0) },
      { group: wallNorth, normal: new THREE.Vector3(0, 0, 1) },
      { group: wallEast, normal: new THREE.Vector3(-1, 0, 0) },
      { group: wallSouth, normal: new THREE.Vector3(0, 0, -1) },
    ];

    // ========================================================================
    // OBSTACLES (Crates, Servers, Workbench Desks)
    // ========================================================================
    const serverBeacons: THREE.MeshStandardMaterial[] = [];
    const obstacleKindAt = new Map<string, ObstacleKind>();

    level.obstacles.forEach((obs, idx) => {
      obstacleKindAt.set(`${obs.x},${obs.y}`, obs.kind);
      const pos = tileCenter(obs.x, obs.y);
      if (obs.kind === 'crate' || obs.kind === 'crate_amber') {
        const crate = buildCrate(obs.kind);
        crate.position.set(pos.x, 0, pos.z);
        scene.add(crate);
      } else if (obs.kind === 'server') {
        const { group, beaconMat } = buildServerRack(idx + 1);
        group.position.set(pos.x, 0, pos.z);
        scene.add(group);
        serverBeacons.push(beaconMat);
      } else if (obs.kind === 'desk') {
        const desk = buildDesk();
        desk.position.set(pos.x, 0, pos.z);
        scene.add(desk);
      }
    });

    // ========================================================================
    // TARGET PAD, CAT BED, OR CONTROL KIOSK TERMINAL
    // ========================================================================
    let padGlowMat: THREE.MeshStandardMaterial | null = null;
    let kioskScreenMat: THREE.MeshBasicMaterial | null = null;
    let catBedRef: { catInside: THREE.Group; rimMat: THREE.MeshStandardMaterial } | null = null;
    let lastDelivered = stateRef.current.delivered;

    {
      const tPos = tileCenter(level.terminal.x, level.terminal.y);
      if (level.terminal.type === 'pad') {
        const padGroup = new THREE.Group();
        padGroup.position.set(tPos.x, 0.015, tPos.z);

        padGlowMat = new THREE.MeshStandardMaterial({
          color: 0xb8fffb,
          emissive: 0x5bf5ee,
          emissiveIntensity: 1.5,
          roughness: 0.15,
        });

        // Crisp glowing cyan neon square frame (exact match to Screenshot #4!)
        const frameThick = 0.062;
        const frameLen = 0.88;
        const bar1 = new THREE.Mesh(new THREE.BoxGeometry(frameLen, 0.03, frameThick), padGlowMat);
        bar1.position.z = frameLen / 2 - frameThick / 2;
        const bar2 = bar1.clone();
        bar2.position.z = -(frameLen / 2 - frameThick / 2);
        const bar3 = new THREE.Mesh(new THREE.BoxGeometry(frameThick, 0.03, frameLen), padGlowMat);
        bar3.position.x = frameLen / 2 - frameThick / 2;
        const bar4 = bar3.clone();
        bar4.position.x = -(frameLen / 2 - frameThick / 2);
        padGroup.add(bar1, bar2, bar3, bar4);

        const innerGlow = new THREE.Mesh(
          new THREE.PlaneGeometry(0.76, 0.76),
          new THREE.MeshBasicMaterial({
            color: 0x5bf5ee,
            transparent: true,
            opacity: 0.14,
          })
        );
        innerGlow.rotation.x = -Math.PI / 2;
        innerGlow.position.y = 0.006;
        padGroup.add(innerGlow);

        if (quality === 'high') {
          const padLight = new THREE.PointLight(0x63f5ee, 0.7, 2.5, 2);
          padLight.position.set(0, 0.4, 0);
          padGroup.add(padLight);
        }
        scene.add(padGroup);
      } else if (level.terminal.type === 'cat_bed') {
        const bed = buildCatBed(stateRef.current.delivered);
        bed.group.position.set(tPos.x, 0, tPos.z);
        scene.add(bed.group);
        catBedRef = { catInside: bed.catInside, rimMat: bed.rimMat };
        if (quality === 'high') {
          const bedLight = new THREE.PointLight(0xf59e0b, 0.85, 2.8, 2);
          bedLight.position.set(tPos.x, 0.65, tPos.z);
          scene.add(bedLight);
        }
      } else {
        const kiosk = buildKiosk(stateRef.current.delivered);
        kiosk.group.position.set(tPos.x, 0, tPos.z);
        if (level.terminal.y === 0) kiosk.group.rotation.y = 0;
        else if (level.terminal.y === level.height - 1) kiosk.group.rotation.y = Math.PI;
        else if (level.terminal.x === level.width - 1) kiosk.group.rotation.y = -Math.PI / 2;
        else kiosk.group.rotation.y = Math.PI / 2;

        scene.add(kiosk.group);
        kioskScreenMat = kiosk.screenMat;

        if (quality === 'high') {
          const kLight = new THREE.PointLight(0x60c5ff, 0.85, 3, 2);
          kLight.position.set(tPos.x, 0.95, tPos.z);
          scene.add(kLight);
        }
      }
    }

    // ========================================================================
    // FLOOR PRESSURE SWITCHES & 3D RED LASER BARRIERS (Tasks 6-10)
    // ========================================================================
    const switchMats: THREE.MeshStandardMaterial[] = [];
    const switchCaps: THREE.Mesh[] = [];
    const laserBeamGroups: THREE.Group[] = [];
    const laserLedMats: THREE.MeshStandardMaterial[] = [];

    (level.switches || []).forEach(([sx, sy]) => {
      const pos = tileCenter(sx, sy);
      const swGroup = new THREE.Group();
      swGroup.position.set(pos.x, 0.01, pos.z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.4, 0.06, 8),
        new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.5, metalness: 0.35 })
      );
      base.position.y = 0.03;
      swGroup.add(base);

      const capMat = new THREE.MeshStandardMaterial({
        color: 0xd946ef,
        emissive: 0xc026d3,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.07, 8), capMat);
      cap.position.y = 0.08;
      swGroup.add(cap);
      switchMats.push(capMat);
      switchCaps.push(cap);

      if (quality === 'high') {
        const swLight = new THREE.PointLight(0xd946ef, 0.7, 2.4, 2);
        swLight.position.set(0, 0.35, 0);
        swGroup.add(swLight);
      }
      scene.add(swGroup);
    });

    (level.lasers || []).forEach(([lx, ly]) => {
      const pos = tileCenter(lx, ly);
      const lGroup = new THREE.Group();
      lGroup.position.set(pos.x, 0, pos.z);

      const postMat = new THREE.MeshStandardMaterial({ color: 0x242d39, roughness: 0.5, metalness: 0.4 });
      const ledMat = new THREE.MeshStandardMaterial({
        color: 0xff4d6d,
        emissive: 0xff2a55,
        emissiveIntensity: 1.8,
      });
      laserLedMats.push(ledMat);

      for (const sx of [-0.42, 0.42]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.02, 0.14), postMat);
        post.position.set(sx, 0.51, 0);
        post.castShadow = true;
        lGroup.add(post);

        const capLed = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.15), ledMat);
        capLed.position.set(sx, 0.96, 0);
        lGroup.add(capLed);
      }

      const beams = new THREE.Group();
      const beamMat = new THREE.MeshStandardMaterial({
        color: 0xff6b81,
        emissive: 0xff1e4d,
        emissiveIntensity: 2.2,
        transparent: true,
        opacity: 0.88,
      });
      for (const by of [0.26, 0.54, 0.82]) {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.78, 8), beamMat);
        beam.rotation.z = Math.PI / 2;
        beam.position.y = by;
        beams.add(beam);
      }
      lGroup.add(beams);
      laserBeamGroups.push(beams);

      scene.add(lGroup);
    });

    // ========================================================================
    // COLLECTIBLE ITEMS (Cartridge, 3D Cyber-Cat Mushukcha, Quantum Battery)
    // ========================================================================
    const itemMeshes: Array<{ key: string; kind: ItemKind; mesh: THREE.Group; baseY: number }> = [];
    level.items.forEach(item => {
      const pos = tileCenter(item.x, item.y);
      const onDesk = obstacleKindAt.get(`${item.x},${item.y}`) === 'desk';
      const stack = new THREE.Group();

      if (item.kind === 'cat') {
        stack.add(buildCyberCatModel(1.15));
      } else if (item.kind === 'battery') {
        stack.add(buildBatteryModel(1.08));
      } else if (item.kind === 'coffee') {
        stack.add(buildCoffeeModel(1.18));
      } else if (item.kind === 'cable') {
        stack.add(buildCableModel(1.15));
      } else if (item.kind === 'esp32') {
        stack.add(buildEsp32Model(1.25));
      } else {
        const c1 = buildCartridgeModel(0.95);
        stack.add(c1);
        if (onDesk) {
          const c2 = buildCartridgeModel(0.9);
          c2.position.set(-0.02, 0.13, -0.02);
          c2.rotation.y = 0.14;
          stack.add(c2);
        }
      }

      const baseY = onDesk ? (item.kind === 'cartridge' ? 0.75 : 0.68) : 0.14;
      stack.position.set(pos.x, baseY, pos.z);
      scene.add(stack);
      itemMeshes.push({ key: `${item.x},${item.y}`, kind: item.kind, mesh: stack, baseY });
    });

    // Floating spinning gold Bit coin beacon above goal terminal (disappears upon completion!)
    const termWorldPos = tileCenter(level.terminal.x, level.terminal.y);
    const goalCoin = buildGoldBitCoin();
    goalCoin.position.set(termWorldPos.x, level.terminal.type === 'kiosk' ? 1.56 : 0.78, termWorldPos.z);
    scene.add(goalCoin);

    // 2-Stage Chain Mission Home Return Dock Pad (lights up emerald after insert()!)
    let homeDockMat: THREE.MeshStandardMaterial | null = null;
    if (level.returnHome) {
      const hPos = tileCenter(level.robot.x, level.robot.y);
      homeDockMat = new THREE.MeshStandardMaterial({
        color: 0xa855f7,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.75,
        roughness: 0.3,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.41, 20), homeDockMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(hPos.x, 0.02, hPos.z);
      scene.add(ring);
    }

    // ========================================================================
    // 3D BLINKING EOD MINES (Sapper defuse() / Drone fly_over()) + LiDAR Ring
    // ========================================================================
    const mineEntries: Array<{
      key: string;
      group: THREE.Group;
      domeMat: THREE.MeshStandardMaterial;
      ringMat: THREE.MeshBasicMaterial;
    }> = [];
    (level.mines || []).forEach(([mx, my]) => {
      const mPos = tileCenter(mx, my);
      const m = buildMineProp();
      m.group.position.set(mPos.x, 0.01, mPos.z);
      scene.add(m.group);
      mineEntries.push({ key: `${mx},${my}`, ...m });
    });

    // Holographic LiDAR Scan Pulse Ring (triggered by Humanoid scan()!)
    const scanRingMat = new THREE.MeshBasicMaterial({
      color: 0x38e89e,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const scanRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.56, 32), scanRingMat);
    scanRing.rotation.x = -Math.PI / 2;
    scanRing.position.y = 0.06;
    scene.add(scanRing);
    let lastScanCount = stateRef.current.scannedPulse || 0;
    let scanPulseProgress = 1;

    // ========================================================================
    // HERO 3D ROBOT (Rover / Quadcopter Drone / EOD Sapper / Humanoid!)
    // ========================================================================
    const robot = buildRobot(activeRobotModel);
    const startPos = tileCenter(stateRef.current.x, stateRef.current.y);
    robot.root.position.set(startPos.x, 0, startPos.z);
    robot.root.rotation.y = dirToYaw(stateRef.current.direction);
    scene.add(robot.root);

    let currentX = startPos.x;
    let currentZ = startPos.z;
    let currentYaw = dirToYaw(stateRef.current.direction);
    let currentCamAzimuth = Math.PI / 4 + angleRef.current * (Math.PI / 2);
    let lastMood: FaceMood = 'normal';

    // ========================================================================
    // RESIZE OBSERVER
    // ========================================================================
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      const a = w / h;
      camera.left = (-frustumSize * a) / 2;
      camera.right = (frustumSize * a) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // ========================================================================
    // ANIMATION LOOP
    // ========================================================================
    let rafId = 0;
    const camDirVec = new THREE.Vector3();
    const camDist = 14;
    const camElev = Math.atan(1 / Math.SQRT2); // Classic 35.264 deg isometric angle
    const horizDist = camDist * Math.cos(camElev);
    const vertDist = camDist * Math.sin(camElev);

    const animate = (nowMs: number) => {
      rafId = requestAnimationFrame(animate);
      const t = nowMs * 0.001;
      const st = stateRef.current;
      const animOn = motionRef.current;

      // 1. Smoothly rotate isometric camera on < / > clicks
      const targetAzimuth = Math.PI / 4 + angleRef.current * (Math.PI / 2);
      const azDiff = targetAzimuth - currentCamAzimuth;
      currentCamAzimuth += animOn ? azDiff * 0.14 : azDiff;

      camera.position.set(
        Math.cos(currentCamAzimuth) * horizDist,
        vertDist,
        Math.sin(currentCamAzimuth) * horizDist
      );
      camera.lookAt(0, 0.32, 0);

      // Show only the 2 walls behind room center relative to current camera direction
      camDirVec.copy(camera.position).normalize();
      for (const entry of wallEntries) {
        entry.group.visible = entry.normal.dot(camDirVec) > -0.05;
      }

      // 2. Smoothly glide & rotate robot to live GameState
      const targetPos = tileCenter(st.x, st.y);
      const targetYaw = dirToYaw(st.direction);
      const dx = targetPos.x - currentX;
      const dz = targetPos.z - currentZ;
      const moveDist = Math.hypot(dx, dz);

      if (animOn) {
        currentX += dx * 0.22;
        currentZ += dz * 0.22;
        currentYaw += shortestAngleDiff(currentYaw, targetYaw) * 0.24;
      } else {
        currentX = targetPos.x;
        currentZ = targetPos.z;
        currentYaw = targetYaw;
      }

      // Error shake feedback
      const shaking = nowMs < shakeUntilRef.current;
      const shakeX = shaking ? Math.sin(nowMs * 0.06) * 0.065 : 0;

      // Stride legs (bipedal OR quadruped Cyber Dog trot!) & victory/idle bounce
      const walking = moveDist > 0.03;
      const stride = walking && animOn ? Math.sin(t * 20) * 0.45 : 0;
      robot.leftLeg.rotation.x = stride;
      robot.rightLeg.rotation.x = -stride;
      if (robot.backLeftLeg && robot.backRightLeg) {
        // Diagonal quadruped trot: FL + BR together, FR + BL opposite!
        robot.backLeftLeg.rotation.x = -stride * 0.9;
        robot.backRightLeg.rotation.x = stride * 0.9;
      }

      const victoryHop = st.completed && animOn ? Math.abs(Math.sin(t * 5.2)) * 0.14 : 0;
      const droneHover =
        robot.kind === 'drone' && animOn
          ? Math.sin(t * 4.2) * 0.055 + Math.cos(t * 2.1) * 0.02 + (st.lastFlying ? 0.28 : 0)
          : 0;
      const idleBob = animOn && !walking && !st.completed ? Math.sin(t * 2.8) * 0.02 : 0;
      robot.body.position.y = victoryHop + idleBob + droneHover;

      // Lively 3D Quadcopter Drone flight physics: rotors, tilt, banking roll, thruster pulse & dynamic ground shadow!
      if (animOn && robot.rotors.length > 0) {
        const yawVel = shortestAngleDiff(currentYaw, targetYaw);
        robot.rotors.forEach((r, idx) => {
          r.rotation.y = t * (idx % 2 === 0 ? 32 : -32);
        });
        robot.body.rotation.x = walking ? 0.18 : Math.sin(t * 1.9) * 0.04;
        robot.body.rotation.z = Math.max(-0.22, Math.min(0.22, -yawVel * 0.35 + Math.sin(t * 1.5) * 0.04));
        if (robot.headGroup) {
          robot.headGroup.rotation.y = Math.sin(t * 1.35) * 0.14;
        }
        robot.thrusterMats.forEach((tm, idx) => {
          tm.opacity = 0.38 + Math.abs(Math.sin(t * 9 + idx * 1.4)) * 0.45;
        });
        if (robot.hoverShadow) {
          const s = st.lastFlying ? 0.72 : 0.95 - droneHover * 0.6;
          robot.hoverShadow.scale.setScalar(s);
        }
      }

      // Lively 3D Cyber Dog puppy personality: playful wagging tail, perking ears & head curiosity tilt!
      if (animOn && robot.kind === 'dog') {
        if (robot.tailGroup) {
          const wagSpeed = st.completed ? 18 : walking ? 12 : 7.5;
          const wagAmp = st.completed ? 0.55 : walking ? 0.36 : 0.28;
          robot.tailGroup.rotation.z = Math.sin(t * wagSpeed) * wagAmp;
        }
        if (robot.headGroup) {
          robot.headGroup.rotation.z = Math.sin(t * 1.7) * 0.085;
          robot.headGroup.rotation.y = Math.sin(t * 1.15) * 0.14;
          robot.headGroup.rotation.x = walking ? -0.08 : Math.sin(t * 2.4) * 0.04;
        }
        if (robot.earLeft && robot.earRight) {
          const earPerk = st.completed ? Math.abs(Math.sin(t * 9)) * 0.22 : Math.sin(t * 3.1) * 0.06;
          robot.earLeft.rotation.z = earPerk;
          robot.earRight.rotation.z = -earPerk;
        }
      }

      if (animOn && robot.beacon) {
        robot.beacon.rotation.y = t * 6.5;
      }

      // Arms lift forward when carrying item (including ESP32 board!)
      const carrying = Boolean(st.carried);
      robot.carriedCartridge.visible = st.carried === 'cartridge';
      robot.carriedCat.visible = st.carried === 'cat';
      robot.carriedBattery.visible = st.carried === 'battery';
      robot.carriedCoffee.visible = st.carried === 'coffee';
      robot.carriedCable.visible = st.carried === 'cable';
      robot.carriedEsp32.visible = st.carried === 'esp32';
      const armPitch = carrying ? -0.18 : walking ? stride * 0.35 : 0.14;
      robot.leftArm.rotation.x = armPitch;
      robot.rightArm.rotation.x = carrying ? -0.18 : -armPitch;

      // Sync 3D Mines (blinking red when armed -> flat emerald when disarmed!)
      for (const me of mineEntries) {
        const disarmed = (st.disarmedMines || []).includes(me.key);
        if (disarmed) {
          me.domeMat.color.setHex(0x38e89e);
          me.domeMat.emissive.setHex(0x16a34a);
          me.domeMat.emissiveIntensity = 0.7;
          me.ringMat.color.setHex(0x38e89e);
          me.group.scale.y = 0.55;
        } else {
          me.domeMat.color.setHex(0xff3b5c);
          me.domeMat.emissive.setHex(0xef4444);
          me.domeMat.emissiveIntensity = 1.0 + Math.abs(Math.sin(t * 7)) * 1.4;
          me.ringMat.color.setHex(0xfacc15);
          me.group.scale.y = 1;
        }
      }

      // Animate expanding LiDAR Scan Ring when scan() runs!
      if ((st.scannedPulse || 0) > lastScanCount) {
        lastScanCount = st.scannedPulse || 0;
        scanPulseProgress = 0;
        scanRing.position.set(currentX, 0.06, currentZ);
      }
      if (scanPulseProgress < 1) {
        scanPulseProgress = Math.min(1, scanPulseProgress + 0.032);
        const sc = 0.6 + scanPulseProgress * 7.5;
        scanRing.scale.set(sc, sc, 1);
        scanRingMat.opacity = (1 - scanPulseProgress) * 0.85;
      } else {
        scanRingMat.opacity = 0;
      }

      robot.root.position.set(currentX + shakeX, 0, currentZ);
      robot.root.rotation.y = currentYaw;

      // Spin floating gold Bit coin over goal (moves to Home Dock during 2-stage return!)
      goalCoin.visible = !st.completed;
      if (animOn && goalCoin.visible) {
        if (level.returnHome && st.delivered) {
          const hPos = tileCenter(level.robot.x, level.robot.y);
          goalCoin.position.set(hPos.x, 0.72 + Math.sin(t * 4) * 0.08, hPos.z);
        } else {
          goalCoin.position.set(termWorldPos.x, (level.terminal.type === 'kiosk' ? 1.56 : 0.78) + Math.sin(t * 3.2) * 0.08, termWorldPos.z);
        }
        goalCoin.rotation.y = t * 2.6;
      }
      if (homeDockMat) {
        if (st.delivered) {
          homeDockMat.color.setHex(0x42f0a0);
          homeDockMat.emissive.setHex(0x22c55e);
          homeDockMat.emissiveIntensity = 1.4 + Math.sin(t * 5) * 0.4;
        } else {
          homeDockMat.color.setHex(0xa855f7);
          homeDockMat.emissive.setHex(0x7e22ce);
          homeDockMat.emissiveIntensity = 0.6;
        }
      }

      // 3. Lively robot face mood (natural blinking + curious side-glances!) & glowing antenna color
      let nextMood: FaceMood = 'normal';
      if (st.completed) {
        nextMood = 'happy';
      } else if (shaking || st.failedReason) {
        nextMood = 'error';
      } else if (animOn) {
        const cycle = t % 5.4;
        if (cycle > 2.7 && cycle < 2.86) nextMood = 'blink';
        else if (cycle > 5.22) nextMood = 'blink';
        else if (!walking && cycle > 1.1 && cycle < 1.9) nextMood = 'glanceR';
        else if (!walking && cycle > 3.6 && cycle < 4.4) nextMood = 'glanceL';
      }
      if (nextMood !== lastMood) {
        lastMood = nextMood;
        robot.visorMat.map = robot.faceTextures[nextMood];
        robot.visorMat.needsUpdate = true;
        if (nextMood === 'happy') {
          robot.antennaMat.color.setHex(0x42f59e);
          robot.antennaMat.emissive.setHex(0x22c55e);
        } else if (nextMood === 'error') {
          robot.antennaMat.color.setHex(0xff5a5f);
          robot.antennaMat.emissive.setHex(0xef4444);
        } else {
          robot.antennaMat.color.setHex(0x8efcf6);
          robot.antennaMat.emissive.setHex(0x45f2ea);
        }
      }

      // 4. Sync collectible items visibility & cute hover/turn
      const activeKeys = new Set(st.items.map(it => `${it.x},${it.y}`));
      for (const im of itemMeshes) {
        im.mesh.visible = activeKeys.has(im.key);
        if (im.mesh.visible && animOn) {
          if (im.kind === 'cat') {
            im.mesh.position.y = im.baseY + Math.abs(Math.sin(t * 3.1)) * 0.04;
            im.mesh.rotation.y = Math.sin(t * 1.4) * 0.28;
          } else {
            im.mesh.position.y = im.baseY + Math.sin(t * 2.4) * 0.03;
            if (im.kind === 'battery') im.mesh.rotation.y = t * 1.2;
          }
        }
      }

      // 5. Update kiosk screen / cat bed when item is delivered
      if (st.delivered !== lastDelivered) {
        lastDelivered = st.delivered;
        if (kioskScreenMat) {
          const oldMap = kioskScreenMat.map;
          kioskScreenMat.map = createKioskScreenTexture(st.delivered);
          kioskScreenMat.needsUpdate = true;
          oldMap?.dispose();
        }
        if (catBedRef) {
          catBedRef.catInside.visible = st.delivered;
          catBedRef.rimMat.color.setHex(st.delivered ? 0x38e89e : 0xf59e0b);
          catBedRef.rimMat.emissive.setHex(st.delivered ? 0x16a34a : 0xd97706);
        }
      }

      // 5b. Sync 3D Laser Barriers & Floor Pressure Switches
      for (const bg of laserBeamGroups) {
        bg.visible = !st.lasersDisabled;
      }
      for (const lm of laserLedMats) {
        lm.color.setHex(st.lasersDisabled ? 0x38e89e : 0xff4d6d);
        lm.emissive.setHex(st.lasersDisabled ? 0x22c55e : 0xff2a55);
      }
      switchMats.forEach((sm, i) => {
        sm.color.setHex(st.lasersDisabled ? 0x38e89e : 0xd946ef);
        sm.emissive.setHex(st.lasersDisabled ? 0x22c55e : 0xc026d3);
        if (switchCaps[i]) switchCaps[i].position.y = st.lasersDisabled ? 0.045 : 0.08;
      });

      // 6. Subtle pulsing lights (acid tiles, target pad, server beacons)
      if (animOn) {
        acidMat.emissiveIntensity = 0.72 + Math.sin(t * 2.8) * 0.14;
        if (padGlowMat) {
          padGlowMat.emissiveIntensity = st.completed ? 2.2 : 1.35 + Math.sin(t * 3.2) * 0.25;
          padGlowMat.emissive.setHex(st.completed ? 0x38e89e : 0x5bf5ee);
        }
        serverBeacons.forEach((bm, idx) => {
          bm.emissiveIntensity = 1.0 + Math.max(0, Math.sin(t * 3.1 + idx * 1.1)) * 1.0;
        });

        // Animate floating ambient dust particles & holographic corner beacon
        const dust = scene.userData.dustPoints as THREE.Points | undefined;
        if (dust) {
          dust.rotation.y = t * 0.05;
          dust.position.y = Math.sin(t * 0.8) * 0.08;
        }
        const beacon = scene.userData.holoBeacon as THREE.Group | null | undefined;
        if (beacon) {
          const core = beacon.getObjectByName('holoCore');
          const ring = beacon.getObjectByName('holoRing');
          if (core) {
            core.rotation.y = t * 1.6;
            core.position.y = 0.64 + Math.sin(t * 2.4) * 0.06;
          }
          if (ring) {
            ring.rotation.z = t * 1.2;
            ring.rotation.y = t * 0.7;
          }
        }
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach(mat => {
            if ('map' in mat && mat.map instanceof THREE.Texture) mat.map.dispose();
            if ('emissiveMap' in mat && mat.emissiveMap instanceof THREE.Texture) mat.emissiveMap.dispose();
            mat.dispose();
          });
        }
      });
      renderer.renderLists.dispose();
    };
  }, [level, quality, activeRobotModel]);

  return <div ref={mountRef} className="scene-canvas-host" />;
}
