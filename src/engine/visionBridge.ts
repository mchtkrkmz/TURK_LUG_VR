// Real-Time Browser Camera (MediaDevices / WebRTC) & IMAQdx Computer Vision Pipeline
// Works directly on Desktop Webcams, USB Microscopes, and Meta Quest 3 Browser cameras,
// with a calibrated optical test target fallback when camera stream is not started.

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
}

export type VisionFilterMode = 'sobel_edge' | 'threshold' | 'grayscale' | 'invert' | 'color_red';

export interface VisionFrame {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  source: 'live' | 'test_target';
  fps: number;
  luma: number;
  frameSeq: number;
}

export interface VisionFilterResult {
  frame: VisionFrame;
  edgePercent: number;
  histogram: number[];
}

export interface VisionBlobResult {
  cx: number; // -100..100
  cy: number; // -100..100
  areaPercent: number;
  detected: boolean;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  summary: string;
}

export interface VisionROIResult {
  r: number;
  g: number;
  b: number;
  luma: number;
  motionPercent: number;
  motionDetected: boolean;
}

const PROC_W = 160;
const PROC_H = 120;

class VisionIOBridge {
  private stream: MediaStream | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private captureCanvas: HTMLCanvasElement | null = null;
  private captureCtx: CanvasRenderingContext2D | null = null;

  private activeDeviceId = '';
  private activeLabel = '';
  private isLive = false;
  private lastError = '';
  private frameSeq = 0;
  private lastFrameTs = 0;
  private measuredFps = 0;

