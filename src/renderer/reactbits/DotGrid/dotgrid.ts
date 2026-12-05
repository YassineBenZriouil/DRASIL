/*
 * Dot Grid — ported from React Bits (https://reactbits.dev), MIT licence.
 * Original component: "DotGrid" (Backgrounds/DotGrid), a canvas grid of dots that light up near
 * the pointer, get pushed away by fast pointer movement (GSAP InertiaPlugin) and spring back,
 * with a shockwave on click.
 *
 * This port keeps the original's props and behaviour (dotSize, gap, proximity, speedTrigger,
 * shockRadius, shockStrength, maxSpeed, returnDuration, base -> active colour by proximity) in
 * plain TypeScript on a Canvas 2D context. GSAP is replaced by a small damped spring per dot.
 * In Drasil it fills the idle tree stage ("Choose a location to start exploring"): a quiet field
 * of seeds waiting for a tree.
 *
 * Drasil rules (documented motion exception, see CLAUDE.md / YBZ motion):
 * - Colours come from --drasil-effect-dot / --drasil-effect-dot-active (greys) and are re-read
 *   on theme change.
 * - Draws only when something changes: no loop while the pointer is still and every dot is at
 *   rest, so an idle stage costs no CPU.
 * - Static grid when motion is reduced (app setting or prefers-reduced-motion): no push, no
 *   shockwave, no animation.
 * - Stops completely while the tree is displayed (stop() from main.ts) and when the window or
 *   the canvas is hidden.
 */
import { onThemeChange, token } from '../../theme';

interface Dot {
    cx: number;
    cy: number;
    x: number; // offset from the rest position
    y: number;
    vx: number;
    vy: number;
}

export interface DotGridOptions {
    dotSize?: number;
    gap?: number;
    proximity?: number;
    speedTrigger?: number;
    shockRadius?: number;
    shockStrength?: number;
    maxSpeed?: number;
    returnDuration?: number; // seconds
    reducedMotion: () => boolean;
}

