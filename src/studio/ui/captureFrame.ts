/**
 * "Dùng làm khung đầu" on a video: the app takes the last frame itself, as a PNG at the video's own size
 * (AC-STU-09). Images (and the web preview's sample stills) are drawn as they are.
 */
const PNG = "image/png";

function toPng(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error("Không lấy được ảnh khung hình"));
        void blob.arrayBuffer().then((b) => resolve(new Uint8Array(b)), reject);
      },
      PNG,
    );
  });
}

function draw(source: CanvasImageSource, width: number, height: number): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("Máy không vẽ được khung hình"));
  ctx.drawImage(source, 0, 0, width, height);
  return toPng(canvas);
}

/** Last frame of a video URL (seeks just before the end). */
export function captureLastFrame(url: string, timeoutMs = 15_000): Promise<{ data: Uint8Array; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const v = document.createElement("video");
    v.crossOrigin = "anonymous";
    v.muted = true;
    v.preload = "auto";
    v.playsInline = true;
    const timer = setTimeout(() => fail(new Error("Video tải quá lâu — thử lại")), timeoutMs);
    const done = () => {
      clearTimeout(timer);
      v.removeAttribute("src");
      v.load();
    };
    const fail = (e: Error) => {
      done();
      reject(e);
    };
    v.onerror = () => fail(new Error("Không mở được video để lấy khung cuối"));
    v.onloadedmetadata = () => {
      const end = Number.isFinite(v.duration) ? Math.max(0, v.duration - 0.05) : 0;
      v.currentTime = end;
    };
    v.onseeked = () => {
      const w = v.videoWidth;
      const h = v.videoHeight;
      if (!w || !h) return fail(new Error("Video không có hình"));
      draw(v, w, h).then(
        (data) => {
          done();
          resolve({ data, width: w, height: h });
        },
        (e: unknown) => fail(e instanceof Error ? e : new Error(String(e))),
      );
    };
    v.src = url;
  });
}

/** A still image URL as PNG bytes (web preview stills). */
export function captureImage(url: string): Promise<{ data: Uint8Array; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => draw(img, img.naturalWidth, img.naturalHeight).then((data) => resolve({ data, width: img.naturalWidth, height: img.naturalHeight }), reject);
    img.onerror = () => reject(new Error("Không mở được ảnh"));
    img.src = url;
  });
}
