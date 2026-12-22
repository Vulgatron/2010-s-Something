import studioBackdropUrl from './assets/images/studio_backdrop_10s_1797943193983.jpg';
import streamerCelebrateUrl from './assets/images/streamer_host_celebrate_1797943194220.jpg';
import streamerIdleUrl from './assets/images/streamer_host_idle_1797943194355.jpg';
import streamerWinceUrl from './assets/images/streamer_host_wince_1797943194907.jpg';
import type { HostMood } from './types';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rot: number;
  vrot: number;
  life: number;
  maxLife: number;
  flashPhase: number;
}

interface FloatingSpark {
  x: number;
  y: number;
  size: number;
  speedY: number;
  color: string;
  phase: number;
}

const SUNSET_COLORS = ['#e1306c', '#f77737', '#fcaf45', '#833ab4', '#2ee6a6'];

export class ArcadeCanvasFx {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private backdropImg: HTMLImageElement;
  private backdropReady = false;

  private hostPortraits: Record<HostMood, { img: HTMLImageElement; ready: boolean }>;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  private confetti: ConfettiPiece[] = [];
  private sparks: FloatingSpark[] = [];
  private glitchTimer = 0;
  private flashTimer = 0;
  private flashColor = '#2ee6a6';

  private hostCanvas: HTMLCanvasElement | null = null;
  private hostCtx: CanvasRenderingContext2D | null = null;
  private hostMood: HostMood = 'cool';
  private hostBounce = 0;

  constructor(canvas: HTMLCanvasElement, hostCanvas: HTMLCanvasElement | null) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Unable to acquire 2D canvas context');
    this.ctx = ctx;

    this.hostCanvas = hostCanvas;
    this.hostCtx = hostCanvas ? hostCanvas.getContext('2d') : null;

    this.backdropImg = new Image();
    this.backdropImg.onload = () => {
      this.backdropReady = true;
    };
    this.backdropImg.onerror = () => {
      if (!this.backdropImg.dataset.retried) {
        this.backdropImg.dataset.retried = '1';
        this.backdropImg.src = `${studioBackdropUrl}${studioBackdropUrl.includes('?') ? '&' : '?'}r=1`;
      }
    };
    this.backdropImg.src = studioBackdropUrl;
    if (this.backdropImg.complete && this.backdropImg.naturalWidth > 0) {
      this.backdropReady = true;
    }

    this.hostPortraits = {
      cool: this.loadPortrait(streamerIdleUrl),
      happy: this.loadPortrait(streamerCelebrateUrl),
      shocked: this.loadPortrait(streamerWinceUrl),
    };

