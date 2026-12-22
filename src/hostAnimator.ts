import streamerCelebrateUrl from './assets/images/streamer_host_celebrate_1797943194220.jpg';
import streamerIdleUrl from './assets/images/streamer_host_idle_1797943194355.jpg';
import streamerWinceUrl from './assets/images/streamer_host_wince_1797943194907.jpg';
import type { HostAnimState } from './types';

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

const SPARKLE_COLORS = ['#fcaf45', '#f77737', '#e1306c', '#2ee6a6', '#ffffff'];

export class GameShowHostAnimator {
  private canvas: HTMLCanvasElement | null;
  private ctx: CanvasRenderingContext2D | null;
  private portraits: Record<HostAnimState, { img: HTMLImageElement; ready: boolean }>;

  private state: HostAnimState = 'idle';
  private stateTime = 0;
  private totalTime = 0;
  private currentFrame = 0;
  private impactPulse = 0;
  private sparkles: SparkleParticle[] = [];
  private sparkleSpawnAccum = 0;

  constructor(canvas: HTMLCanvasElement | null) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;

    this.portraits = {
      idle: this.loadPortrait(streamerIdleUrl),
      celebrate: this.loadPortrait(streamerCelebrateUrl),
      wince: this.loadPortrait(streamerWinceUrl),
    };

