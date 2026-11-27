import * as THREE from 'three';

export function createPlatformTexture(
  primaryHex: string,
  secondaryHex: string,
  anisotropy: number,
  isHard = false
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base fill
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);

  // Architectural stone/panel grid
  ctx.fillStyle = secondaryHex;
  ctx.globalAlpha = 0.18;
  const tile = 64;
  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      if (((x + y) / tile) % 2 === 0) {
        ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      }
    }
  }

  // Subtle beveled seam lines
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  for (let i = 0; i <= size; i += tile) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Outer perimeter highlight border
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = secondaryHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  // Hard section chevron subtle accent
  if (isHard) {
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#fef08a';
    for (let x = -size; x < size * 2; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 20, 0);
      ctx.lineTo(x - 20, size);
      ctx.lineTo(x - 40, size);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createHazardTexture(glowHex: string, anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#450a0a';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, glowHex);
  grad.addColorStop(0.5, '#fef08a');
  grad.addColorStop(1, glowHex);

  ctx.fillStyle = grad;
  ctx.globalAlpha = 0.72;
  for (let i = -size; i < size * 2; i += 36) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i - 48, size);
    ctx.lineTo(i - 64, size);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createBoostPadTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#082f49';
  ctx.fillRect(0, 0, size, size);

  // Bright cyan chevrons pointing toward -Z (top of UV)
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let y = 64; y <= 210; y += 72) {
    ctx.beginPath();
    ctx.moveTo(48, y + 36);
    ctx.lineTo(128, y - 20);
    ctx.lineTo(208, y + 36);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createHardGateSignTexture(worldId: number, anisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, w - 12, h - 12);

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 42px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`WORLD ${worldId} · HARD STAGE`, w / 2, 46);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CLEAR FOR +1 TROPHY · +1 SPEED · LEVEL UP', w / 2, 92);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
