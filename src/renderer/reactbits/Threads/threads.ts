/*
 * Threads — ported from React Bits (https://reactbits.dev), MIT licence.
 * Original component: "Threads" (Backgrounds/Threads), a WebGL (OGL) fragment shader that draws
 * a bundle of lines which start together on the left and fan out to the right, each displaced by
 * Perlin noise over time.
 *
 * This port draws the same lines on a Canvas 2D context with plain TypeScript (no React, no OGL,
 * no WebGL): same line count, the same split point / amplitude envelope, the same two-octave noise
 * mix and the same per-line fade, so it reads as the original. In Drasil it is the hero of the
 * first-launch welcome dialog: roots spreading out from one point.
 *
 * Drasil rules (documented motion exception, see CLAUDE.md / YBZ motion):
 * - Colour comes from the --drasil-effect-line token and is re-read on theme change.
 * - Static single frame when motion is reduced (app setting or prefers-reduced-motion).
 * - Runs only while started and visible; pauses when the window is hidden or the canvas is
 *   off screen, and stops completely when the welcome dialog closes.
 */
import { onThemeChange, token } from '../../theme';

const LINE_COUNT = 40;
const LINE_WIDTH = 7; // px at the start of the first line, thinning towards the last
const STEP_PX = 6; // horizontal sampling step

// Classic 2D Perlin noise, as used by the original shader (Perlin2D).
const PERM = (() => {
    const p = Array.from({ length: 256 }, (_, i) => i);
    // Fixed seed, so the static frame is always the same picture.
    let seed = 1337;
    for (let i = 255; i > 0; i--) {
        seed = (seed * 16807) % 2147483647;
        const j = seed % (i + 1);
        [p[i], p[j]] = [p[j]!, p[i]!];
    }
    return Uint8Array.from([...p, ...p]);
})();

function fade(t: number): number {
    return t * t * t * (t * (t * 6 - 15) + 10);
}

function grad(hash: number, x: number, y: number): number {
    switch (hash & 3) {
        case 0:
            return x + y;
        case 1:
            return -x + y;
        case 2:
            return x - y;
        default:
            return -x - y;
    }
}

function perlin2(x: number, y: number): number {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = PERM[PERM[xi]! + yi]!;
    const ab = PERM[PERM[xi]! + yi + 1]!;
    const ba = PERM[PERM[xi + 1]! + yi]!;
    const bb = PERM[PERM[xi + 1]! + yi + 1]!;
    const x1 = grad(aa, xf, yf) + u * (grad(ba, xf - 1, yf) - grad(aa, xf, yf));
    const x2 =
        grad(ab, xf, yf - 1) +
        u * (grad(bb, xf - 1, yf - 1) - grad(ab, xf, yf - 1));
    return (x1 + v * (x2 - x1)) * 0.7;
}

function smoothstep(e0: number, e1: number, x: number): number {
    const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1);
    return t * t * (3 - 2 * t);
}

export interface ThreadsOptions {
    amplitude?: number;
    distance?: number;
    enableMouseInteraction?: boolean;
    // Returns true when motion should be reduced (app setting or OS).
    reducedMotion: () => boolean;
}

export class Threads {
    private ctx: CanvasRenderingContext2D;
    private raf = 0;
    private running = false;
    private visible = true;
    private color = '#ffffff';
    private mouse = { x: 0.5, y: 0.5 };
    private target = { x: 0.5, y: 0.5 };
    private start = performance.now();
    private observer: IntersectionObserver;
    private resizeObserver: ResizeObserver;
    private offTheme: () => void;
    private width = 0;
    private height = 0;

    constructor(
        private canvas: HTMLCanvasElement,
        private opts: ThreadsOptions
    ) {
        this.ctx = canvas.getContext('2d')!;
        this.readColor();
        this.offTheme = onThemeChange(() => {
            this.readColor();
            this.redraw();
        });
        this.observer = new IntersectionObserver((entries) => {
            this.visible = entries.some((e) => e.isIntersecting);
            this.schedule();
        });
        this.observer.observe(canvas);
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(canvas);
        document.addEventListener('visibilitychange', this.onVisibility);
        if (opts.enableMouseInteraction !== false)
            canvas.addEventListener('pointermove', this.onPointer);
        canvas.addEventListener('pointerleave', this.onLeave);
    }