  private prevLumaBuffer: Uint8Array | null = null;
  private latestFrame: VisionFrame | null = null;
  private processedCanvases = new Map<string, HTMLCanvasElement>();

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
  }

  public getStatus() {
    return {
      active: this.isLive,
      deviceId: this.activeDeviceId,
      label: this.activeLabel || 'Test Target',
      fps: this.measuredFps,
      error: this.lastError,
      stream: this.stream,
    };
  }

  public async listCameras(): Promise<CameraDeviceInfo[]> {
    if (!this.isSupported() || !navigator.mediaDevices.enumerateDevices) {
      return [];
    }
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices
        .filter((d) => d.kind === 'videoinput')
        .map((d, idx) => ({
          deviceId: d.deviceId,
          label: d.label || `Camera ${idx + 1} (${d.deviceId.slice(0, 6) || 'default'})`,
        }));
    } catch {
      return [];
    }
  }

  public async startCamera(deviceId?: string): Promise<{ ok: boolean; error?: string }> {
    if (!this.isSupported()) {
      this.lastError = 'MediaDevices API not available';
      return { ok: false, error: 'unsupported' };
    }

    try {
      this.stopCamera();

      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
          : { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'environment' },
        audio: false,
      };

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch {
        // Fallback if facingMode 'environment' or exact deviceId fails on desktop
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      this.stream = stream;
      const track = stream.getVideoTracks()[0];
      this.activeDeviceId = track?.getSettings?.().deviceId ?? deviceId ?? '';
      this.activeLabel = track?.label || 'Live USB / Quest Camera';

      const video = document.createElement('video');
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      this.videoEl = video;

      if (!this.captureCanvas) {
        this.captureCanvas = document.createElement('canvas');
        this.captureCanvas.width = PROC_W;
        this.captureCanvas.height = PROC_H;
        this.captureCtx = this.captureCanvas.getContext('2d', { willReadFrequently: true });
      }

      this.isLive = true;
      this.lastError = '';
      this.lastFrameTs = performance.now();
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Camera permission denied';
      this.lastError = msg;
      this.isLive = false;
      return { ok: false, error: msg };
    }
  }

  public stopCamera(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.srcObject = null;
      this.videoEl = null;
    }
    this.isLive = false;
    this.measuredFps = 0;
  }

  /**
   * Grab the current live camera frame (or generate a moving calibrated optical test target if camera is idle).
   */
  public grabFrame(simTimeSec: number): VisionFrame {
    if (!this.captureCanvas) {
      this.captureCanvas = document.createElement('canvas');
      this.captureCanvas.width = PROC_W;
      this.captureCanvas.height = PROC_H;
      this.captureCtx = this.captureCanvas.getContext('2d', { willReadFrequently: true });
    }
    const ctx = this.captureCtx!;

    if (this.isLive && this.videoEl && this.videoEl.readyState >= 2) {
      ctx.drawImage(this.videoEl, 0, 0, PROC_W, PROC_H);
      const now = performance.now();
      const dt = Math.max(1, now - this.lastFrameTs);
      this.measuredFps = Math.round(0.8 * this.measuredFps + 0.2 * (1000 / dt));
      this.lastFrameTs = now;
    } else {
      // Calibrated LabVIEW IMAQ Optical Test Target (moving glowing target + calibration grid)
      ctx.fillStyle = '#09111a';
      ctx.fillRect(0, 0, PROC_W, PROC_H);

      ctx.strokeStyle = '#1e3347';
      ctx.lineWidth = 1;
      for (let x = 20; x < PROC_W; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, PROC_H);
        ctx.stroke();
      }
      for (let y = 20; y < PROC_H; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(PROC_W, y);
        ctx.stroke();
      }

      // Moving high-contrast calibration puck (great for real Sobel Edge & Blob Tracking demos)
      const cx = PROC_W / 2 + Math.cos(simTimeSec * 1.1) * 46;
      const cy = PROC_H / 2 + Math.sin(simTimeSec * 1.6) * 32;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();

      // Secondary reference fiducial square
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, 24, 24);
      this.measuredFps = 20;
    }

    const imgData = ctx.getImageData(0, 0, PROC_W, PROC_H);
    const data = imgData.data;
    let sumLuma = 0;
    for (let i = 0; i < data.length; i += 16) {
      sumLuma += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }
    const luma = sumLuma / (data.length / 16);

    this.frameSeq += 1;
    const frame: VisionFrame = {
      width: PROC_W,
      height: PROC_H,
      rgba: data,
      source: this.isLive ? 'live' : 'test_target',
      fps: Math.max(1, this.measuredFps),
      luma: Number(luma.toFixed(1)),
      frameSeq: this.frameSeq,
    };
    this.latestFrame = frame;
    return frame;
  }

  public getLatestFrame(simTimeSec: number): VisionFrame {
    return this.latestFrame ?? this.grabFrame(simTimeSec);
  }

  public applyFilter(
    src: VisionFrame,
    mode: VisionFilterMode,
    threshold: number,
  ): VisionFilterResult {
    const { width, height, rgba } = src;
    const out = new Uint8ClampedArray(rgba.length);
    const hist = new Array<number>(16).fill(0);
    const gray = new Uint8Array(width * height);

    for (let i = 0, p = 0; i < rgba.length; i += 4, p++) {
      const g = Math.round(0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]);
      gray[p] = g;
      hist[Math.min(15, g >> 4)] += 1;
    }

    let activePixels = 0;
    const totalPixels = width * height;
    const thr = Math.max(0, Math.min(255, threshold));

    if (mode === 'sobel_edge') {
      for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
          const idx = y * width + x;
          const gx =
            -gray[idx - width - 1] +
            gray[idx - width + 1] -
            2 * gray[idx - 1] +
            2 * gray[idx + 1] -
            gray[idx + width - 1] +
            gray[idx + width + 1];
          const gy =
            -gray[idx - width - 1] -
            2 * gray[idx - width] -
            gray[idx - width + 1] +
            gray[idx + width - 1] +
            2 * gray[idx + width] +
            gray[idx + width + 1];
          const mag = Math.min(255, Math.abs(gx) + Math.abs(gy));
          const isEdge = mag > thr;
          if (isEdge) activePixels++;
          const o = idx * 4;
          out[o] = isEdge ? 56 : 8;
          out[o + 1] = isEdge ? 225 : 14;
          out[o + 2] = isEdge ? 255 : 22;
          out[o + 3] = 255;
        }
      }
    } else if (mode === 'threshold') {
      for (let p = 0; p < totalPixels; p++) {
        const on = gray[p] >= thr;
        if (on) activePixels++;
        const o = p * 4;
        const v = on ? 245 : 12;
        out[o] = v;
        out[o + 1] = on ? 255 : 16;
        out[o + 2] = on ? 235 : 24;
        out[o + 3] = 255;
      }
    } else if (mode === 'color_red') {
      for (let p = 0; p < totalPixels; p++) {
        const o = p * 4;
        const r = rgba[o];
        const g = rgba[o + 1];
        const b = rgba[o + 2];
        const match = r > thr && r > g * 1.35 && r > b * 1.35;
        if (match) activePixels++;
        out[o] = match ? 255 : gray[p] * 0.25;
        out[o + 1] = match ? 64 : gray[p] * 0.25;
        out[o + 2] = match ? 64 : gray[p] * 0.3;
        out[o + 3] = 255;
      }
    } else if (mode === 'invert') {
      for (let p = 0; p < totalPixels; p++) {
        const o = p * 4;
        out[o] = 255 - rgba[o];
        out[o + 1] = 255 - rgba[o + 1];
        out[o + 2] = 255 - rgba[o + 2];
        out[o + 3] = 255;
        if (gray[p] > thr) activePixels++;
      }
    } else {
      // grayscale
      for (let p = 0; p < totalPixels; p++) {
        const o = p * 4;
        const g = gray[p];
        out[o] = g;
        out[o + 1] = g;
        out[o + 2] = g;
        out[o + 3] = 255;
        if (g > thr) activePixels++;
      }
    }

    const maxBin = Math.max(1, ...hist);
    const normHist = hist.map((h) => Number(((h / maxBin) * 10).toFixed(2)));

    return {
      frame: {
        width,
        height,
        rgba: out,
        source: src.source,
        fps: src.fps,
        luma: src.luma,
        frameSeq: src.frameSeq,
      },
      edgePercent: Number(((activePixels / totalPixels) * 100).toFixed(1)),
      histogram: normHist,
    };
  }

  public trackBlob(src: VisionFrame, threshold: number): VisionBlobResult {
    const { width, height, rgba } = src;
    const thr = Math.max(20, Math.min(245, threshold));
    let sumX = 0;
    let sumY = 0;
    let count = 0;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;

    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        const o = (y * width + x) * 4;
        const r = rgba[o];
        const g = rgba[o + 1];
        const b = rgba[o + 2];
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const isRedTarget = r > 140 && r > g * 1.3 && r > b * 1.3;
        if (luma >= thr || isRedTarget) {
          sumX += x;
          sumY += y;
          count += 1;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    const sampledTotal = (width / 2) * (height / 2);
    const areaPercent = Number(((count / sampledTotal) * 100).toFixed(1));
    const detected = count >= 8;
    const cx = detected ? Number((((sumX / count) / width - 0.5) * 200).toFixed(1)) : 0;
    const cy = detected ? Number(((0.5 - (sumY / count) / height) * 200).toFixed(1)) : 0;

    return {
      cx,
      cy,
      areaPercent,
      detected,
      minX: detected ? minX / width : 0,
      minY: detected ? minY / height : 0,
      maxX: detected ? maxX / width : 0,
      maxY: detected ? maxY / height : 0,
      summary: detected ? `X:${cx.toFixed(0)} Y:${cy.toFixed(0)} (${areaPercent}%)` : 'NO TARGET',
    };
  }

  public analyzeROI(src: VisionFrame, threshold: number): VisionROIResult {
    const { width, height, rgba } = src;
    const x0 = Math.floor(width * 0.25);
    const x1 = Math.floor(width * 0.75);
    const y0 = Math.floor(height * 0.25);
    const y1 = Math.floor(height * 0.75);

    if (!this.prevLumaBuffer || this.prevLumaBuffer.length !== width * height) {
      this.prevLumaBuffer = new Uint8Array(width * height);
    }

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let count = 0;
    let motionPixels = 0;

    for (let y = y0; y < y1; y += 2) {
      for (let x = x0; x < x1; x += 2) {
        const p = y * width + x;
        const o = p * 4;
        const r = rgba[o];
        const g = rgba[o + 1];
        const b = rgba[o + 2];
        const luma = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
        if (Math.abs(luma - this.prevLumaBuffer[p]) > 18) {
          motionPixels += 1;
        }
        this.prevLumaBuffer[p] = luma;
        sumR += r;
        sumG += g;
        sumB += b;
        count += 1;
      }
    }

    const rAvg = Math.round(sumR / Math.max(1, count));
    const gAvg = Math.round(sumG / Math.max(1, count));
    const bAvg = Math.round(sumB / Math.max(1, count));
    const luma = Math.round(0.299 * rAvg + 0.587 * gAvg + 0.114 * bAvg);
    const motionPercent = Number(((motionPixels / Math.max(1, count)) * 100).toFixed(1));

    return {
      r: rAvg,
      g: gAvg,
      b: bAvg,
      luma,
      motionPercent,
      motionDetected: motionPercent > Math.max(2, threshold * 0.1),
    };
  }

  /**
   * Renders a VisionFrame onto a cached scratch canvas so Three.js CanvasTexture can blit it cleanly.
   */
  public getBlitCanvas(cacheKey: string, frame: VisionFrame): HTMLCanvasElement {
    let canvas = this.processedCanvases.get(cacheKey);
    if (!canvas || canvas.width !== frame.width || canvas.height !== frame.height) {
      canvas = document.createElement('canvas');
      canvas.width = frame.width;
      canvas.height = frame.height;
      this.processedCanvases.set(cacheKey, canvas);
    }
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const img = new ImageData(new Uint8ClampedArray(frame.rgba), frame.width, frame.height);
      ctx.putImageData(img, 0, 0);
    }
    return canvas;
  }
}

export const visionBridge = new VisionIOBridge();
