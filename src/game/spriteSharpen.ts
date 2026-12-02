/**
 * Alpha-safe 3x3 comic-ink unsharp mask applied to extracted character & dinosaur
 * sprite canvases so black ink outlines, faces, weapons, and scales stay razor-sharp
 * on HiDPI screens without introducing white/dark edge halos.
 */
export function sharpenSpriteCanvas(
  canvas: HTMLCanvasElement,
  amount = 0.45
): void {
  const w = canvas.width;
  const h = canvas.height;
  if (w < 4 || h < 4) return;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src);
  const centerWeight = 1 + 4 * amount;

  for (let y = 1; y < h - 1; y++) {
    const rowOffset = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = (rowOffset + x) * 4;
      const a = src[idx + 3];
      if (a < 150) continue;

      const idxL = idx - 4;
      const idxR = idx + 4;
      const idxU = idx - w * 4;
      const idxD = idx + w * 4;

      // Only sharpen interior pixels whose 4 neighbors are also substantially opaque
      // to guarantee zero ringing or outline artifacts along transparent borders.
      if (
        src[idxL + 3] < 110 ||
        src[idxR + 3] < 110 ||
        src[idxU + 3] < 110 ||
        src[idxD + 3] < 110
      ) {
        continue;
      }

      for (let c = 0; c < 3; c++) {
        const val =
          src[idx + c] * centerWeight -
          amount *
            (src[idxL + c] + src[idxR + c] + src[idxU + c] + src[idxD + c]);
        out[idx + c] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
    }
  }

  imgData.data.set(out);
  ctx.putImageData(imgData, 0, 0);
}
