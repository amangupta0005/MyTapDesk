import QRCode from "qrcode";

/**
 * Clean Standard MyTapDesk Branded QR Code:
 * - Crisp, standard black-and-white QR code (errorCorrectionLevel: "H")
 * - Pure white quiet zone and clean centered white pad
 * - Solid, unbroken M D logo mark placed neatly in the center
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
      color: { dark: "#000000", light: "#ffffff" },
    });
  }

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  await QRCode.toCanvas(canvas, targetUrl, {
    width: size,
    margin: 2,
    errorCorrectionLevel: "H",
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  });

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return canvas.toDataURL("image/png");
  }

  try {
    const logoImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Logo mark load failed"));
      el.src = logoSrc;
    });

    const aspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
    const drawW = size * 0.34;
    const drawH = drawW / aspect;
    const drawX = (size - drawW) / 2;
    const drawY = (size - drawH) / 2;

    const padX = Math.round(size * 0.02);
    const padY = Math.round(size * 0.02);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(
      drawX - padX,
      drawY - padY,
      drawW + padX * 2,
      drawH + padY * 2
    );

    ctx.drawImage(logoImg, drawX, drawY, drawW, drawH);
  } catch {
    // If logo fails to load, return the clean standard QR code as-is
  }

  return canvas.toDataURL("image/png");
}