    // Start animating (or draw the static frame when motion is reduced).
    play(): void {
        this.running = true;
        this.resize();
        this.schedule();
    }

    stop(): void {
        this.running = false;
        cancelAnimationFrame(this.raf);
        this.raf = 0;
    }

    destroy(): void {
        this.stop();
        this.observer.disconnect();
        this.resizeObserver.disconnect();
        this.offTheme();
        document.removeEventListener('visibilitychange', this.onVisibility);
        this.canvas.removeEventListener('pointermove', this.onPointer);
        this.canvas.removeEventListener('pointerleave', this.onLeave);
    }

    // Re-check the motion setting (e.g. after Settings changed) and redraw accordingly.
    redraw(): void {
        cancelAnimationFrame(this.raf);
        this.raf = 0;
        this.schedule();
    }

    private onVisibility = (): void => this.schedule();

    private onPointer = (e: PointerEvent): void => {
        const rect = this.canvas.getBoundingClientRect();
        this.target = {
            x: (e.clientX - rect.left) / rect.width,
            y: 1 - (e.clientY - rect.top) / rect.height,
        };
    };

    private onLeave = (): void => {
        this.target = { x: 0.5, y: 0.5 };
    };

    private readColor(): void {
        this.color = token('--drasil-effect-line') || this.color;
    }

    private resize(): void {
        const dpr = devicePixelRatio;
        this.width = this.canvas.clientWidth;
        this.height = this.canvas.clientHeight;
        this.canvas.width = Math.max(1, Math.round(this.width * dpr));
        this.canvas.height = Math.max(1, Math.round(this.height * dpr));
        this.redraw();
    }

    private schedule(): void {
        if (!this.running || this.raf) return;
        if (this.opts.reducedMotion()) {
            // Static fallback: one still frame, no loop.
            this.draw(4.2, { x: 0.5, y: 0.5 });
            return;
        }
        if (document.hidden || !this.visible) return;
        this.raf = requestAnimationFrame(this.frame);
    }

    private frame = (now: number): void => {
        this.raf = 0;
        if (!this.running) return;
        // Ease the pointer like the original's smoothed uMouse.
        this.mouse.x += (this.target.x - this.mouse.x) * 0.05;
        this.mouse.y += (this.target.y - this.mouse.y) * 0.05;
        this.draw((now - this.start) / 1000, this.mouse);
        this.schedule();
    };

    // One frame of the original shader's lineFn for every line, drawn as polylines.
    private draw(time: number, mouse: { x: number; y: number }): void {
        const { ctx, width: w, height: h } = this;
        if (!w || !h) return;
        const dpr = devicePixelRatio;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = this.color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const amplitude = this.opts.amplitude ?? 1;
        const distance = this.opts.distance ?? 0;
        const scaledTime = time / 10 + (mouse.x - 0.5);
        for (let i = 0; i < LINE_COUNT; i++) {
            const perc = i / LINE_COUNT;
            const alpha = 1 - smoothstep(0, 1, Math.pow(perc, 0.3));
            if (alpha < 0.01) continue;
            const splitPoint = 0.1 + perc * 0.4;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = Math.max(0.6, (LINE_WIDTH * (1 - perc)) / 4);
            ctx.beginPath();
            for (let px = 0; px <= w + STEP_PX; px += STEP_PX) {
                const x = px / w;
                const envelope = smoothstep(splitPoint, 0.7, x);
                const amp =
                    envelope * 0.5 * amplitude * (1 + (mouse.y - 0.5) * 0.2);
                const n1 = perlin2(scaledTime * 2.5, (x + perc) * 2.5);
                const n2 =
                    perlin2(scaledTime * 3.5, (x + scaledTime) * 3.5) / 1.5;
                const noise = n1 + (n2 - n1) * x * 0.3;
                const y = 0.5 + (perc - 0.5) * distance + (noise / 2) * amp;
                const sy = (1 - y) * h;
                if (px === 0) ctx.moveTo(px, sy);
                else ctx.lineTo(px, sy);
            }
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }
}