function parseColor(c: string): [number, number, number] {
    const m = c.match(/^#([0-9a-f]{6})$/i);
    if (m) {
        const n = parseInt(m[1]!, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const r = c.match(/\d+(\.\d+)?/g);
    return r ? [Number(r[0]), Number(r[1]), Number(r[2])] : [128, 128, 128];
}

export class DotGrid {
    private ctx: CanvasRenderingContext2D;
    private dots: Dot[] = [];
    private raf = 0;
    private running = false;
    private visible = true;
    private width = 0;
    private height = 0;
    private base: [number, number, number] = [42, 42, 42];
    private active: [number, number, number] = [255, 255, 255];
    private pointer = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0, inside: false };
    private lastFrame = 0;
    private o: Required<Omit<DotGridOptions, 'reducedMotion'>>;
    private observer: IntersectionObserver;
    private resizeObserver: ResizeObserver;
    private offTheme: () => void;

    constructor(
        private canvas: HTMLCanvasElement,
        // Pointer events are read here (the canvas itself may sit under other content).
        private surface: HTMLElement,
        private opts: DotGridOptions
    ) {
        this.ctx = canvas.getContext('2d')!;
        this.o = {
            dotSize: opts.dotSize ?? 4,
            gap: opts.gap ?? 28,
            proximity: opts.proximity ?? 140,
            speedTrigger: opts.speedTrigger ?? 100,
            shockRadius: opts.shockRadius ?? 220,
            shockStrength: opts.shockStrength ?? 4,
            maxSpeed: opts.maxSpeed ?? 5000,
            returnDuration: opts.returnDuration ?? 1.5,
        };
        this.readColors();
        this.offTheme = onThemeChange(() => {
            this.readColors();
            this.request();
        });
        this.observer = new IntersectionObserver((entries) => {
            this.visible = entries.some((e) => e.isIntersecting);
            this.request();
        });
        this.observer.observe(canvas);
        this.resizeObserver = new ResizeObserver(() => this.build());
        this.resizeObserver.observe(canvas);
        document.addEventListener('visibilitychange', this.onVisibility);
    }

    play(): void {
        if (this.running) return;
        this.running = true;
        this.surface.addEventListener('pointermove', this.onMove);
        this.surface.addEventListener('pointerleave', this.onLeave);
        this.surface.addEventListener('pointerdown', this.onClick);
        this.build();
    }

    // Stop listening and drawing (the tree is on screen now).
    stop(): void {
        this.running = false;
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        this.surface.removeEventListener('pointermove', this.onMove);
        this.surface.removeEventListener('pointerleave', this.onLeave);
        this.surface.removeEventListener('pointerdown', this.onClick);
    }

    destroy(): void {
        this.stop();
        this.observer.disconnect();
        this.resizeObserver.disconnect();
        this.offTheme();
        document.removeEventListener('visibilitychange', this.onVisibility);
    }

    // The motion setting may have changed: settle every dot and redraw.
    refresh(): void {
        if (this.opts.reducedMotion())
            for (const d of this.dots) d.x = d.y = d.vx = d.vy = 0;
        this.request();
    }

    private onVisibility = (): void => this.request();

    private readColors(): void {
        this.base = parseColor(token('--drasil-effect-dot') || '#2a2a2a');
        this.active = parseColor(
            token('--drasil-effect-dot-active') || '#ffffff'
        );
    }

    private build(): void {
        const dpr = devicePixelRatio;
        this.width = this.canvas.clientWidth;
        this.height = this.canvas.clientHeight;
        this.canvas.width = Math.max(1, Math.round(this.width * dpr));
        this.canvas.height = Math.max(1, Math.round(this.height * dpr));
        const { dotSize, gap } = this.o;
        const cell = dotSize + gap;
        const cols = Math.floor((this.width + gap) / cell);
        const rows = Math.floor((this.height + gap) / cell);
        const startX = (this.width - (cell * cols - gap)) / 2 + dotSize / 2;
        const startY = (this.height - (cell * rows - gap)) / 2 + dotSize / 2;
        this.dots = [];
        for (let r = 0; r < rows; r++)
            for (let c = 0; c < cols; c++)
                this.dots.push({
                    cx: startX + c * cell,
                    cy: startY + r * cell,
                    x: 0,
                    y: 0,
                    vx: 0,
                    vy: 0,
                });
        this.request();
    }

    private local(e: PointerEvent): [number, number] {
        const rect = this.canvas.getBoundingClientRect();
        return [e.clientX - rect.left, e.clientY - rect.top];
    }

    private onMove = (e: PointerEvent): void => {
        const now = performance.now();
        const [x, y] = this.local(e);
        const p = this.pointer;
        const dt = p.t ? Math.max(now - p.t, 1) : 16;
        let vx = ((x - p.x) / dt) * 1000;
        let vy = ((y - p.y) / dt) * 1000;
        let speed = Math.hypot(vx, vy);
        if (!p.inside) speed = vx = vy = 0;
        if (speed > this.o.maxSpeed) {
            const k = this.o.maxSpeed / speed;
            vx *= k;
            vy *= k;
            speed = this.o.maxSpeed;
        }
        Object.assign(p, { x, y, vx, vy, t: now, inside: true });
        if (!this.opts.reducedMotion() && speed > this.o.speedTrigger)
            for (const d of this.dots) {
                const dist = Math.hypot(d.cx - x, d.cy - y);
                if (dist < this.o.proximity) {
                    // Like the original's inertia push: away along the pointer's velocity.
                    d.vx += vx * 0.012 * (1 - dist / this.o.proximity) * 6;
                    d.vy += vy * 0.012 * (1 - dist / this.o.proximity) * 6;
                }
            }
        this.request();
    };

    private onLeave = (): void => {
        Object.assign(this.pointer, { x: -1e4, y: -1e4, inside: false, t: 0 });
        this.request();
    };

    private onClick = (e: PointerEvent): void => {
        if (this.opts.reducedMotion()) return;
        const [x, y] = this.local(e);
        const { shockRadius, shockStrength } = this.o;
        for (const d of this.dots) {
            const dist = Math.hypot(d.cx - x, d.cy - y);
            if (dist < shockRadius && dist > 0) {
                const falloff = Math.max(0, 1 - dist / shockRadius);
                d.vx += ((d.cx - x) / dist) * shockStrength * falloff * 120;
                d.vy += ((d.cy - y) / dist) * shockStrength * falloff * 120;
            }
        }
        this.request();
    };

    private request(): void {
        if (!this.running || this.raf || document.hidden || !this.visible)
            return;
        this.raf = requestAnimationFrame(this.frame);
    }

    private frame = (now: number): void => {
        this.raf = 0;
        const dt = Math.min((now - (this.lastFrame || now)) / 1000, 0.05);
        this.lastFrame = now;
        let moving = false;
        if (!this.opts.reducedMotion()) {
            // Critically damped-ish spring that settles in about returnDuration seconds.
            const w = 6 / this.o.returnDuration;
            const k = w * w;
            const c = 1.4 * w;
            for (const d of this.dots) {
                if (!d.vx && !d.vy && !d.x && !d.y) continue;
                d.vx += (-k * d.x - c * d.vx) * dt;
                d.vy += (-k * d.y - c * d.vy) * dt;
                d.x += d.vx * dt;
                d.y += d.vy * dt;
                if (
                    Math.abs(d.x) + Math.abs(d.y) < 0.05 &&
                    Math.abs(d.vx) + Math.abs(d.vy) < 0.5
                )
                    d.x = d.y = d.vx = d.vy = 0;
                else moving = true;
            }
        }
        this.draw();
        if (moving) this.request();
        else this.lastFrame = 0;
    };

    private draw(): void {
        const { ctx } = this;
        const dpr = devicePixelRatio;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, this.width, this.height);
        const { proximity, dotSize } = this.o;
        const [br, bg, bb] = this.base;
        const [ar, ag, ab] = this.active;
        const p = this.pointer;
        const proxSq = proximity * proximity;
        const r = dotSize / 2;
        // Resting dots in one batched path; dots near the pointer get their own blended grey.
        ctx.fillStyle = `rgb(${br},${bg},${bb})`;
        ctx.beginPath();
        const near: [Dot, number][] = [];
        // Reduced motion: a plain static grid, the pointer changes nothing.
        const lit = p.inside && !this.opts.reducedMotion();
        for (const d of this.dots) {
            const dx = d.cx - p.x;
            const dy = d.cy - p.y;
            const dsq = dx * dx + dy * dy;
            if (lit && dsq <= proxSq) {
                near.push([d, 1 - Math.sqrt(dsq) / proximity]);
                continue;
            }
            ctx.moveTo(d.cx + d.x + r, d.cy + d.y);
            ctx.arc(d.cx + d.x, d.cy + d.y, r, 0, Math.PI * 2);
        }
        ctx.fill();
        for (const [d, t] of near) {
            const mix = (a: number, b: number): number =>
                Math.round(a + (b - a) * t);
            ctx.fillStyle = `rgb(${mix(br, ar)},${mix(bg, ag)},${mix(bb, ab)})`;
            ctx.beginPath();
            ctx.arc(d.cx + d.x, d.cy + d.y, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