    this.render();
  }

  private loadPortrait(src: string): { img: HTMLImageElement; ready: boolean } {
    const slot = { img: new Image(), ready: false };
    let retried = false;
    slot.img.onload = () => {
      slot.ready = true;
      this.render();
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

  public getState(): HostAnimState {
    return this.state;
  }

  public getCurrentFrame(): number {
    return this.currentFrame;
  }

  public isLoaded(): boolean {
    return this.portraits.idle.ready;
  }

  public setState(next: HostAnimState): void {
    this.state = next;
    this.stateTime = 0;
    this.impactPulse = 1;
    this.sparkleSpawnAccum = 0;

    if (next === 'celebrate') {
      this.spawnSparkleBurst(10);
    } else if (next === 'idle') {
      this.sparkles = [];
    }

    this.updateFrameIndex();
    this.render();
  }

  private spawnSparkleBurst(count: number): void {
    if (!this.canvas) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 26 + Math.random() * 54;
      this.sparkles.push({
        x: w * (0.18 + Math.random() * 0.64),
        y: h * (0.15 + Math.random() * 0.58),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 3 + Math.floor(Math.random() * 4),
        color: SPARKLE_COLORS[i % SPARKLE_COLORS.length],
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
      });
    }
  }

  private updateFrameIndex(): void {
    if (this.state === 'celebrate') {
      this.currentFrame = 4 + (Math.floor(this.stateTime * 6) % 4);
    } else if (this.state === 'wince') {
      this.currentFrame = 8 + (Math.floor(this.stateTime * 5) % 4);
    } else {
      this.currentFrame = Math.floor(this.stateTime * 4) % 4;
    }
  }

  public step(dt: number): void {
    const clamped = Math.min(0.1, Math.max(0, dt));
    this.totalTime += clamped;
    this.stateTime += clamped;
    if (this.impactPulse > 0) {
      this.impactPulse = Math.max(0, this.impactPulse - clamped * 3.0);
    }

    this.updateFrameIndex();

    if (this.state === 'celebrate') {
      this.sparkleSpawnAccum += clamped;
      if (this.sparkleSpawnAccum >= 0.24) {
        this.sparkleSpawnAccum = 0;
        this.spawnSparkleBurst(3);
      }
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += clamped;
      if (s.life >= s.maxLife) {
        this.sparkles.splice(i, 1);
        continue;
      }
      s.x += s.vx * clamped;
      s.y += s.vy * clamped;
      s.vy += 34 * clamped;
    }

    this.render();
  }

  public render(): void {
    if (!this.canvas || !this.ctx) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.fillStyle = '#0e0c15';
    ctx.fillRect(0, 0, w, h);

    // 1. Draw high-res 2010s RGB desk streamer portrait with energetic creator-cam motion
    const slot = this.portraits[this.state].ready
      ? this.portraits[this.state]
      : this.portraits.idle;

    if (slot.ready) {
      let offsetX = 0;
      let offsetY = 0;
      let tilt = 0;
      let zoom = 1.09;

      if (this.state === 'celebrate') {
        offsetY =
          -Math.abs(Math.sin(this.stateTime * 10.5)) * 6 -
          Math.sin(this.impactPulse * Math.PI) * 8;
        tilt = Math.sin(this.stateTime * 7.5) * 0.03;
        zoom = 1.12 + Math.sin(this.impactPulse * Math.PI) * 0.04;
      } else if (this.state === 'wince') {
        offsetX =
          this.impactPulse > 0 ? Math.sin(this.totalTime * 62) * 7 * this.impactPulse : 0;
        offsetY = 3 + Math.sin(this.stateTime * 3.2) * 1.5;
        tilt = this.impactPulse > 0 ? Math.sin(this.totalTime * 48) * 0.035 * this.impactPulse : -0.015;
        zoom = 1.1;
      } else {
        offsetY = Math.sin(this.totalTime * 3.6) * 2.5;
        tilt = Math.sin(this.totalTime * 1.8) * 0.012;
      }

      const img = slot.img;
      const scale = Math.max(w / img.width, h / img.height) * zoom;
      const dw = img.width * scale;
      const dh = img.height * scale;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(w * 0.5 + offsetX, h * 0.5 + offsetY);
      ctx.rotate(tilt);
      ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();
    } else {
      const grad = ctx.createLinearGradient(0, h, w, 0);
      grad.addColorStop(0, '#833ab4');
      grad.addColorStop(0.5, '#e1306c');
      grad.addColorStop(1, '#fcaf45');
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f7f6fb';
      ctx.font = `900 ${Math.round(w * 0.24)}px "Archivo Black", Impact, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('10s', w * 0.5, h * 0.48);
      ctx.restore();
    }

    // 2. Subtle sunset RGB studio color rim overlay matching streamer mood
    const rimGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (this.state === 'celebrate') {
      rimGrad.addColorStop(0, 'rgba(252, 175, 69, 0.16)');
      rimGrad.addColorStop(0.55, 'rgba(11, 10, 16, 0)');
      rimGrad.addColorStop(1, 'rgba(46, 230, 166, 0.22)');
    } else if (this.state === 'wince') {
      rimGrad.addColorStop(0, 'rgba(225, 48, 108, 0.2)');
      rimGrad.addColorStop(0.55, 'rgba(11, 10, 16, 0)');
      rimGrad.addColorStop(1, 'rgba(225, 48, 108, 0.26)');
    } else {
      rimGrad.addColorStop(0, 'rgba(247, 119, 55, 0.06)');
      rimGrad.addColorStop(0.7, 'rgba(11, 10, 16, 0)');
      rimGrad.addColorStop(1, 'rgba(11, 10, 16, 0.44)');
    }
    ctx.fillStyle = rimGrad;
    ctx.fillRect(0, 0, w, h);

    // 3. State-specific VFX overlays
    if (this.state === 'celebrate' || this.sparkles.length > 0) {
      for (const s of this.sparkles) {
        const alpha = Math.max(0, 1 - s.life / s.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        const px = Math.round(s.x);
        const py = Math.round(s.y);
        const r = s.size;
        ctx.fillRect(px - r, py - 1, r * 2 + 1, 2);
        ctx.fillRect(px - 1, py - r, 2, r * 2 + 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px - 1, py - 1, 2, 2);
        ctx.restore();
      }
    }

    if (this.state === 'wince') {
      // Animated comic sweat drop near streamer temple
      const dropCycle = (this.stateTime * 1.45) % 1;
      const dropX = Math.round(w * 0.76);
      const dropY = Math.round(h * 0.18 + dropCycle * 22);
      const dropAlpha = dropCycle < 0.8 ? 0.92 : (1 - dropCycle) * 4.5;
      ctx.save();
      ctx.globalAlpha = Math.max(0, dropAlpha);
      ctx.fillStyle = '#60d6ff';
      ctx.beginPath();
      ctx.moveTo(dropX, dropY);
      ctx.quadraticCurveTo(dropX + 8, dropY + 12, dropX, dropY + 16);
      ctx.quadraticCurveTo(dropX - 8, dropY + 12, dropX, dropY);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dropX - 2, dropY + 8, 2, 3);
      ctx.restore();

      // Brief sunset stream-lag glitch tear line on initial impact
      if (this.impactPulse > 0.15) {
        ctx.save();
        ctx.globalAlpha = this.impactPulse * 0.44;
        ctx.fillStyle = '#e1306c';
        const tearY = Math.floor((Math.sin(this.totalTime * 45) * 0.5 + 0.5) * h);
        ctx.fillRect(0, tearY, w, 5);
        ctx.fillStyle = '#fcaf45';
        ctx.fillRect(0, (tearY + 28) % h, w, 2);
        ctx.restore();
      }
    }
  }
}
