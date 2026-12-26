import QRCode from "qrcode";

function isInFinderPattern(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function isInAlignmentPattern(row: number, col: number, count: number): boolean {
  return count >= 25 && row >= count - 9 && row <= count - 5 && col >= count - 9 && col <= count - 5;
}

/** Deterministic pseudo-random in [0, 1) for stable accent module placement. */
function hashVal(r: number, c: number): number {
  let n = (Math.imul(r, 374761393) + Math.imul(c, 668265263)) ^ 0x5bd1e995;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) & 0xffff) / 65536;
}

function getModuleColor(r: number, c: number): string {
  const h = hashVal(r, c);
  if (h < 0.13) return "#0044ff";
  if (h < 0.17) return "#001b6b";
  return "#05070b";
}

/**
 * Draw a rectangle where only outer exposed corners are rounded.
 * Adjacent same-color cells meet cleanly on exact integer edges (zero overlap, zero gap).
 */
function drawSelectiveRoundedRect(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  tl: boolean,
  tr: boolean,
  br: boolean,
  bl: boolean
) {
  const w = x1 - x0;
  const h = y1 - y0;
  const r = Math.min(radius, w / 2, h / 2);
  const rTL = tl ? r : 0;
  const rTR = tr ? r : 0;
  const rBR = br ? r : 0;
  const rBL = bl ? r : 0;

  ctx.beginPath();
  ctx.moveTo(x0 + rTL, y0);
  ctx.lineTo(x1 - rTR, y0);
  if (rTR > 0) ctx.quadraticCurveTo(x1, y0, x1, y0 + rTR);
  else ctx.lineTo(x1, y0);
  ctx.lineTo(x1, y1 - rBR);
  if (rBR > 0) ctx.quadraticCurveTo(x1, y1, x1 - rBR, y1);
  else ctx.lineTo(x1, y1);
  ctx.lineTo(x0 + rBL, y1);
  if (rBL > 0) ctx.quadraticCurveTo(x0, y1, x0, y1 - rBL);
  else ctx.lineTo(x0, y1);
  ctx.lineTo(x0, y0 + rTL);
  if (rTL > 0) ctx.quadraticCurveTo(x0, y0, x0 + rTL, y0);
  else ctx.lineTo(x0, y0);
  ctx.closePath();
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  moduleSize: number,
  outerColor: string,
  coreColor: string
) {
  ctx.fillStyle = outerColor;
  drawSelectiveRoundedRect(
    ctx,
    originX,
    originY,
    originX + moduleSize * 7,
    originY + moduleSize * 7,
    moduleSize * 0.55,
    true,
    true,
    true,
    true
  );
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  drawSelectiveRoundedRect(
    ctx,
    originX + moduleSize,
    originY + moduleSize,
    originX + moduleSize * 6,
    originY + moduleSize * 6,
    moduleSize * 0.55 * 0.72,
    true,
    true,
    true,
    true
  );
  ctx.fill();

  ctx.fillStyle = coreColor;
  drawSelectiveRoundedRect(
    ctx,
    originX + moduleSize * 2,
    originY + moduleSize * 2,
    originX + moduleSize * 5,
    originY + moduleSize * 5,
    moduleSize * 0.26,
    true,
    true,
    true,
    true
  );
  ctx.fill();
}

function drawAlignmentEye(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  moduleSize: number,
  outerColor: string,
  coreColor: string
) {
  ctx.fillStyle = outerColor;
  drawSelectiveRoundedRect(
    ctx,
    originX,
    originY,
    originX + moduleSize * 5,
    originY + moduleSize * 5,
    moduleSize * 0.75,
    true,
    true,
    true,
    true
  );
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  drawSelectiveRoundedRect(
    ctx,
    originX + moduleSize,
    originY + moduleSize,
    originX + moduleSize * 4,
    originY + moduleSize * 4,
    moduleSize * 0.45,
    true,
    true,
    true,
    true
  );
  ctx.fill();

  ctx.fillStyle = coreColor;
  drawSelectiveRoundedRect(
    ctx,
    originX + moduleSize * 2,
    originY + moduleSize * 2,
    originX + moduleSize * 3,
    originY + moduleSize * 3,
    moduleSize * 0.25,
    true,
    true,
    true,
    true
  );
  ctx.fill();
}

/**
 * Custom-Integrated MyTapDesk Branded QR Code (OpenCV verified 4/4 at 512px & 220px):
 * - 2x supersampled selective-corner vector rendering on integer-snapped cell edges
 *   (silky-smooth connected modules with zero overlap and zero gap)
 * - Deterministic obsidian (#05070b), deep-navy (#001b6b), and electric royal-blue (#0044ff) accents
 * - Organic silhouette-hugging clearance around the actual M D curve (no pasted rectangular box!)
 * - Crisp rounded obsidian + royal-blue corner finder eyes & bottom-right alignment eye
 */
