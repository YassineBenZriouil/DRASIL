// Shapes that tell file categories and folder states apart without colour. The canvas (view.ts)
// and the DOM (legend, filters, list view, inspector) draw from the same geometry, so a shape
// learned on the tree means the same thing everywhere.
//
// Folders are always circles. Files are never circles, so a leaf can't be mistaken for a folder.
import type { NodeState } from '../shared/fs-types';
import type { FileCategory } from './filetypes';

export type LeafShape = 'square' | 'diamond' | 'triangle' | 'plus' | 'leaf';

export interface CategoryGlyph {
    shape: LeafShape;
    filled: boolean;
    // The --drasil-cat-* token that holds its ink.
    token: string;
}

export const CATEGORY_GLYPH: Record<FileCategory, CategoryGlyph> = {
    document: { shape: 'square', filled: true, token: '--drasil-cat-document' },
    image: { shape: 'diamond', filled: true, token: '--drasil-cat-image' },
    video: { shape: 'triangle', filled: true, token: '--drasil-cat-video' },
    audio: { shape: 'triangle', filled: false, token: '--drasil-cat-audio' },
    archive: { shape: 'square', filled: false, token: '--drasil-cat-archive' },
    code: { shape: 'diamond', filled: false, token: '--drasil-cat-code' },
    app: { shape: 'plus', filled: true, token: '--drasil-cat-app' },
    other: { shape: 'leaf', filled: true, token: '--drasil-cat-other' },
};

// Unit polygons (radius about 1), roughly equal in visual weight.
const A = 0.34; // half the width of a plus arm
const POLY: Record<Exclude<LeafShape, 'leaf'>, [number, number][]> = {
    square: [
        [-0.82, -0.82],
        [0.82, -0.82],
        [0.82, 0.82],
        [-0.82, 0.82],
    ],
    diamond: [
        [0, -1.12],
        [1.12, 0],
        [0, 1.12],
        [-1.12, 0],
    ],
    // Points along the branch (outward), like a play button.
    triangle: [
        [1.15, 0],
        [-0.8, -1],
        [-0.8, 1],
    ],
    plus: [
        [-A, -1],
        [A, -1],
        [A, -A],
        [1, -A],
        [1, A],
        [A, A],
        [A, 1],
        [-A, 1],
        [-A, A],
        [-1, A],
        [-1, -A],
        [-A, -A],
    ],
};

// Adds the shape to the current canvas path, centred on (x, y) with radius r. Only the triangle
// and the leaf turn with the branch; the others stay upright so they read the same everywhere.
export function traceLeaf(
    ctx: CanvasRenderingContext2D,
    shape: LeafShape,
    x: number,
    y: number,
    r: number,
    angle: number
): void {
    if (shape === 'leaf') {
        ctx.ellipse(x, y, r * 1.5, r * 0.75, angle, 0, Math.PI * 2);
        return;
    }
    const pts = POLY[shape];
    const turn = shape === 'triangle';
    const c = turn ? Math.cos(angle) : 1;
    const s = turn ? Math.sin(angle) : 0;
    pts.forEach(([px, py], i) => {
        const qx = x + (px * c - py * s) * r;
        const qy = y + (px * s + py * c) * r;
        if (i) ctx.lineTo(qx, qy);
        else ctx.moveTo(qx, qy);
    });
    ctx.closePath();
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgBase(size: number, className: string): SVGSVGElement {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '-1.6 -1.6 3.2 3.2');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', `glyph ${className}`);
    return svg;
}

function child(
    svg: SVGSVGElement,
    tag: string,
    attrs: Record<string, string | number>
): SVGElement {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    svg.append(el);
    return el;
}

export function categorySvg(cat: FileCategory, size = 12): SVGSVGElement {
    const g = CATEGORY_GLYPH[cat];
    const svg = svgBase(size, `glyph-cat cat-${cat}`);
    const paint: Record<string, string | number> = g.filled
        ? { fill: 'currentColor', stroke: 'none' }
        : {
              fill: 'none',
              stroke: 'currentColor',
              'stroke-width': 0.4,
              'stroke-linejoin': 'round',
          };
    if (g.shape === 'leaf')
        child(svg, 'ellipse', {
            cx: 0,
            cy: 0,
            rx: 1.45,
            ry: 0.72,
            transform: 'rotate(-35)',
            ...paint,
        });
    else
        child(svg, 'polygon', {
            points: POLY[g.shape].map((p) => p.join(',')).join(' '),
            ...paint,
        });
    return svg;
}

export type FolderGlyph = NodeState | 'closed';

// Folder glyphs mirror drawFolder() in view.ts. 'closed' is a scanned folder that isn't open.
export function folderSvg(state: FolderGlyph, size = 12): SVGSVGElement {
    const svg = svgBase(size, `glyph-folder folder-${state}`);
    const sw = 0.32;
    const ring = (extra: Record<string, string | number> = {}): void => {
        child(svg, 'circle', {
            cx: 0,
            cy: 0,
            r: 1,
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': sw,
            ...extra,
        });
    };
    const cross = (): void => {
        child(svg, 'path', {
            d: 'M-0.55,-0.55L0.55,0.55M0.55,-0.55L-0.55,0.55',
            stroke: 'currentColor',
            'stroke-width': sw,
            'stroke-linecap': 'round',
        });
    };
    switch (state) {
        case 'unscanned':
            ring({ 'stroke-dasharray': '0.5 0.45' });
            break;
        case 'loading':
            ring({ opacity: 0.45 });
            child(svg, 'path', {
                d: 'M0,-1A1,1 0 0 1 0.95,0.31',
                fill: 'none',
                stroke: 'currentColor',
                'stroke-width': sw * 1.5,
                'stroke-linecap': 'round',
            });
            break;
        case 'scanned':
            child(svg, 'circle', { cx: 0, cy: 0, r: 1, fill: 'currentColor' });
            break;
        case 'closed':
            child(svg, 'circle', {
                cx: 0,
                cy: 0,
                r: 0.85,
                fill: 'currentColor',
            });
            child(svg, 'circle', {
                cx: 0,
                cy: 0,
                r: 1.35,
                fill: 'none',
                stroke: 'currentColor',
                'stroke-width': 0.22,
            });
            break;
        case 'empty':
            ring();
            break;
        case 'partial':
            ring();
            child(svg, 'path', {
                d: 'M0,-1A1,1 0 0 0 0,1Z',
                fill: 'currentColor',
            });
            break;
        case 'inaccessible':
            ring();
            cross();
            break;
        case 'unavailable':
            ring({ 'stroke-dasharray': '0.5 0.45' });
            cross();
            break;
        case 'error':
            child(svg, 'path', {
                d: 'M0,-1.1L1.1,0.9L-1.1,0.9Z',
                fill: 'none',
                stroke: 'currentColor',
                'stroke-width': sw,
                'stroke-linejoin': 'round',
            });
            break;
    }
    return svg;
}
