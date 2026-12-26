import QRCode from "qrcode";

/**
 * Generates a high-resolution PNG data URL for a QR code with the
 * MyTapDesk logo cleanly embedded in the center inside a white rounded badge.
 * Uses errorCorrectionLevel "H" (30% redundancy) so phones scan reliably.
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

  const canvas = document.createElement("canvas");
  await QRCode.toCanvas(canvas, targetUrl, {
    width: size,
    margin: 2,
    errorCorrectionLevel: "H",
    color: { dark: "#0b0d12", light: "#ffffff" },
  });

  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas.toDataURL("image/png");

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Logo load failed"));
      el.src = logoSrc;
    });

    // Draw crisp white rounded pill behind the logo (~26% of QR size so it stays well within H error correction)
    const boxSize = Math.round(size * 0.26);
    const pad = Math.round(boxSize * 0.12);
    const x = Math.round((size - boxSize) / 2);
    const y = Math.round((size - boxSize) / 2);
    const radius = Math.round(boxSize * 0.22);

    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + boxSize - radius, y);
    ctx.quadraticCurveTo(x + boxSize, y, x + boxSize, y + radius);
    ctx.lineTo(x + boxSize, y + boxSize - radius);
    ctx.quadraticCurveTo(x + boxSize, y + boxSize, x + boxSize - radius, y + boxSize);
    ctx.lineTo(x + radius, y + boxSize);
    ctx.quadraticCurveTo(x, y + boxSize, x, y + boxSize - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
    ctx.fill();

    // Subtle crisp border around the center badge
    ctx.strokeStyle = "rgba(15, 23, 42, 0.1)";
    ctx.lineWidth = Math.max(1, Math.round(size * 0.004));
    ctx.stroke();

    // Maintain aspect ratio of the MyTapDesk logo inside the badge
    const innerSize = boxSize - pad * 2;
    const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
    let drawW = innerSize;
    let drawH = innerSize;
    if (aspect > 1) {
      drawH = innerSize / aspect;
    } else {
      drawW = innerSize * aspect;
    }
    const drawX = x + (boxSize - drawW) / 2;
    const drawY = y + (boxSize - drawH) / 2;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
  } catch {
    // Graceful fallback: return clean plain QR without logo
  }

  return canvas.toDataURL("image/png");
}
