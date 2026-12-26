import QRCode from "qrcode";

function isInFinderPattern(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Draws a stylized rounded-squircle QR finder eye with dark outer ring
 * and electric royal-blue inner core (exact 7x7 / 5x5 / 3x3 proportions
 * so all phone cameras scan instantly).
 */
function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  moduleSize: number,
  coreColor: string
) {
  const outer = moduleSize * 7;
  const mid = moduleSize * 5;
  const inner = moduleSize * 3;

  // Outer dark squircle
  ctx.fillStyle = "#0b0d12";
  drawRoundedRect(ctx, originX, originY, outer, outer, moduleSize * 1.9);
  ctx.fill();

  // White ring cutout
  ctx.fillStyle = "#ffffff";
  drawRoundedRect(
    ctx,
    originX + moduleSize,
    originY + moduleSize,
    mid,
    mid,
    moduleSize * 1.25
  );
  ctx.fill();

  // Inner royal-blue core
  ctx.fillStyle = coreColor;
  drawRoundedRect(
    ctx,
    originX + moduleSize * 2,
    originY + moduleSize * 2,
    inner,
    inner,
    moduleSize * 0.9
  );
  ctx.fill();
}

/**
 * Generates a designer, artistic MyTapDesk QR code PNG data URL:
 * - Rounded dot-matrix modules instead of harsh squares
 * - Samples the MyTapDesk logo silhouette & royal-blue/black palette across the QR modules
 * - Subtle background watermark of the MyTapDesk logo
 * - Stylized squircle corner eyes with electric royal-blue cores
 * - Center rounded MyTapDesk badge within errorCorrectionLevel "H" limits
 */
export async function generateBrandedQrDataUrl(
  targetUrl: string,
  size: number = 512,
  logoSrc: string = "/images/logo-light.png?v=2"
): Promise<string> {
  if (typeof document === "undefined") {
    return QRCode.toDataURL(targetUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#0b0d12", light: "#ffffff" },
    });
  }

  const qr = QRCode.create(targetUrl, { errorCorrectionLevel: "H" });
  const count = qr.modules.size;
  const quietModules = 2.5;
  const totalModules = count + quietModules * 2;
  const moduleSize = size / totalModules;
  const offset = quietModules * moduleSize;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return QRCode.toDataURL(targetUrl, {
      width: size,
      margin: 2,
      errorCorrectionLevel: "H",
      color: { dark: "#0b0d12", light: "#ffffff" },
    });
  }

  // Pure white quiet-zone canvas
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  // Load MyTapDesk logo for both color-mapping the QR dots and rendering watermark + center badge
  let logoImg: HTMLImageElement | null = null;
  let sampledPixels: Uint8ClampedArray | null = null;
  let sampleW = 0;
  let sampleH = 0;

  try {
    logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Logo load failed"));
      el.src = logoSrc;
    });

    // Sample logo pixels into an offscreen canvas sized to the QR matrix
    const sampleCanvas = document.createElement("canvas");
    sampleW = count;
    sampleH = count;
    sampleCanvas.width = sampleW;
    sampleCanvas.height = sampleH;
    const sCtx = sampleCanvas.getContext("2d");
    if (sCtx) {
      const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
      let drawW = count * 0.94;
      let drawH = drawW / aspect;
      if (drawH > count * 0.94) {
        drawH = count * 0.94;
        drawW = drawH * aspect;
      }
      const dx = (count - drawW) / 2;
      const dy = (count - drawH) / 2;
      sCtx.drawImage(logoImg, dx, dy, drawW, drawH);
      sampledPixels = sCtx.getImageData(0, 0, count, count).data;
    }

    // Subtle soft background logo watermark (keeps full dark/light contrast for scanning)
    const wmAspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    let wmW = count * moduleSize * 0.9;
    let wmH = wmW / wmAspect;
    if (wmH > count * moduleSize * 0.9) {
      wmH = count * moduleSize * 0.9;
      wmW = wmH * wmAspect;
    }
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.drawImage(logoImg, (size - wmW) / 2, (size - wmH) / 2, wmW, wmH);
    ctx.restore();
  } catch {
    logoImg = null;
  }

  // Draw rounded artistic dot modules colored by the logo silhouette
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (isInFinderPattern(row, col, count)) continue;
      if (!qr.modules.get(row, col)) continue;

      const x = offset + col * moduleSize;
      const y = offset + row * moduleSize;

      // Determine module color from sampled logo pixel at (col, row)
      let fill = "#1e293b"; // subtle dark slate outside logo silhouette
      let dotScale = 0.82;

      if (sampledPixels) {
        const idx = (row * count + col) * 4;
        const r = sampledPixels[idx];
        const g = sampledPixels[idx + 1];
        const b = sampledPixels[idx + 2];
        const a = sampledPixels[idx + 3];

        if (a > 80) {
          // If the pixel is blue-dominant (the MyTapDesk royal blue quadrant), color the dot vivid royal blue
          if (b > 140 && b > r + 40) {
            fill = "#0044ff";
            dotScale = 0.94;
          } else {
            // Black logo body → crisp deep obsidian dot
            fill = "#0b0d12";
            dotScale = 0.92;
          }
        } else {
          // Outside the logo silhouette → lighter-weight dark dot so the logo shape pops cleanly!
          fill = "#334155";
          dotScale = 0.72;
        }
      }

      const dSize = moduleSize * dotScale;
      const dx = x + (moduleSize - dSize) / 2;
      const dy = y + (moduleSize - dSize) / 2;

      ctx.fillStyle = fill;
      drawRoundedRect(ctx, dx, dy, dSize, dSize, dSize * 0.46);
      ctx.fill();
    }
  }

  // Draw the 3 stylized corner finder eyes with electric royal-blue cores
  drawFinderEye(ctx, offset, offset, moduleSize, "#0044ff");
  drawFinderEye(ctx, offset + (count - 7) * moduleSize, offset, moduleSize, "#0044ff");
  drawFinderEye(ctx, offset, offset + (count - 7) * moduleSize, moduleSize, "#0044ff");

  // Clean centered MyTapDesk badge (kept compact ~23% for rock-solid H-level scanning)
  if (logoImg) {
    const boxW = Math.round(size * 0.25);
    const boxH = Math.round(boxW * 0.72);
    const bx = Math.round((size - boxW) / 2);
    const by = Math.round((size - boxH) / 2);
    const pad = Math.round(boxH * 0.14);

    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(11, 13, 18, 0.16)";
    ctx.shadowBlur = Math.round(size * 0.025);
    ctx.shadowOffsetY = Math.round(size * 0.006);
    drawRoundedRect(ctx, bx, by, boxW, boxH, Math.round(boxH * 0.24));
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = "rgba(0, 68, 255, 0.22)";
    ctx.lineWidth = Math.max(1.5, size * 0.004);
    drawRoundedRect(ctx, bx, by, boxW, boxH, Math.round(boxH * 0.24));
    ctx.stroke();

    const maxW = boxW - pad * 2;
    const maxH = boxH - pad * 2;
    const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    let drawW = maxW;
    let drawH = drawW / aspect;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = drawH * aspect;
    }
    ctx.drawImage(
      logoImg,
      bx + (boxW - drawW) / 2,
      by + (boxH - drawH) / 2,
      drawW,
      drawH
    );
    ctx.restore();
  }

  return canvas.toDataURL("image/png");
}
