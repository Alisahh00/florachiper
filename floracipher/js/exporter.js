import { getFlowerById, getRibbonById } from "./catalog.js";

const imageCache = new Map();

function loadOptionalAsset(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) return imageCache.get(src);
  const promise = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

// Hash kecil deterministik supaya variasi per slot konsisten saat di-render ulang
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function drawLeaf(ctx, x, y, angle, length, width, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.5, -width, length, 0);
  ctx.quadraticCurveTo(length * 0.5, width, 0, 0);
  ctx.fill();
  ctx.restore();
}

export async function renderBouquetCanvas(
  canvas,
  { slots, ribbonId, tieProgress = 1, swayPhase = 0 }
) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // 1. Soft paper backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#fcf9f4");
  bg.addColorStop(1, "#efe5d6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Vignette halus di pinggir kanvas
  const radial = ctx.createRadialGradient(w * 0.5, h * 0.45, 60, w * 0.5, h * 0.5, w * 0.65);
  radial.addColorStop(0, "rgba(255,255,255,0)");
  radial.addColorStop(1, "rgba(120,96,72,0.08)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);

  const knotX = w * 0.5;
  const knotY = h * 0.72;
  // Saat tieProgress 0 -> megar, saat 1 -> terikat rapi
  const spreadDeg = 128 - tieProgress * 32;

  // 2a. Ekor tangkai / batang bawah yang melewati area ikatan pita (di belakang pita)
  const hasAnyFlower = slots.some(Boolean);
  if (hasAnyFlower) {
    ctx.save();
    ctx.translate(knotX, knotY);
    const tailAngles = [-0.46, -0.24, -0.06, 0.14, 0.34, 0.52];
    for (let t = 0; t < tailAngles.length; t++) {
      const seed = hashSeed(`tail-${t}`);
      ctx.save();
      ctx.rotate(tailAngles[t] * (0.65 + tieProgress * 0.35));

      const tailGrad = ctx.createLinearGradient(0, -18, 0, 74);
      tailGrad.addColorStop(0, "#4e6f54");
      tailGrad.addColorStop(0.55, "#36503c");
      tailGrad.addColorStop(1, "#243728");

      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = t % 2 === 0 ? 7.5 : 5.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.quadraticCurveTo(
        (seed - 0.5) * 18,
        28,
        (seed - 0.5) * 28,
        62 + seed * 18
      );
      ctx.stroke();

      // Ranting/daun kecil menyembul di bawah ikatan
      if (t === 1 || t === 4) {
        drawLeaf(ctx, 0, 32, t === 1 ? 2.45 : 0.7, 22, 7, "#3e5b44");
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // 2b. Render tangkai & bunga utama (pangkal melewati titik ikat)
  for (let i = 0; i < slots.length; i++) {
    const flowerId = slots[i];
    if (!flowerId) continue;
    const flower = getFlowerById(flowerId);
    if (!flower) continue;

    const seed = hashSeed(`${i}-${flowerId}`);
    const norm = slots.length > 1 ? i / (slots.length - 1) - 0.5 : 0;

    // Kubah alami: slot tengah sedikit lebih tinggi
    const domeLift = (1 - Math.abs(norm) * 1.4) * 26;
    const stemLen = 215 + domeLift + (seed - 0.5) * 26;
    const scale = 0.94 + seed * 0.12;

    const sway = Math.sin(swayPhase + i * 0.75) * 0.035;
    const angleRad = (norm * spreadDeg * Math.PI) / 180 + sway;

    // Lengkungan batang ke arah luar + sedikit balik ke atas
    const curveBend = norm * 42 + (seed - 0.5) * 18;
    const img = await loadOptionalAsset(flower.asset);

    ctx.save();
    ctx.translate(knotX, knotY);
    ctx.rotate(angleRad);
    ctx.scale(scale, scale);

    // Bayangan lembut biar tidak datar
    ctx.shadowColor = "rgba(45, 35, 28, 0.14)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;

    if (img) {
      const drawW = 156;
      const drawH = 250;
      // Tarik sedikit ke bawah (+38) supaya tangkai melewati simpul pita
      ctx.drawImage(img, -drawW / 2, -drawH + 38, drawW, drawH);
    } else {
      // Batang melengkung organik (fallback vektor) + ekor bawah
      ctx.shadowColor = "transparent";
      const stemGrad = ctx.createLinearGradient(0, 56, 0, -stemLen);
      stemGrad.addColorStop(0, "#263b2b");
      stemGrad.addColorStop(0.25, "#3b5741");
      stemGrad.addColorStop(0.7, "#4d6b53");
      stemGrad.addColorStop(1, "#67896c");

      ctx.strokeStyle = stemGrad;
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 58);
      ctx.quadraticCurveTo(curveBend, -stemLen * 0.52, curveBend * 0.35, -stemLen);
      ctx.stroke();

      // Daun selang-seling menempel di batang
      drawLeaf(ctx, curveBend * 0.55, -stemLen * 0.38, -0.65, 34, 11, "#58785e");
      drawLeaf(ctx, curveBend * 0.52, -stemLen * 0.58, 2.35, 30, 10, "#49674f");

      // Kepala bunga dengan gradasi radial
      const headX = curveBend * 0.35;
      const headY = -stemLen;

      ctx.shadowColor = "rgba(45, 35, 28, 0.16)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;

      for (let p = 0; p < 6; p++) {
        ctx.save();
        ctx.translate(headX, headY);
        ctx.rotate((p * Math.PI) / 3 + (seed - 0.5) * 0.25);
        const petalGrad = ctx.createRadialGradient(0, -14, 2, 0, -24, 30);
        petalGrad.addColorStop(0, "#ffffff");
        petalGrad.addColorStop(0.25, flower.color);
        petalGrad.addColorStop(1, "#6e4b4f");
        ctx.fillStyle = petalGrad;
        ctx.beginPath();
        ctx.ellipse(0, -24, 15, 27, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Pusat bunga
      ctx.shadowColor = "transparent";
      const centerGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, 14);
      centerGrad.addColorStop(0, "#fff9e6");
      centerGrad.addColorStop(1, "#d9a94e");
      ctx.fillStyle = centerGrad;
      ctx.beginPath();
      ctx.arc(headX, headY, 12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // 3. Pita berlapis + ekor pita di depan titik ikat (disamakan proporsinya dengan pita putih referensi)
  const ribbon = getRibbonById(ribbonId);
  const ribbonColor = ribbon?.color || "#cbb89d";
  const ribbonImg = ribbon?.asset ? await loadOptionalAsset(ribbon.asset) : null;

  // Ukuran referensi: lebar sekitar 34% kanvas (~218px di 640px), tinggi dijaga ikut rasio asli agar tidak melar
  const targetBowWidth = w * 0.34;
  const maxBowHeight = h * 0.25;
  const customScale = ribbon?.scale ?? 1;

  ctx.save();
  ctx.translate(knotX, knotY);
  const bowScale = (0.82 + tieProgress * 0.18) * customScale;
  ctx.scale(bowScale, bowScale);

  if (ribbonImg) {
    ctx.shadowColor = "rgba(40, 30, 22, 0.18)";
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 5;

    const natW = ribbonImg.naturalWidth || 190;
    const natH = ribbonImg.naturalHeight || 135;
    const aspect = natH / natW;

    let ribW = targetBowWidth;
    let ribH = ribW * aspect;
    if (ribH > maxBowHeight) {
      ribH = maxBowHeight;
      ribW = ribH / aspect;
    }

    const offsetY = ribbon?.offsetY ?? 0;
    ctx.drawImage(ribbonImg, -ribW / 2, -ribH * 0.34 + offsetY, ribW, ribH);
  } else {
    ctx.shadowColor = "rgba(40, 30, 22, 0.22)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;

    // Ekor pita menggantung
    ctx.strokeStyle = ribbonColor;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 6);
    ctx.quadraticCurveTo(-24, 42, -38, 68);
    ctx.moveTo(6, 6);
    ctx.quadraticCurveTo(24, 44, 42, 70);
    ctx.stroke();

    // Loop pita kiri & kanan
    ctx.fillStyle = ribbonColor;
    ctx.beginPath();
    ctx.ellipse(-30, -2, 28, 14, -0.28, 0, Math.PI * 2);
    ctx.ellipse(30, -2, 28, 14, 0.28, 0, Math.PI * 2);
    ctx.fill();

    // Simpul tengah
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function exportCanvasPng(canvas, filename = "floracipher-bouquet.png") {
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL("image/png");
  link.click();
}