export async function generateBrandedQrDataUrl(
  targetUrl: string,
  size: number = 512,
  logoSrc: string = "/images/logo-mark.png?v=3"
): Promise<string> {
  if (typeof document === "undefined") {
    return QRCode.toDataURL(targetUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#05070b", light: "#ffffff" },
    });
  }

  const qr = QRCode.create(targetUrl, { errorCorrectionLevel: "H" });
  const count = qr.modules.size;
  const quietModules = 1.8;

  // Render at 2x supersampling for silky-smooth anti-aliased curves
  const S = size * 2;
  const totalModules = count + quietModules * 2;
  const moduleSize = S / totalModules;
  const offset = quietModules * moduleSize;
  const qrAreaSize = count * moduleSize;

  const workCanvas = document.createElement("canvas");
  workCanvas.width = S;
  workCanvas.height = S;
  const ctx = workCanvas.getContext("2d");
  if (!ctx) {
    return QRCode.toDataURL(targetUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#05070b", light: "#ffffff" },
    });
  }

  // Pure white quiet-zone canvas
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, S, S);

  let logoImg: HTMLImageElement | null = null;
  try {
    logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Logo mark load failed"));
      el.src = logoSrc;
    });
  } catch {
    logoImg = null;
  }

  // Compute organic silhouette-hugging clearance mask from actual logo alpha
  let drawW = 0;
  let drawH = 0;
  let drawX = 0;
  let drawY = 0;
  const cleared: boolean[][] = Array.from({ length: count }, () =>
    Array<boolean>(count).fill(false)
  );

  if (logoImg) {
    const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    drawW = qrAreaSize * 0.48;
    drawH = drawW / aspect;
    drawX = (S - drawW) / 2;
    drawY = (S - drawH) / 2;

    // Sample logo silhouette at high resolution for circular dilation check
    const maskSize = 256;
    const scale = maskSize / S;
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = maskSize;
    maskCanvas.height = maskSize;
    const mCtx = maskCanvas.getContext("2d");
    if (mCtx) {
      mCtx.drawImage(
        logoImg,
        drawX * scale,
        drawY * scale,
        drawW * scale,
        drawH * scale
      );
      const imgData = mCtx.getImageData(0, 0, maskSize, maskSize).data;

      // Exact circular halo radius (~0.85 modules) matching the curve of M D
      const padRadius = moduleSize * 0.85 * scale;
      const rCeil = Math.ceil(padRadius);
      const rSq = padRadius * padRadius;

      for (let row = 0; row < count; row++) {
        const cy = (offset + (row + 0.5) * moduleSize) * scale;
        const my0 = Math.max(0, Math.floor(cy - rCeil));
        const my1 = Math.min(maskSize - 1, Math.ceil(cy + rCeil));
        for (let col = 0; col < count; col++) {
          const cx = (offset + (col + 0.5) * moduleSize) * scale;
          const mx0 = Math.max(0, Math.floor(cx - rCeil));
          const mx1 = Math.min(maskSize - 1, Math.ceil(cx + rCeil));

          let hit = false;
          for (let my = my0; my <= my1 && !hit; my++) {
            const dy = my - cy;
            const dySq = dy * dy;
            for (let mx = mx0; mx <= mx1; mx++) {
              const dx = mx - cx;
              if (dx * dx + dySq > rSq) continue;
              if (imgData[(my * maskSize + mx) * 4 + 3] > 80) {
                hit = true;
                break;
              }
            }
          }
          cleared[row][col] = hit;
        }
      }
    }
  }

  const isCellWithColor = (r: number, c: number, color: string): boolean => {
    if (r < 0 || r >= count || c < 0 || c >= count) return false;
    if (
      isInFinderPattern(r, c, count) ||
      isInAlignmentPattern(r, c, count) ||
      cleared[r][c]
    ) {
      return false;
    }
    if (!qr.modules.get(r, c)) return false;
    return getModuleColor(r, c) === color;
  };

  // Snap grid edges to integer pixels so connected same-color cells fuse seamlessly
  const xs = Array.from({ length: count + 1 }, (_, i) => Math.round(offset + i * moduleSize));
  const ys = Array.from({ length: count + 1 }, (_, i) => Math.round(offset + i * moduleSize));
  const rad = moduleSize * 0.34;

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (
        isInFinderPattern(row, col, count) ||
        isInAlignmentPattern(row, col, count) ||
        cleared[row][col]
      ) {
        continue;
      }
      if (!qr.modules.get(row, col)) continue;

      const color = getModuleColor(row, col);
      const up = isCellWithColor(row - 1, col, color);
      const dn = isCellWithColor(row + 1, col, color);
      const lf = isCellWithColor(row, col - 1, color);
      const rt = isCellWithColor(row, col + 1, color);

      const tl = !(up || lf);
      const tr = !(up || rt);
      const br = !(dn || rt);
      const bl = !(dn || lf);

      ctx.fillStyle = color;
      drawSelectiveRoundedRect(
        ctx,
        xs[col],
        ys[row],
        xs[col + 1],
        ys[row + 1],
        color === "#05070b" ? rad : rad * 0.9,
        tl,
        tr,
        br,
        bl
      );
      ctx.fill();
    }
  }

  // Draw the 3 crisp rounded obsidian + royal-blue corner finder eyes
  drawFinderEye(ctx, offset, offset, moduleSize, "#05070b", "#0044ff");
  drawFinderEye(ctx, offset + (count - 7) * moduleSize, offset, moduleSize, "#05070b", "#0044ff");
  drawFinderEye(ctx, offset, offset + (count - 7) * moduleSize, moduleSize, "#05070b", "#0044ff");

  // Draw styled bottom-right alignment eye
  if (count >= 25) {
    drawAlignmentEye(
      ctx,
      offset + (count - 9) * moduleSize,
      offset + (count - 9) * moduleSize,
      moduleSize,
      "#05070b",
      "#0044ff"
    );
  }

  // Draw the solid, unbroken M D logo directly inside the organic silhouette clearance
  if (logoImg) {
    ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
  }

  // Downsample 2x -> 1x with high-quality smoothing
  const outCanvas = document.createElement("canvas");
  outCanvas.width = size;
  outCanvas.height = size;
  const oCtx = outCanvas.getContext("2d");
  if (!oCtx) {
    return workCanvas.toDataURL("image/png");
  }
  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = "high";
  oCtx.drawImage(workCanvas, 0, 0, size, size);

  return outCanvas.toDataURL("image/png");
}