    this.resize();
    this.initSparks();
    this.render();
    this.renderHostSprite();
  }

  private loadPortrait(src: string): { img: HTMLImageElement; ready: boolean } {
    const slot = { img: new Image(), ready: false };
    let retried = false;
    slot.img.onload = () => {
      slot.ready = true;
      this.renderHostSprite();
    };
    slot.img.onerror = () => {
      if (!retried) {
        retried = true;
        slot.img.src = `${src}${src.includes('?') ? '&' : '?'}r=1`;
      }
    };
    slot.img.src = src;
    if (slot.img.complete && slot.img.naturalWidth > 0) {
      slot.ready = true;
    }
    return slot;
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(240, window.innerHeight);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private initSparks(): void {
    this.sparks = [];
    for (let i = 0; i < 24; i++) {
      this.sparks.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        size: 2 + Math.floor(Math.random() * 4),
        speedY: 10 + Math.random() * 20,
        color: SUNSET_COLORS[i % SUNSET_COLORS.length],
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public setHostMood(mood: HostMood): void {
    this.hostMood = mood;
    this.hostBounce = 1;
    this.renderHostSprite();
  }

  public triggerConfetti(intensity = 1): void {
    const count = Math.min(110, Math.floor(55 * intensity));
    const origins = [
      { x: this.width * 0.25, y: this.height * 0.45 },
      { x: this.width * 0.75, y: this.height * 0.45 },
      { x: this.width * 0.5, y: this.height * 0.35 },
    ];
    for (let i = 0; i < count; i++) {
      const origin = origins[i % origins.length];
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.35;
      const speed = 220 + Math.random() * 440;
      this.confetti.push({
        x: origin.x + (Math.random() - 0.5) * 80,
        y: origin.y + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        w: 7 + Math.random() * 8,
        h: 5 + Math.random() * 6,
        color: SUNSET_COLORS[Math.floor(Math.random() * SUNSET_COLORS.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        life: 0,
        maxLife: 1.3 + Math.random() * 0.9,
        flashPhase: Math.random() * Math.PI * 2,
      });
    }
    this.flashColor = '#2ee6a6';
    this.flashTimer = 0.22;
  }

  public triggerGlitch(): void {
    this.glitchTimer = 0.44;
    this.flashColor = '#e1306c';
    this.flashTimer = 0.24;
  }

  public triggerFlash(color: string, duration = 0.22): void {
    this.flashColor = color;
    this.flashTimer = Math.max(this.flashTimer, duration);
  }

  public step(dt: number): void {
    const clamped = Math.min(0.1, Math.max(0, dt));
    this.time += clamped;

    if (this.glitchTimer > 0) this.glitchTimer = Math.max(0, this.glitchTimer - clamped);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - clamped);
    if (this.hostBounce > 0) this.hostBounce = Math.max(0, this.hostBounce - clamped * 3.2);

    // Ambient floating studio RGB sparks
    for (const s of this.sparks) {
      s.y -= s.speedY * clamped;
      if (s.y < -12) {
        s.y = this.height + 12;
        s.x = Math.random() * this.width;
      }
    }

    // Update confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const p = this.confetti[i];
      p.life += clamped;
      if (p.life >= p.maxLife) {
        this.confetti.splice(i, 1);
        continue;
      }
      p.vy += 680 * clamped;
      p.vx *= 0.985;
      p.x += p.vx * clamped;
      p.y += p.vy * clamped;
      p.rot += p.vrot * clamped;
    }

    this.render();
    this.renderHostSprite();
  }

  private renderHostSprite(): void {
    if (!this.hostCanvas || !this.hostCtx) return;
    const ctx = this.hostCtx;
    const w = this.hostCanvas.width;
    const h = this.hostCanvas.height;

    ctx.fillStyle = '#0e0c15';
    ctx.fillRect(0, 0, w, h);

    const slot = this.hostPortraits[this.hostMood]?.ready
      ? this.hostPortraits[this.hostMood]
      : this.hostPortraits.cool;
    if (!slot?.ready) {
      // Draw stylized 2016 IG Sunset creator emblem while portrait decodes or if offline
      const grad = ctx.createLinearGradient(0, h, w, 0);
      grad.addColorStop(0, '#833ab4');
      grad.addColorStop(0.45, '#e1306c');
      grad.addColorStop(0.8, '#f77737');
      grad.addColorStop(1, '#fcaf45');
      ctx.save();
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f7f6fb';
      ctx.font = `900 ${Math.round(w * 0.24)}px "Archivo Black", Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('10s', w * 0.5, h * 0.46);
      ctx.fillStyle = '#fcaf45';
      ctx.font = `700 ${Math.round(w * 0.08)}px "JetBrains Mono", monospace`;
      ctx.fillText('LIVE CAM', w * 0.5, h * 0.68);
      ctx.restore();
      return;
    }

    const bob = Math.sin(this.time * 3.8) * 2.5;
    const jump = Math.sin(this.hostBounce * Math.PI) * -7;
    const shakeX =
      this.hostMood === 'shocked' && this.hostBounce > 0 ? Math.sin(this.time * 52) * 5 : 0;

    // Cover-fit with slight bleed so rhythmic movement never shows edge gaps
    const img = slot.img;
    const scale = Math.max(w / img.width, h / img.height) * 1.08;
    const dw = img.width * scale;
    const dh = img.height * scale;
    const dx = (w - dw) * 0.5 + shakeX;
    const dy = (h - dh) * 0.48 + bob + jump;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, dx, dy, dw, dh);

    // Subtle dark creator studio vignette
    const rim = ctx.createLinearGradient(0, h * 0.72, 0, h);
    rim.addColorStop(0, 'rgba(11, 10, 16, 0)');
    rim.addColorStop(1, 'rgba(11, 10, 16, 0.46)');
    ctx.fillStyle = rim;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Base deep obsidian studio fill
    ctx.fillStyle = '#0b0a10';
    ctx.fillRect(0, 0, w, h);

    // Draw generated late-2010s RGB creator studio backdrop covering viewport
    if (this.backdropReady) {
      const imgRatio = this.backdropImg.width / this.backdropImg.height;
      const viewRatio = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (viewRatio > imgRatio) {
        dh = w / imgRatio;
        dy = (h - dh) * 0.5;
      } else {
        dw = h * imgRatio;
        dx = (w - dw) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.drawImage(this.backdropImg, dx, dy, dw, dh);
      ctx.restore();

      // Subtle vignette so the central broadcast deck commands focus
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        Math.min(w, h) * 0.25,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.75,
      );
      vig.addColorStop(0, 'rgba(11, 10, 16, 0.28)');
      vig.addColorStop(1, 'rgba(8, 7, 13, 0.78)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    // Subtle animated ambient sparks in background
    for (const s of this.sparks) {
      const twinkle = 0.25 + 0.5 * Math.abs(Math.sin(this.time * 2.5 + s.phase));
      ctx.fillStyle = s.color;
      ctx.globalAlpha = twinkle * 0.5;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Subtle studio flash on correct/wrong
    if (this.flashTimer > 0) {
      ctx.save();
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = (this.flashTimer / 0.24) * 0.14;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // Sunset confetti bursts
    for (const p of this.confetti) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      const strobe = Math.sin(this.time * 28 + p.flashPhase) > 0 ? 1 : 0.5;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha * strobe;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = alpha * strobe * 0.35;
      ctx.fillRect(-p.w * 0.25, -p.h * 0.25, p.w * 0.5, p.h * 0.5);
      ctx.restore();
    }

    // Stream signal tear glitch on wrong answer / timeout
    if (this.glitchTimer > 0) {
      const strength = this.glitchTimer / 0.44;
      ctx.save();
      const slices = 12;
      for (let i = 0; i < slices; i++) {
        const sy = Math.random() * h;
        const sh = 2 + Math.random() * 12;
        ctx.fillStyle = i % 3 === 0 ? '#e1306c' : i % 3 === 1 ? '#fcaf45' : '#ffffff';
        ctx.globalAlpha = (0.1 + Math.random() * 0.24) * strength;
        ctx.fillRect(0, sy, w, sh);
      }
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 65; i++) {
        ctx.globalAlpha = Math.random() * 0.45 * strength;
        ctx.fillRect(Math.random() * w, Math.random() * h, 4, 2);
      }
      ctx.restore();
    }
  }
}
