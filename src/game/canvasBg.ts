interface RainColumn {
  x: number;
  y: number;
  speed: number;
  len: number;
  glyphs: string;
}

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface DriftNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const GLYPHS = '01ABCDEF23456789';

export class CryptexCanvasBg {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgCache: HTMLCanvasElement | null = null;
  private rafId: number | null = null;
  private lastTs = 0;
  private frameAccum = 0;
  private width = 1280;
  private height = 720;
  private enabled = true;
  private reducedMotion = false;
  private columns: RainColumn[] = [];
  private nodes: DriftNode[] = [];
  private particles: BurstParticle[] = [];
  private particleCursor = 0;
  private activeParticles = 0;
  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas 2D unavailable');
    this.ctx = context;

    for (let i = 0; i < 64; i++) {
      this.particles.push({
        active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#00D4FF',
      });
    }

    this.handleResize();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(document.documentElement);
    } else {
      window.addEventListener('resize', () => this.handleResize());
    }
  }

  setPreferences(rainEnabled: boolean, reducedMotion: boolean): void {
    this.enabled = rainEnabled;
    this.reducedMotion = reducedMotion;
    this.draw();
  }

  start(): void {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const rawDt = (ts - this.lastTs) / 1000;
      this.lastTs = ts;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.frameAccum += dt;

      // Run at ~20 FPS for ambient rain, or full rate while celebratory burst particles animate
      const targetStep = this.activeParticles > 0 ? 0.016 : 0.05;
      if (this.frameAccum >= targetStep) {
        const stepDt = Math.min(this.frameAccum, 0.08);
        this.frameAccum = 0;
        if (!this.reducedMotion && (this.enabled || this.activeParticles > 0)) {
          this.update(stepDt);
          this.draw();
        }
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy(): void {
    this.stop();
    this.resizeObserver?.disconnect();
  }

  burst(xNorm = 0.5, yNorm = 0.42, color = '#00FF9C', count = 20): void {
    if (this.reducedMotion) return;
    const cx = this.width * xNorm;
    const cy = this.height * yNorm;
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      if (!p.active) this.activeParticles++;
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 70 + Math.random() * 190;
      p.active = true;
      p.x = cx;
      p.y = cy;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 20;
      p.life = 0;
      p.maxLife = 0.5 + Math.random() * 0.4;
      p.size = 2.5 + Math.random() * 2;
      p.color = i % 3 === 0 ? '#00D4FF' : color;
    }
  }

  private buildStaticBgCache(): void {
    const off = document.createElement('canvas');
    off.width = Math.max(1, this.width);
    off.height = Math.max(1, this.height);
    const octx = off.getContext('2d');
    if (!octx) return;

    octx.fillStyle = '#070B14';
    octx.fillRect(0, 0, this.width, this.height);
    const grad = octx.createRadialGradient(
      this.width * 0.72,
      this.height * 0.25,
      24,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72,
    );
    grad.addColorStop(0, 'rgba(37, 99, 235, 0.14)');
    grad.addColorStop(0.45, 'rgba(0, 212, 255, 0.04)');
    grad.addColorStop(1, 'rgba(7, 11, 20, 0)');
    octx.fillStyle = grad;
    octx.fillRect(0, 0, this.width, this.height);
    this.bgCache = off;
  }

  private handleResize(): void {
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(320, window.innerHeight);
    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.buildStaticBgCache();

    const colSpacing = w < 640 ? 58 : 74;
    const colCount = Math.min(24, Math.floor(w / colSpacing));
    this.columns = [];
    for (let i = 0; i < colCount; i++) {
      let g = '';
      const len = 6 + (i % 4);
      for (let j = 0; j < len; j++) {
        g += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      this.columns.push({
        x: i * colSpacing + 22,
        y: Math.random() * h - h * 0.5,
        speed: 36 + Math.random() * 44,
        len,
        glyphs: g,
      });
    }

    const nodeCount = w < 640 ? 8 : 14;
    this.nodes = [];
    for (let i = 0; i < nodeCount; i++) {
      this.nodes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 0.5) * 16,
        r: 1.6,
      });
    }
    this.draw();
  }

  private update(dt: number): void {
    if (!this.reducedMotion && this.enabled) {
      for (let i = 0; i < this.columns.length; i++) {
        const col = this.columns[i];
        col.y += col.speed * dt;
        if (col.y - col.len * 22 > this.height + 24) {
          col.y = -col.len * 22 - Math.random() * 140;
          col.speed = 36 + Math.random() * 44;
        }
      }
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        if (n.x < 0 || n.x > this.width) n.vx *= -1;
        if (n.y < 0 || n.y > this.height) n.vy *= -1;
      }
    }

    if (this.activeParticles > 0) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          this.activeParticles = Math.max(0, this.activeParticles - 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy = p.vy * 0.96 + 90 * dt;
      }
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    if (this.bgCache) {
      ctx.drawImage(this.bgCache, 0, 0);
    } else {
      ctx.fillStyle = '#070B14';
      ctx.fillRect(0, 0, this.width, this.height);
    }

    if (this.enabled && !this.reducedMotion) {
      // Single batched path for subtle node links
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < this.nodes.length; i++) {
        const a = this.nodes[i];
        for (let j = i + 1; j < this.nodes.length; j++) {
          const b = this.nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (dx * dx + dy * dy < 32000) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
        }
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(0, 212, 255, 0.2)';
      for (let i = 0; i < this.nodes.length; i++) {
        const n = this.nodes[i];
        ctx.fillRect(n.x - 1.5, n.y - 1.5, 3, 3);
      }

      // Batched digital rain (only 2 fillStyle switches per frame)
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(0, 212, 255, 0.08)';
      for (let i = 0; i < this.columns.length; i++) {
        const col = this.columns[i];
        for (let j = 1; j < col.len; j++) {
          const py = col.y - j * 22;
          if (py > -18 && py < this.height + 18) {
            ctx.fillText(col.glyphs[j], col.x, py);
          }
        }
      }
      ctx.fillStyle = 'rgba(0, 255, 156, 0.24)';
      for (let i = 0; i < this.columns.length; i++) {
        const col = this.columns[i];
        if (col.y > -18 && col.y < this.height + 18) {
          ctx.fillText(col.glyphs[0], col.x, col.y);
        }
      }
    }

    if (this.activeParticles > 0) {
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (!p.active) continue;
        ctx.globalAlpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    }
  }
}
