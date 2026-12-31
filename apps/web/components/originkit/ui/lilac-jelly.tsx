/* eslint-disable */
// @ts-nocheck
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client"

import * as React from "react"
import { useEffect, useRef, useState } from "react"
// ── moved controls (builder) ──
/**
 * Controls moved in the builder: into Advanced, out of it, or into groups of
 * their own. The code reads each one where it was first written, so the props
 * are put back in that shape before anything reads them.
 */
const MOVED_CONTROLS: { into: Record<string, string>; out: Record<string, string> } = {"into":{},"out":{"hover":"advanced"}}
const GROUP_FALLBACKS: Record<string, any> = {  }
function withMovedControls(props: any): any {
    const out = { ...props }
    for (const [k, g] of Object.entries(MOVED_CONTROLS.into)) out[k] = props?.[g]?.[k] ?? GROUP_FALLBACKS[g]?.[k]
    for (const [k, g] of Object.entries(MOVED_CONTROLS.out)) {
        if (out[k] !== undefined) out[g] = { ...(out[g] ?? {}), [k]: out[k] }
    }
    return out
}
// ── /moved controls ──

/**
 * LilacJelly — a word of separately posed, extruded 3D letters on a lilac
 * ground. At rest each letter is satin periwinkle with crisp bevels and deep
 * violet sides; hovered, it swells, turns to the front and becomes glossy pink
 * jelly with a pillowy bevel, light pooling where it is thin and a pink glow
 * pooling underneath. With no pointer, a virtual pointer sweeps the letters in
 * an 8 s loop. Raymarched SDF extrusion in a WebGL2 fragment shader.
 *
 * Refined from the user's WordLOOPSet and matched to their "LOOP" still (576 px
 * square, both O's hovered). Every control WordLOOPSet had is kept under the
 * same key, title, type, range and unit. Defaults that moved to match the still:
 * text, background, font (Anton — the still's condensed face, stadium
 * O's with slot counters), condense 100, hover bevel 6, glow opacity 60.
 *
 * What the still shows, and where it lives here:
 *  - Ground #EBE5FB, flat. CSS on the root; the canvas is transparent, so only
 *    the box round the word is ever drawn (scissor).
 *  - Satin letters: fronts ≈ #A39BF5 lightening toward the top; sides and foot
 *    ≈ #7B64E3. Shadowed faces deepen toward the floor's violet rather than
 *    toward grey; a thin bright line runs along every bevel (Edge Light). The
 *    key sits upper right: left-facing sides are the dark ones, and the jelly's
 *    glints land on the counters' right-facing walls.
 *  - Jelly letters: magenta where thick (≈ #E252E0), pale pink where the light
 *    path is short and on the side turned from the key (≈ #F5B6F8), white
 *    softbox glints. Thickness is marched through the letter along the
 *    refracted ray.
 *  - Glow: each letter's outline, blurred and dropped onto its own plane —
 *    violet under satin letters, pink under jelly ones.
 *
 * Where it departs from WordLOOPSet, and why:
 *  - Framed on the 1200×800 composition (contained, like object-fit) instead of
 *    a minWidth/minHeight: Size and the glow's px are measured in an 800 px tall
 *    frame and scale with it.
 *  - The caption is gone (the user asked for the word alone); a Framer text
 *    layer under the component does that job.
 *  - Edges are supersampled: where neighbouring pixels disagree (a silhouette,
 *    one letter over another, a glint) five rays on a rotated grid are averaged.
 *  - Draws only while something moves (60 fps under springs or the pointer,
 *    30 for the idle sway, none once settled or off screen); WordLOOPSet drew
 *    every display tick with preserveDrawingBuffer on.
 *  - The pointer is picked by marching the same letter SDF on the CPU, against
 *    the box as displayed, instead of offsetX against projected rectangles —
 *    it lands on the letter under the cursor at any zoom, Angle or Tilt.
 *  - Grain and vignette are CSS layers over the canvas, so a still frame stays
 *    still; the grain no longer crawls.
 *  - Resolution never drops the buffer below the frame's own pixels (it was
 *    0.75× on 1× screens); only the automatic step does, on a slow device.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */

// ─── Defaults ──────────────────────────────────────────────────────────────

/** Tuning values. Defaults are the reference look; Advanced changes nothing until touched. */
const DEFAULT_ADVANCED = {
    condense: 100,
    tracking: 4,
    bevel: 3,
    hoverBevel: 6,
    wordY: 47,
    perspective: 75,
    outerTurn: 28,
    lean: 6,
    pitch: 8,
    keyLight: 65,
    keyAngle: 60,
    keyOffAxis: 35,
    fillLight: 30,
    ambient: 50,
    shade: 65,
    faceGradient: 30,
    satinGloss: 25,
    sheen: 35,
    edgeLight: 55,
    occlusion: 45,
    gloss: 80,
    reflection: 55,
    refraction: 45,
    absorption: 55,
    sss: 50,
    rimColor: "#F2B8F6",
    studioTop: "#FFF4FF",
    studioFloor: "#B98BEA",
    glowRest: "#7B6FF0",
    glowRestOpacity: 60,
    glowHover: "#F07BEA",
    glowHoverOpacity: 40,
    glowBlur: 45,
    glowSpread: 0,
    glowOffset: 25,
    grain: 0,
    vignette: 0,
    swayAngle: 4,
    swayRoll: 2,
    swayLift: 1,
    swayMs: 4000,
    phaseMs: 900,
    cycleMs: 8000,
    sweepStartMs: 1000,
    dwellMs: 1600,
    staggerMs: 800,
    enterMs: 350,
    leaveMs: 600,
    bounce: 45,
    swell: 8,
    press: 4,
    faceFront: 60,
    maxTilt: 10,
    hover: 50,
    resolution: 100,
}
type LilacJellyAdvanced = typeof DEFAULT_ADVANCED

const DEFAULT_PLACEMENT = { x: 0, y: 0, angle: 0, tilt: 0 }
type LilacJellyPlacement = typeof DEFAULT_PLACEMENT

interface FontValue {
    fontFamily?: string
    fontWeight?: number | string
    fontStyle?: string
    fontSize?: number | string
    letterSpacing?: number | string
    lineHeight?: number | string
    variant?: string
    textAlign?: string
}

const DEFAULT_FONT: FontValue = {
    fontFamily: "Anton",
    variant: "Regular",
    fontWeight: 400,
    fontSize: 24,
    lineHeight: "1.5em",
    letterSpacing: "0em",
    textAlign: "left",
}
const DEFAULTS = {
    text: "HOVER",
    size: 201,
    restColor: "#7CAFFF",
    hoverColor: "#E600FF",
    depth: 24,
    speed: 50,
    background: "#000000",
    autoSweep: true,
}

export interface LilacJellyProps {
    /** The word. Up to 8 letters, each posed and lit on its own. */
    text?: string
    /** Stage colour behind the letters. */
    background?: string
    /** Family and weight of the 3D letters. */
    font?: FontValue
    /** Cap height of the letters in an 800 px tall frame; scales with the frame. */
    size?: number
    /** Extrusion depth, % of letter height. */
    depth?: number
    /** Satin colour of letters at rest. */
    restColor?: string
    /** Jelly colour a letter turns when hovered. */
    hoverColor?: string
    placement?: Partial<LilacJellyPlacement>
    /** Sway and sweep tempo. 50 is the designed rate, 0 stops it. */
    speed?: number
    /** With no pointer, light the letters one after another on the Cycle. */
    autoSweep?: boolean
    advanced?: Partial<LilacJellyAdvanced>
    style?: React.CSSProperties
}

// ─── Constants ─────────────────────────────────────────────────────────────

const REF_W = 1200
const REF_H = 800
const REF_ASPECT = REF_W / REF_H
/** `size` and the glow's px are measured in a frame this tall. */
const REF_PX = 800
/** The word may span this much of the reference frame's width before it is shrunk to fit. */
const FIT_SHARE = 0.94
const MAX_LETTERS = 8
const CELL = 256
const CAP_FRAC = 0.56
const INF = 1e20
const PIXEL_BUDGET = 4.2e6
// Per-letter pose pattern (repeats every 4 letters), read from the reference.
const LEAN = [1, -0.8, -1.4, -0.4]
const PITCH = [-0.8, 0.2, 0.3, -1.0]
const LIFT = [-0.04, -0.03, 0.02, 0.05]
const DEPTHZ = [0, 0.08, 0.14, 0.02]
const DEG = Math.PI / 180

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const num = (v: unknown, fb: number) => (typeof v === "number" && isFinite(v) ? v : fb)

type RGB = [number, number, number]
const colorCache = new Map<string, RGB>()
let colorCtx: CanvasRenderingContext2D | null = null
/** Any CSS colour (Framer tokens included) → linear-free 0–1 RGB, cached per string. */
function parseColor(input: unknown, fallback: string): RGB {
    let s = typeof input === "string" && input ? input : fallback
    const m = /var\(\s*--[^,]+,\s*(.+)\)\s*$/.exec(s)
    if (m) s = m[1].trim()
    const hit = colorCache.get(s)
    if (hit) return hit
    if (!colorCtx && typeof document !== "undefined") colorCtx = document.createElement("canvas").getContext("2d")
    let out: RGB = [0, 0, 0]
    if (colorCtx) {
        colorCtx.fillStyle = "#000000"
        colorCtx.fillStyle = s
        const v = String(colorCtx.fillStyle)
        if (v[0] === "#") {
            out = [parseInt(v.slice(1, 3), 16) / 255, parseInt(v.slice(3, 5), 16) / 255, parseInt(v.slice(5, 7), 16) / 255]
        } else {
            const n = v.match(/[\d.]+/g) || ["0", "0", "0"]
            out = [Number(n[0]) / 255, Number(n[1]) / 255, Number(n[2]) / 255]
        }
    }
    colorCache.set(s, out)
    return out
}

const VARIANT_WEIGHT: Record<string, number> = {
    thin: 100,
    hairline: 100,
    extralight: 200,
    ultralight: 200,
    light: 300,
    regular: 400,
    normal: 400,
    book: 400,
    medium: 500,
    semibold: 600,
    demibold: 600,
    bold: 700,
    extrabold: 800,
    ultrabold: 800,
    black: 900,
    heavy: 900,
}
/** Framer's font value names its weight in `variant` too; trust that over a stale `fontWeight`. */
function weightOf(f: FontValue, fb: number) {
    const v = typeof f.variant === "string" ? f.variant.toLowerCase().replace(/italic|oblique|[\s_-]/g, "") : ""
    if (v && VARIANT_WEIGHT[v]) return VARIANT_WEIGHT[v]
    const w = typeof f.fontWeight === "number" ? f.fontWeight : parseInt(String(f.fontWeight ?? ""), 10)
    return isFinite(w) && w > 0 ? w : fb
}
function familyOf(f: FontValue, fallbacks: string) {
    const fam = (f.fontFamily || "Inter").trim()
    const head = /[,"']/.test(fam) ? fam : `"${fam}"`
    return `${head}, ${fallbacks}`
}
interface FontParts {
    family: string
    weight: number
    style: string
}
function fontParts(font: FontValue | undefined): FontParts {
    const f = { ...DEFAULT_FONT, ...font }
    return {
        family: familyOf(f, `"Anton", "Impact", "Arial Narrow", sans-serif`),
        weight: weightOf(f, 400),
        style: /italic/i.test(String(f.variant || "")) ? "italic" : f.fontStyle || "normal",
    }
}
/** The default face, fetched from Google Fonts when the page does not already have it. */
const DEFAULT_FACE = "Anton"
const faceKey = (f: FontValue | undefined) =>
    ((f && f.fontFamily) || DEFAULT_FACE).replace(/["']/g, "").split(",")[0].trim().toLowerCase()

// ─── Distance field atlas ──────────────────────────────────────────────────

function edt1d(f: Float64Array, d: Float64Array, v: Int32Array, z: Float64Array, n: number) {
    v[0] = 0
    z[0] = -INF
    z[1] = INF
    let k = 0
    for (let q = 1; q < n; q++) {
        let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
        while (s <= z[k]) {
            k--
            s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
        }
        k++
        v[k] = q
        z[k] = s
        z[k + 1] = INF
    }
    k = 0
    for (let q = 0; q < n; q++) {
        while (z[k + 1] < q) k++
        const r = q - v[k]
        d[q] = r * r + f[v[k]]
    }
}

function edt2d(grid: Float64Array, w: number, h: number, f: Float64Array, d: Float64Array, v: Int32Array, z: Float64Array) {
    for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) f[y] = grid[y * w + x]
        edt1d(f, d, v, z, h)
        for (let y = 0; y < h; y++) grid[y * w + x] = d[y]
    }
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) f[x] = grid[y * w + x]
        edt1d(f, d, v, z, w)
        for (let x = 0; x < w; x++) grid[y * w + x] = d[x]
    }
}

interface Atlas {
    n: number
    spaceBefore: number[]
    /** per letter: x0, y0, x1, y1 in cell units about the cell centre (y up) */
    bounds: Float32Array
    /** signed distance, cell units, + outside; one CELL² cell per letter, side by side */
    data: Float32Array
    /** the upload: distance, outline normal x, y (y up), 0 */
    rgba: Float32Array
    width: number
}

/**
 * Rasterises each letter into its own cell and turns it into a signed distance field.
 * `ss` draws the glyph that many times finer and averages the field back down: the
 * transform measures to edge-pixel centres, so a curved outline carries a ripple of a
 * fraction of a pixel, which shows as a wobbling bevel highlight. At 2× it halves.
 */
function buildAtlas(text: string, fp: FontParts, condense: number, ss: number): Atlas {
    const chars: string[] = []
    const spaceBefore: number[] = []
    let sp = 0
    for (const ch of Array.from(String(text ?? ""))) {
        if (/\s/.test(ch)) {
            sp++
            continue
        }
        if (chars.length >= MAX_LETTERS) break
        chars.push(ch)
        spaceBefore.push(sp)
        sp = 0
    }
    const n = chars.length
    const R = CELL
    const width = Math.max(1, n) * R
    const data = new Float32Array(width * R).fill(0.5)
    const bounds = new Float32Array(Math.max(1, n) * 4)
    const Q = R * ss
    const cv = document.createElement("canvas")
    cv.width = Q
    cv.height = Q
    const ctx = cv.getContext("2d", { willReadFrequently: true })
    if (!n || !ctx) return { n: 0, spaceBefore: [], bounds, data, rgba: new Float32Array(width * R * 4), width }
    const fontAt = (px: number) => `${fp.style} ${fp.weight} ${px}px ${fp.family}`
    ctx.font = fontAt(100)
    const capRatio = (ctx.measureText("H").actualBoundingBoxAscent || 72) / 100
    const px = (CAP_FRAC * R) / capRatio
    const capH = px * capRatio
    ctx.font = fontAt(px)
    const N = Q * Q
    const outer = new Float64Array(N)
    const inner = new Float64Array(N)
    const f = new Float64Array(Q)
    const d = new Float64Array(Q)
    const v = new Int32Array(Q)
    const z = new Float64Array(Q + 1)
    const inv = 1 / (Q * ss * ss)
    for (let i = 0; i < n; i++) {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.clearRect(0, 0, Q, Q)
        const m = ctx.measureText(chars[i])
        const l = m.actualBoundingBoxLeft || 0
        const r = m.actualBoundingBoxRight || m.width
        ctx.setTransform(condense * ss, 0, 0, ss, Q / 2, 0)
        ctx.fillStyle = "#ffffff"
        ctx.textBaseline = "alphabetic"
        ctx.textAlign = "left"
        ctx.fillText(chars[i], -(r - l) / 2, R / 2 + capH / 2)
        const img = ctx.getImageData(0, 0, Q, Q).data
        let x0 = Q,
            y0 = Q,
            x1 = -1,
            y1 = -1
        for (let j = 0; j < N; j++) {
            const a = img[j * 4 + 3] / 255
            if (a >= 1) {
                outer[j] = 0
                inner[j] = INF
            } else if (a <= 0) {
                outer[j] = INF
                inner[j] = 0
            } else {
                const dd = 0.5 - a
                outer[j] = dd > 0 ? dd * dd : 0
                inner[j] = dd < 0 ? dd * dd : 0
            }
            if (a > 0.5) {
                const x = j % Q
                const y = (j / Q) | 0
                if (x < x0) x0 = x
                if (x > x1) x1 = x
                if (y < y0) y0 = y
                if (y > y1) y1 = y
            }
        }
        edt2d(outer, Q, Q, f, d, v, z)
        edt2d(inner, Q, Q, f, d, v, z)
        // back down to one texel per cell pixel: the mean of each ss × ss block
        for (let y = 0; y < R; y++) {
            for (let x = 0; x < R; x++) {
                let sum = 0
                for (let sy = 0; sy < ss; sy++)
                    for (let sx = 0; sx < ss; sx++) {
                        const j = (y * ss + sy) * Q + x * ss + sx
                        sum += Math.sqrt(outer[j]) - Math.sqrt(inner[j])
                    }
                data[y * width + i * R + x] = sum * inv
            }
        }
        const b = i * 4
        if (x1 < 0) {
            bounds[b] = bounds[b + 1] = -0.01
            bounds[b + 2] = bounds[b + 3] = 0.01
        } else {
            bounds[b] = (x0 - Q / 2) / Q
            bounds[b + 1] = (Q / 2 - (y1 + 1)) / Q
            bounds[b + 2] = (x1 + 1 - Q / 2) / Q
            bounds[b + 3] = (Q / 2 - y0) / Q
        }
    }
    cv.width = cv.height = 1
    // Outline normals: the field's gradient (Sobel), box-blurred once to quiet the
    // transform's grid noise and normalised, kept beside the distance so a smooth
    // normal costs the shader one tap.
    const gx = new Float32Array(width * R)
    const gy = new Float32Array(width * R)
    for (let i = 0; i < n; i++) {
        const o = i * R
        for (let y = 0; y < R; y++) {
            const ym = Math.max(0, y - 1) * width,
                yc = y * width,
                yp = Math.min(R - 1, y + 1) * width
            for (let x = 0; x < R; x++) {
                const xm = o + Math.max(0, x - 1),
                    xc = o + x,
                    xp = o + Math.min(R - 1, x + 1)
                const a = data[ym + xm],
                    b = data[ym + xc],
                    c = data[ym + xp]
                const g = data[yp + xm],
                    h = data[yp + xc],
                    k = data[yp + xp]
                gx[yc + xc] = c + 2 * data[yc + xp] + k - (a + 2 * data[yc + xm] + g)
                // rows run down the cell; the normal's y runs up
                gy[yc + xc] = a + 2 * b + c - (g + 2 * h + k)
            }
        }
    }
    const rgba = new Float32Array(width * R * 4)
    for (let i = 0; i < n; i++) {
        const o = i * R
        for (let y = 0; y < R; y++) {
            for (let x = 0; x < R; x++) {
                let sx = 0,
                    sy = 0
                for (let dy = -1; dy <= 1; dy++) {
                    const row = clamp(y + dy, 0, R - 1) * width
                    for (let dx = -1; dx <= 1; dx++) {
                        const j = row + o + clamp(x + dx, 0, R - 1)
                        sx += gx[j]
                        sy += gy[j]
                    }
                }
                const len = Math.hypot(sx, sy) || 1
                const j = y * width + o + x
                rgba[j * 4] = data[j]
                rgba[j * 4 + 1] = sx / len
                rgba[j * 4 + 2] = sy / len
            }
        }
    }
    return { n, spaceBefore, bounds, data, rgba, width }
}

/** Row-major R = Rz · Ry · Rx. Uploaded untransposed, GLSL reads it as Rᵀ = R⁻¹. */
function rotation(rx: number, ry: number, rz: number, out: Float32Array, o: number) {
    const cx = Math.cos(rx),
        sx = Math.sin(rx)
    const cy = Math.cos(ry),
        sy = Math.sin(ry)
    const cz = Math.cos(rz),
        sz = Math.sin(rz)
    out[o] = cz * cy
    out[o + 1] = -sz * cx + cz * sy * sx
    out[o + 2] = sz * sx + cz * sy * cx
    out[o + 3] = sz * cy
    out[o + 4] = cz * cx + sz * sy * sx
    out[o + 5] = -cz * sx + sz * sy * cx
    out[o + 6] = -sy
    out[o + 7] = cy * sx
    out[o + 8] = cy * cx
}

// ─── Shaders ───────────────────────────────────────────────────────────────

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

/** Shared by both passes: the camera, the per-letter table, the atlas and the glow. */
const FRAG_COMMON = `#version 300 es
precision highp float;
precision highp sampler2D;
out vec4 outColor;

uniform vec2 uCenter;      // projection centre, device px (gl y-up): frame centre + Placement offsets
uniform vec2 uRoll;        // cos, sin of Placement Angle
uniform float uUnit;       // device px per world unit (half the contained frame height)
uniform float uCamZ;
uniform int uCount;
uniform sampler2D uSdf;    // RGBA16F atlas: distance, outline normal (x, y up), -
uniform sampler2D uLet;    // RGBA32F, a row per letter: rotation rows, position + scale, box, material
uniform float uCells;
uniform float uCellWorld;
uniform vec3 uGlowRest;
uniform vec3 uGlowHover;
uniform vec4 uGlow;        // rest opacity, hover opacity, blur, drop (world)
uniform float uGlowSpread; // world

// The rows of R are the columns of its inverse, its transpose.
mat3 letInv(int i) {
    return mat3(texelFetch(uLet, ivec2(0, i), 0).xyz, texelFetch(uLet, ivec2(1, i), 0).xyz, texelFetch(uLet, ivec2(2, i), 0).xyz);
}
vec4 letTap(int k, int i) { return texelFetch(uLet, ivec2(k, i), 0); }

vec4 atlasTap(vec2 q, float idx, out float outside) {
    vec2 c = q / uCellWorld;
    vec2 cc = clamp(c, vec2(-0.48), vec2(0.48));
    outside = length(c - cc);
    // explicit LOD: sampled inside data-dependent loops, where implicit derivatives are undefined
    return textureLod(uSdf, vec2((idx + 0.5 + cc.x) / uCells, 0.5 - cc.y), 0.0);
}
float glyph2D(vec2 q, float idx) {
    float o;
    float d = atlasTap(q, idx, o).r;
    return (d + o) * uCellWorld;
}

vec3 rayDir(vec2 frag) {
    vec2 d = frag - uCenter;
    vec2 uv = vec2(uRoll.x * d.x - uRoll.y * d.y, uRoll.y * d.x + uRoll.x * d.y) / uUnit;
    return normalize(vec3(uv, -uCamZ));
}

// Coloured drop glow: the letter's outline, blurred, on its own plane, shifted down;
// faded to exactly nothing by 2.2 blurs out (the drawn box stops at 2.4).
vec4 glowOver(vec4 acc, vec3 rol, vec3 rdl, float s, vec4 M) {
    if (abs(rdl.z) < 1e-4) return acc;
    float tp = -rol.z / rdl.z;
    if (tp <= 0.0) return acc;
    vec2 q = rol.xy + rdl.xy * tp;
    float gd = glyph2D(q + vec2(0.0, uGlow.w / s), M.w) * s - uGlowSpread;
    float bl = max(uGlow.z, 1e-4);
    float g = (1.0 - smoothstep(1.2 * bl, 2.2 * bl, gd)) / (1.0 + exp(clamp(3.0 * gd / bl, -20.0, 20.0)));
    float hv = clamp(M.x, 0.0, 1.0);
    float a = clamp(mix(uGlow.x, uGlow.y, hv) * g, 0.0, 1.0);
    return vec4(mix(uGlowRest, uGlowHover, hv) * a, a) + acc * (1.0 - a);
}
`

/**
 * Glow pass, at up to a quarter of the resolution: it is a wide blur, so it reads
 * the same sampled back bilinearly, for a sixteenth of the work. Stored with straight
 * alpha, so its faint tail keeps its colour through 8 bits.
 */
const FRAG_GLOW =
    FRAG_COMMON +
    `
uniform float uGlowScale;  // full-resolution px per glow px

void main() {
    vec3 ro = vec3(0.0, 0.0, uCamZ);
    vec3 rd = rayDir(gl_FragCoord.xy * uGlowScale);
    vec4 acc = vec4(0.0);
    for (int i = 0; i < 8; i++) {
        if (i >= uCount) break;
        mat3 inv = letInv(i);
        vec4 P = letTap(3, i);
        float s = max(P.w, 1e-3);
        acc = glowOver(acc, inv * (ro - P.xyz) / s, inv * rd, s, letTap(5, i));
    }
    outColor = acc.a > 0.0 ? vec4(acc.rgb / acc.a, acc.a) : vec4(0.0);
}
`

const FRAG_MAIN =
    FRAG_COMMON +
    `
uniform float uPixK;       // pixel footprint per unit of ray length
uniform sampler2D uGlowTex;
uniform vec2 uGlowRes;     // full-resolution px the glow texture spans
uniform float uLetterH;
uniform vec3 uRest;
uniform vec3 uHoverCol;
uniform vec3 uRim;
uniform vec3 uKey;         // toward the key light (world)
uniform vec3 uFill;        // toward the fill light
uniform vec4 uLight;       // key, ambient, gloss, sss
uniform vec4 uSatin;       // shade, face gradient, satin gloss, sheen
uniform vec4 uSurf;        // edge light, occlusion, fill, -
uniform vec4 uJelly;       // absorption, ior - 1, reflection, -
uniform vec3 uSky;
uniform vec3 uFloor;

// m: x hover, y bevel radius, z half depth, w atlas cell
float letterSdf(vec3 p, vec4 m) {
    float d2 = glyph2D(p.xy, m.w);
    vec2 w = vec2(d2 + m.y, abs(p.z) - m.z + m.y);
    return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - m.y;
}

// The rounded extrusion's own gradient, from the outline normal baked beside the
// distance (smooth, where differencing the bilinear field would facet every texel):
// the bevel rolls continuously from side to face.
vec3 letterNormal(vec3 p, vec4 m) {
    float o;
    vec4 t = atlasTap(p.xy, m.w, o);
    vec2 g2 = normalize(t.gb + vec2(1e-7));
    float d2 = (t.r + o) * uCellWorld;
    vec2 w = vec2(d2 + m.y, abs(p.z) - m.z + m.y);
    float sz = p.z < 0.0 ? -1.0 : 1.0;
    vec3 n;
    if (w.x > 0.0 || w.y > 0.0) {
        vec2 wp = max(w, 0.0);
        wp /= max(length(wp), 1e-6);
        n = vec3(g2 * wp.x, sz * wp.y);
    } else {
        n = w.x > w.y ? vec3(g2, 0.0) : vec3(0.0, 0.0, sz);
    }
    return normalize(n);
}

// Studio the jelly reflects: a pale sky over a soft floor, a round softbox up at
// the key and a strip light to the right for the rim.
vec3 studio(vec3 r) {
    vec3 c = mix(uFloor, uSky, smoothstep(-0.55, 0.65, r.y));
    c += vec3(1.0) * smoothstep(0.9, 0.985, dot(r, uKey)) * 1.3;
    c += vec3(1.0, 0.93, 1.0) * smoothstep(0.93, 0.995, dot(r, normalize(vec3(0.95, 0.12, 0.28)))) * 0.55;
    return c;
}

// One ray: the letters, premultiplied, with sig naming what it hit (-1 for nothing).
vec4 sampleAt(vec2 frag, out float sig) {
    vec3 ro = vec3(0.0, 0.0, uCamZ);
    vec3 rd = rayDir(frag);

    float hitT = 1e9;
    int hit = -1;
    vec3 hitP = vec3(0.0);
    float edgeT = 1e9;
    int edge = -1;
    vec3 edgeP = vec3(0.0);
    float edgeCov = 0.0;

    for (int i = 0; i < 8; i++) {
        if (i >= uCount) break;
        vec4 P = letTap(3, i);
        vec4 B = letTap(4, i);
        vec4 M = letTap(5, i);
        float s = max(P.w, 1e-3);
        mat3 inv = letInv(i);
        vec3 rol = inv * (ro - P.xyz) / s;
        vec3 rdl = inv * rd;

        // the slab is exact in depth, so a ray onto the front face hits on its first tap
        vec3 bmin = vec3(B.xy - 0.01, -M.z);
        vec3 bmax = vec3(B.zw + 0.01, M.z);
        vec3 rr = mix(rdl, vec3(1e-6), step(abs(rdl), vec3(1e-6)));
        vec3 id = 1.0 / rr;
        vec3 ta = (bmin - rol) * id;
        vec3 tb = (bmax - rol) * id;
        vec3 tmn = min(ta, tb);
        vec3 tmx = max(ta, tb);
        float tn = max(max(max(tmn.x, tmn.y), tmn.z), 0.0);
        float tf = min(min(tmx.x, tmx.y), tmx.z);
        // only a hit occludes: a letter behind another's silhouette must still be
        // marched, or the edge composites over nothing and speckles dark
        if (tf > tn && tn * s < hitT) {
            float t = tn;
            bool got = false;
            float cov = 0.0;
            float tc = t;
            // The letter lies inside its own 2D outline, so a ray outside the outline by d2
            // must travel d2 sideways before it can touch it: d2 / |rdl.xy| along the ray.
            // Near-frontal rays by an edge would otherwise creep through the depth in
            // tiny steps.
            float invXY = 1.0 / max(length(rdl.xy), 1e-3);
            for (int k = 0; k < 64; k++) {
                vec3 q = rol + rdl * t;
                float d2 = glyph2D(q.xy, M.w);
                vec2 w = vec2(d2 + M.y, abs(q.z) - M.z + M.y);
                float dd = min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - M.y;
                float px = t * uPixK;
                // within a third of a pixel is on the surface: grazing rays stop here
                // instead of running out of steps and reading as a speckled near miss
                if (dd < max(0.3 * px, 1e-4)) { got = true; break; }
                // silhouette coverage: how close the ray passes, in pixels. Continuous
                // with the hit band (full at 0.3 px, gone by 0.8), so the supersampled
                // edge has no step in it.
                float c = 1.0 - (dd - 0.3 * px) / (0.5 * px);
                if (c > cov) { cov = c; tc = t; }
                t += 0.95 * max(dd, d2 > 0.0 ? d2 * invXY : 0.0);
                if (t > tf) break;
            }
            if (got) {
                if (t * s < hitT) { hitT = t * s; hit = i; hitP = rol + rdl * t; }
            } else if (cov > 0.004 && tc * s < edgeT) {
                edgeT = tc * s; edge = i; edgeP = rol + rdl * tc; edgeCov = cov;
            }
        }
    }
    if (edgeT >= hitT) edge = -1;

    vec3 colHit = vec3(0.0);
    vec3 colEdge = vec3(0.0);
    // One shading body, run for the surface hit and for a silhouette passing in front of it.
    for (int pass = 0; pass < 2; pass++) {
        int li = pass == 0 ? hit : edge;
        if (li < 0) continue;
        mat3 inv = letInv(li);
        vec4 M = letTap(5, li);
        vec3 p = pass == 0 ? hitP : edgeP;
        vec3 rdl = inv * rd;
        vec3 nl = letterNormal(p, M);
        vec3 n = normalize(transpose(inv) * nl);
        vec3 V = -rd;
        float h = clamp(M.x, 0.0, 1.0);
        float yN = clamp(p.y / (0.5 * uLetterH), -1.2, 1.2);
        float ndl = dot(n, uKey);
        float dif = max(ndl, 0.0);
        float dif2 = max(dot(n, uFill), 0.0);
        float ndv = max(dot(n, V), 0.0);
        float fres = pow(1.0 - ndv, 3.0);
        vec3 Hh = normalize(uKey + V);
        float ndh = max(dot(n, Hh), 0.0);
        float hemi = 0.5 + 0.5 * n.y;

        // inner corners and holes: how much letter sits just off the surface
        float occ = clamp((0.03 * uLetterH - letterSdf(p + nl * 0.03 * uLetterH, M)) / (0.03 * uLetterH), 0.0, 1.0)
            + 0.6 * clamp((0.1 * uLetterH - letterSdf(p + nl * 0.1 * uLetterH, M)) / (0.1 * uLetterH), 0.0, 1.0);
        float ao = clamp(1.0 - occ * 0.6 * uSurf.y, 0.0, 1.0);

        vec3 rest = vec3(0.0);
        vec3 jelly = vec3(0.0);
        if (h < 0.999) {
            // satin periwinkle. Light is normalised so a face square to the key reads as
            // the colour itself; faces turned away fall toward a violet shade (the
            // floor's bounce), faces turned up lift toward white.
            float lit = (uLight.y * mix(0.3, 1.0, hemi) * 0.8 + uLight.x * mix(dif, clamp((ndl + 0.35) / 1.35, 0.0, 1.0), 0.35) + uSurf.z * 0.15 * dif2)
                / max(0.2, uLight.y * 0.65 + uLight.x * 0.92);
            lit *= (1.0 + uSatin.y * 0.4 * yN) * ao;
            vec3 floorT = uFloor / max(max(uFloor.r, uFloor.g), max(uFloor.b, 1e-3));
            vec3 shadowC = uRest * mix(vec3(1.0), floorT, min(1.0, 1.55 * uSatin.x)) * (1.0 - 0.11 * uSatin.x);
            rest = lit < 1.0 ? mix(shadowC, uRest, smoothstep(0.15, 1.0, lit)) : mix(uRest, vec3(1.0), min((lit - 1.0) * 0.45, 0.35));
            float bev = clamp(4.0 * abs(nl.z) * (1.0 - abs(nl.z)), 0.0, 1.0);
            rest += mix(uRest, vec3(1.0), 0.7) * bev * bev * uSurf.x * (0.3 + 0.7 * dif) * 0.65;
            // tight enough to catch curves and bevels, not to wash a face turned to the key
            rest += vec3(0.93, 0.91, 1.0) * pow(ndh, 60.0) * uSatin.z * 0.6;
            rest += mix(uRest, vec3(1.0), 0.6) * fres * uSatin.w * 0.45;
        }
        if (h > 0.001) {
            // glossy jelly: colour from the light path's length through it
            float ior = 1.0 + uJelly.y;
            vec3 rf = refract(rdl, nl, 1.0 / ior);
            if (dot(rf, rf) < 1e-4) rf = rdl;
            float tt = 0.02 * uLetterH;
            float tp = 0.0;
            float dp = -0.02 * uLetterH;
            for (int j = 0; j < 8; j++) {
                float dd = letterSdf(p + rf * tt, M);
                if (dd > 0.0) {
                    // interpolate the exit between the last two taps; stepped exits band the colour
                    tt = tp + (tt - tp) * (-dp) / max(dd - dp, 1e-5);
                    break;
                }
                tp = tt;
                dp = dd;
                tt += max(-dd, 0.035 * uLetterH);
            }
            float thick = tt / uLetterH;
            // Jelly is lit from inside as much as from the key: the body colour runs from
            // a saturated shade of Hover where the path is long to a pale one where short.
            float T = exp(-thick * uJelly.x * 12.0);
            float lum = dot(uHoverCol, vec3(0.299, 0.587, 0.114));
            vec3 deep = clamp((2.0 * uHoverCol - vec3(lum)) * 0.8, 0.0, 1.0);
            vec3 pale = mix(uHoverCol, vec3(1.0), 0.42);
            vec3 body = mix(deep, pale, T);
            float wrapL = clamp((ndl + 0.5) / 1.5, 0.0, 1.0);
            float glowIn = 0.7 + 0.2 * uLight.y + 0.25 * uLight.x * (wrapL - 0.5) + 0.05 * uSurf.z * dif2;
            jelly = body * glowIn * mix(1.0, ao, 0.35);
            // light scattered through the jelly: the side turned from the key glows pale
            // instead of falling into shade (the still's lower-left curves)
            jelly = mix(jelly, pale, pow(1.0 - wrapL, 1.5) * uLight.w * 0.75);
            jelly *= 1.0 + uSatin.y * 0.12 * yN;
            jelly += uRim * (1.0 - clamp(thick / 0.35, 0.0, 1.0)) * uLight.w * 0.35;
            float F = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
            jelly = mix(jelly, studio(reflect(rd, n)), clamp(F * uJelly.z * 1.2, 0.0, 1.0));
            jelly += uRim * fres * 0.3;
            float gls = uLight.z;
            jelly += vec3(1.0) * pow(ndh, mix(20.0, 160.0, gls)) * (0.25 + 1.1 * gls);
            jelly += uHoverCol * 0.1 * uLight.w;
        }

        vec3 c = clamp(mix(rest, jelly, h), 0.0, 1.0);
        if (pass == 0) colHit = c; else colEdge = c;
    }

    vec4 res = vec4(0.0);
    if (hit >= 0) res = vec4(colHit, 1.0);
    if (edge >= 0) {
        float a = clamp(edgeCov, 0.0, 1.0);
        res = vec4(colEdge * a, a) + res * (1.0 - a);
    }
    sig = float(hit);
    return res;
}

const vec2 OFFS[4] = vec2[4](vec2(0.375, 0.125), vec2(-0.125, 0.375), vec2(-0.375, -0.125), vec2(0.125, -0.375));

void main() {
    vec2 frag = gl_FragCoord.xy;
    vec4 c = vec4(0.0);
    float n = 1.0;
    // Edge-adaptive supersampling: one ray, then four more on a rotated grid only
    // where this pixel's neighbours disagree with it (a silhouette, one letter in
    // front of another, a coverage ramp, a sharp glint). One call site, so the
    // compiler inlines the march once.
    for (int k = 0; k < 5; k++) {
        float sig;
        vec4 ck = sampleAt(k == 0 ? frag : frag + OFFS[k - 1], sig);
        if (k == 0) {
            c = ck;
            float fw = fwidth(sig) + 4.0 * fwidth(ck.a) + 2.0 * fwidth(ck.r + ck.g + ck.b);
            if (fw < 0.15) break;
            n = 5.0;
        } else c += ck;
    }
    c /= n;
    vec4 g0 = texture(uGlowTex, frag / uGlowRes);
    vec4 res = c + vec4(g0.rgb * g0.a, g0.a) * (1.0 - c.a);
    outColor = res.a > 0.0 ? vec4(res.rgb / res.a, res.a) : vec4(0.0);
}
`

// ─── Component ─────────────────────────────────────────────────────────────

interface Live {
    text: string
    font: FontValue | undefined
    size: number
    restColor: string
    hoverColor: string
    depth: number
    speed: number
    background: string
    autoSweep: boolean
    placement: LilacJellyPlacement
    advanced: LilacJellyAdvanced
}

/** Equal one level deep, so Framer's no-op re-renders draw nothing. */
function sameLive(a: Live, b: Live) {
    for (const k of Object.keys(b) as (keyof Live)[]) {
        const x = a[k],
            y = b[k]
        if (x === y) continue
        if (typeof x !== "object" || typeof y !== "object" || !x || !y) return false
        const xo = x as unknown as Record<string, unknown>,
            yo = y as unknown as Record<string, unknown>
        const keys = new Set([...Object.keys(xo), ...Object.keys(yo)])
        for (const kk of keys) if (xo[kk] !== yo[kk]) return false
    }
    return true
}

export default function LilacJelly(props: LilacJellyProps) {
    props = withMovedControls(props)
    const {
        text = DEFAULTS.text,
        size = DEFAULTS.size,
        restColor = DEFAULTS.restColor,
        hoverColor = DEFAULTS.hoverColor,
        depth = DEFAULTS.depth,
        speed = DEFAULTS.speed,
        background = DEFAULTS.background,
        autoSweep = DEFAULTS.autoSweep,
        style,
    } = props
    const font = props.font
    const placement: LilacJellyPlacement = { ...DEFAULT_PLACEMENT, ...props.placement }
    const advanced: LilacJellyAdvanced = { ...DEFAULT_ADVANCED, ...props.advanced }

    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const live: Live = {
        text: typeof text === "string" ? text : DEFAULTS.text,
        font,
        size,
        restColor,
        hoverColor,
        depth,
        speed,
        background,
        autoSweep,
        placement,
        advanced,
    }
    const liveRef = useRef<Live>(live)
    const prevRef = useRef<Live>(live)
    liveRef.current = live
    const wakeRef = useRef<(dirty: boolean) => void>(() => {})
    const [generation, setGeneration] = useState(0)
    const [grainUrl, setGrainUrl] = useState("")

    useEffect(() => {
        const prev = prevRef.current
        prevRef.current = live
        if (!sameLive(live, prev)) wakeRef.current(true)
    })

    // The default face is a Google font; outside Framer it may not be on the page.
    const usesDefaultFace = faceKey(font) === DEFAULT_FACE.toLowerCase()
    useEffect(() => {
        if (!usesDefaultFace || document.getElementById("lilac-jelly-anton")) return
        const link = document.createElement("link")
        link.id = "lilac-jelly-anton"
        link.rel = "stylesheet"
        link.href = `https://fonts.googleapis.com/css2?family=${DEFAULT_FACE}&display=swap`
        document.head.appendChild(link)
    }, [usesDefaultFace])

    // Static grain tile, made on the client (random values never reach SSR).
    const grainOn = num(advanced.grain, 0) > 0
    useEffect(() => {
        if (!grainOn || grainUrl) return
        const c = document.createElement("canvas")
        c.width = c.height = 128
        const g = c.getContext("2d")
        if (!g) return
        const id = g.createImageData(128, 128)
        for (let i = 0; i < id.data.length; i += 4) {
            const v = Math.random() * 255
            id.data[i] = id.data[i + 1] = id.data[i + 2] = v
            id.data[i + 3] = 255
        }
        g.putImageData(id, 0, 0)
        setGrainUrl(c.toDataURL())
    }, [grainOn, grainUrl])

    useEffect(() => {
        const rootEl = rootRef.current
        const canvasEl = canvasRef.current
        if (!rootEl || !canvasEl) return
        const root: HTMLDivElement = rootEl
        const canvas: HTMLCanvasElement = canvasEl
        let disposed = false
        let raf = 0
        let scheduled = false

        /* ---- size: ResizeObserver only, plus the shown scale (Framer zoom) */
        let cssW = Math.max(1, root.offsetWidth)
        let cssH = Math.max(1, root.offsetHeight)
        let shown = 1
        let quality = 1
        let kPx = 1

        /* ---- GL: fails soft to the Background */
        let gl: WebGL2RenderingContext | null = null
        let progMain: WebGLProgram | null = null
        let progGlow: WebGLProgram | null = null
        let vao: WebGLVertexArrayObject | null = null
        let buf: WebGLBuffer | null = null
        let tex: WebGLTexture | null = null
        let letTex: WebGLTexture | null = null
        let glowTex: WebGLTexture | null = null
        let glowFbo: WebGLFramebuffer | null = null
        const shaders: WebGLShader[] = []
        try {
            gl = canvas.getContext("webgl2", {
                alpha: true,
                // straight alpha: a premultiplied glow tail rounds to rgb 1 / alpha 1, which the
                // compositor reads as white, and draws a faint light ring round the glow
                premultipliedAlpha: false,
                antialias: false,
                depth: false,
                stencil: false,
                preserveDrawingBuffer: false,
                powerPreference: "low-power",
            }) as WebGL2RenderingContext | null
            if (gl) {
                const g = gl
                const compile = (type: number, src: string) => {
                    const sh = g.createShader(type)
                    if (!sh) throw new Error("shader")
                    g.shaderSource(sh, src)
                    g.compileShader(sh)
                    shaders.push(sh)
                    if (!g.getShaderParameter(sh, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh) || "shader")
                    return sh
                }
                const link = (fs: string) => {
                    const pr = g.createProgram()
                    if (!pr) throw new Error("program")
                    g.attachShader(pr, compile(g.VERTEX_SHADER, VERT))
                    g.attachShader(pr, compile(g.FRAGMENT_SHADER, fs))
                    g.bindAttribLocation(pr, 0, "aPos")
                    g.linkProgram(pr)
                    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr) || "link")
                    return pr
                }
                progMain = link(FRAG_MAIN)
                progGlow = link(FRAG_GLOW)
                vao = g.createVertexArray()
                buf = g.createBuffer()
                if (!vao || !buf) throw new Error("resources")
                g.bindVertexArray(vao)
                g.bindBuffer(g.ARRAY_BUFFER, buf)
                g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
                g.enableVertexAttribArray(0)
                g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0)
                const mkTex = (filter: number) => {
                    const t = g.createTexture()
                    if (!t) throw new Error("texture")
                    g.bindTexture(g.TEXTURE_2D, t)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, filter)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, filter)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
                    return t
                }
                g.activeTexture(g.TEXTURE0)
                tex = mkTex(g.LINEAR)
                // per-letter table, fetched by index: no dynamically indexed uniform arrays,
                // which cost a third of the pass under ANGLE's D3D backend
                g.activeTexture(g.TEXTURE1)
                letTex = mkTex(g.NEAREST)
                g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, 6, MAX_LETTERS, 0, g.RGBA, g.FLOAT, null)
                g.activeTexture(g.TEXTURE2)
                glowTex = mkTex(g.LINEAR)
                g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, null)
                glowFbo = g.createFramebuffer()
                if (!glowFbo) throw new Error("framebuffer")
                g.bindFramebuffer(g.FRAMEBUFFER, glowFbo)
                g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, glowTex, 0)
                g.bindFramebuffer(g.FRAMEBUFFER, null)
                for (const pr of [progMain, progGlow]) {
                    g.useProgram(pr)
                    g.uniform1i(g.getUniformLocation(pr, "uSdf"), 0)
                    g.uniform1i(g.getUniformLocation(pr, "uLet"), 1)
                }
                g.useProgram(progMain)
                g.uniform1i(g.getUniformLocation(progMain, "uGlowTex"), 2)
                g.activeTexture(g.TEXTURE0)
            }
        } catch (err) {
            console.warn("LilacJelly: WebGL2 unavailable,", err)
            gl = null
        }

        // Uniforms: location looked up once per program, value uploaded only when it changed.
        type U = { l: WebGLUniformLocation | null; v: Float32Array }
        const uniformsOf = (program: WebGLProgram | null) => {
            const uni = new Map<string, U>()
            const slot = (name: string): U => {
                let s = uni.get(name)
                if (!s)
                    uni.set(
                        name,
                        (s = { l: gl && program ? gl.getUniformLocation(program, name) : null, v: new Float32Array(4).fill(NaN) })
                    )
                return s
            }
            return {
                i1(nm: string, a: number) {
                    const s = slot(nm)
                    if (s.v[0] !== a) {
                        s.v[0] = a
                        gl?.uniform1i(s.l, a)
                    }
                },
                u1(nm: string, a: number) {
                    const s = slot(nm)
                    if (s.v[0] !== a) {
                        s.v[0] = a
                        gl?.uniform1f(s.l, a)
                    }
                },
                u2(nm: string, a: number, b: number) {
                    const s = slot(nm)
                    if (s.v[0] !== a || s.v[1] !== b) {
                        s.v[0] = a
                        s.v[1] = b
                        gl?.uniform2f(s.l, a, b)
                    }
                },
                u3(nm: string, c: readonly number[]) {
                    const s = slot(nm)
                    if (s.v[0] !== c[0] || s.v[1] !== c[1] || s.v[2] !== c[2]) {
                        s.v[0] = c[0]
                        s.v[1] = c[1]
                        s.v[2] = c[2]
                        gl?.uniform3f(s.l, c[0], c[1], c[2])
                    }
                },
                u4(nm: string, a: number, b: number, c: number, d: number) {
                    const s = slot(nm)
                    if (s.v[0] !== a || s.v[1] !== b || s.v[2] !== c || s.v[3] !== d) {
                        s.v[0] = a
                        s.v[1] = b
                        s.v[2] = c
                        s.v[3] = d
                        gl?.uniform4f(s.l, a, b, c, d)
                    }
                },
            }
        }
        const UM = uniformsOf(progMain)
        const UG = uniformsOf(progGlow)

        // The frame's own GPU time, where the browser offers it. Tick gaps alone can
        // read an editor's jank (Framer's canvas) as a slow GPU and step the
        // resolution down to a blur for nothing.
        interface TimerExt {
            TIME_ELAPSED_EXT: number
            GPU_DISJOINT_EXT: number
        }
        const timerExt = gl ? (gl.getExtension("EXT_disjoint_timer_query_webgl2") as unknown as TimerExt | null) : null
        const pending: WebGLQuery[] = []
        const freeQueries: WebGLQuery[] = []
        let gpuEma = -1
        const pollGpu = () => {
            if (!gl || !timerExt) return
            while (pending.length) {
                const q = pending[0]
                if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break
                pending.shift()
                freeQueries.push(q)
                if (gl.getParameter(timerExt.GPU_DISJOINT_EXT)) continue
                const ms = (gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6
                gpuEma = gpuEma < 0 ? ms : gpuEma + (ms - gpuEma) * 0.15
            }
        }

        const applySize = () => {
            // never fewer pixels than the layout box; zoomed in, up to 2× sharper
            const dpr = Math.min(2, (window.devicePixelRatio || 1) * clamp(shown, 1, 2))
            const budget = Math.min(1, Math.sqrt(PIXEL_BUDGET / Math.max(1, cssW * cssH * dpr * dpr)))
            // Resolution trims high-density screens but never drops below the frame's own
            // pixels; only the automatic step (a struggling device) goes lower
            const res = clamp(num(liveRef.current.advanced.resolution, 75), 25, 100) / 100
            const kBase = dpr * budget
            kPx = Math.max(Math.min(1, kBase), kBase * res) * quality
            const w = Math.max(1, Math.round(cssW * kPx))
            const h = Math.max(1, Math.round(cssH * kPx))
            if (canvas.width !== w) canvas.width = w
            if (canvas.height !== h) canvas.height = h
            kPx = w / cssW
        }
        if (gl) applySize()

        /* ---- pointer: handlers record only; the rect is read once per frame at most */
        const ptr = { cx: 0, cy: 0, x: 0, y: 0, over: false, down: false, moved: false }
        const onMove = (e: PointerEvent) => {
            if (ptr.over && e.clientX === ptr.cx && e.clientY === ptr.cy) return
            ptr.cx = e.clientX
            ptr.cy = e.clientY
            ptr.over = true
            ptr.moved = true
            wake(false)
        }
        const onDown = (e: PointerEvent) => {
            onMove(e)
            ptr.down = true
            wake(false)
        }
        const onLeave = () => {
            ptr.over = false
            ptr.down = false
            wake(false)
        }
        const onUp = (e: PointerEvent) => {
            ptr.down = false
            // lifting a finger ends the hover
            if (e.pointerType !== "mouse") ptr.over = false
            wake(false)
        }
        const onScroll = () => {
            if (ptr.over) {
                ptr.moved = true
                wake(false)
            }
        }
        root.addEventListener("pointerenter", onMove)
        root.addEventListener("pointermove", onMove)
        root.addEventListener("pointerdown", onDown)
        root.addEventListener("pointerleave", onLeave)
        window.addEventListener("pointerup", onUp)
        window.addEventListener("pointercancel", onUp)
        window.addEventListener("scroll", onScroll, { passive: true, capture: true })

        const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
        let reduced = !!mq?.matches
        const onMq = () => {
            reduced = !!mq?.matches
            wake(true)
        }
        mq?.addEventListener?.("change", onMq)

        let visible = true
        const io =
            typeof IntersectionObserver !== "undefined"
                ? new IntersectionObserver((es) => {
                      const e = es[es.length - 1]
                      visible = e.isIntersecting
                      if (e.boundingClientRect.width > 0) {
                          const s = e.boundingClientRect.width / cssW
                          if (Math.abs(s - shown) / shown > 0.05) {
                              shown = s
                              if (gl) applySize()
                          }
                      }
                      wake(true)
                  })
                : null
        io?.observe(root)
        const onVis = () => wake(true)
        document.addEventListener("visibilitychange", onVis)

        // Objects made before a loss belong to the dead context; never delete them.
        let lost = false
        const onLost = (e: Event) => {
            e.preventDefault()
            lost = true
            disposed = true
            cancelAnimationFrame(raf)
        }
        const onRestored = () => setGeneration((g) => g + 1)
        canvas.addEventListener("webglcontextlost", onLost)
        canvas.addEventListener("webglcontextrestored", onRestored)

        /* ---- text: distance field atlas, rebuilt only when it changes */
        const fontsApi = typeof document !== "undefined" ? document.fonts : undefined
        // A font event only redraws; the atlas key carries whether the face is loaded,
        // so it rebuilds once when the face arrives, not on every loading event.
        const onFonts = () => wake(true)
        fontsApi?.addEventListener?.("loadingdone", onFonts)
        const loaded = (css: string) => {
            try {
                return !fontsApi || fontsApi.check(css)
            } catch {
                return true
            }
        }
        const askedFonts = new Set<string>()
        let atlas: Atlas | null = null
        let atlasKey = ""
        let atlasFine = false
        let lastText = ""
        let textChangedAt = -1e9
        let refine = 0
        const ensureAtlas = (p: Live, condense: number) => {
            const fp = fontParts(p.font)
            const css = `${fp.style} ${fp.weight} 100px ${fp.family}`
            const key = `${p.text}|${fp.family}|${fp.weight}|${fp.style}|${condense}|${loaded(css)}`
            const now = performance.now()
            if (atlas && p.text !== lastText) textChangedAt = now
            lastText = p.text
            // While the text is being typed, build at 1× (a quarter of the work) and
            // sharpen to 2× once it has rested for 300 ms.
            const typing = !!atlas && now - textChangedAt < 300
            if (key === atlasKey && atlas && (atlasFine || typing)) return atlas
            atlasKey = key
            atlasFine = !typing
            if (typing) {
                clearTimeout(refine)
                refine = window.setTimeout(() => wake(true), 320)
            }
            if (fontsApi && !askedFonts.has(css)) {
                askedFonts.add(css)
                try {
                    fontsApi.load(css, p.text || "LOOP").then(onFonts, () => {})
                } catch {
                    /* an unparsable family simply draws in the fallback */
                }
            }
            atlas = buildAtlas(p.text, fp, condense, typing ? 1 : 2)
            if (gl && tex) {
                gl.activeTexture(gl.TEXTURE0)
                gl.bindTexture(gl.TEXTURE_2D, tex)
                gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, atlas.width, CELL, 0, gl.RGBA, gl.FLOAT, atlas.rgba)
            }
            return atlas
        }

        /* ---- per-letter state: all preallocated, nothing allocated per frame */
        const hv = new Float32Array(MAX_LETTERS)
        const hvV = new Float32Array(MAX_LETTERS)
        const pr = new Float32Array(MAX_LETTERS)
        const prV = new Float32Array(MAX_LETTERS)
        const tx = new Float32Array(MAX_LETTERS)
        const ty = new Float32Array(MAX_LETTERS)
        // screen box (CSS px) and centre of each letter, for the pointer-follow lean
        const scr = new Float32Array(MAX_LETTERS * 6)
        const invData = new Float32Array(9 * MAX_LETTERS)
        const posData = new Float32Array(4 * MAX_LETTERS)
        const boxData = new Float32Array(4 * MAX_LETTERS)
        const matData = new Float32Array(4 * MAX_LETTERS)
        const Rm = new Float32Array(9)
        let count = 0
        let shownCount = 0
        let initialized = false
        let clock = 0
        let sweep = 2.9 // first paint shows the reference moment: both O's lit
        let hovered = -1
        const view = { S: 1, cx: 0, cy: 0, ca: 1, sa: 0, camZ: 4.5, letterH: 1, cellW: 1 }
        const scissor = { x0: 0, y0: 0, x1: 0, y1: 0, full: true }

        // CPU copy of the shader's letter SDF, for exact pointer picking.
        const glyphCpu = (a: Atlas, qx: number, qy: number, idx: number, cellW: number) => {
            const cx = qx / cellW,
                cy = qy / cellW
            const ccx = clamp(cx, -0.48, 0.48),
                ccy = clamp(cy, -0.48, 0.48)
            const fx = (idx + 0.5 + ccx) * CELL - 0.5
            const fy = (0.5 - ccy) * CELL - 0.5
            const x0 = Math.floor(fx),
                y0 = Math.floor(fy)
            const ax = fx - x0,
                ay = fy - y0
            const W = a.width
            const X0 = clamp(x0, 0, W - 1),
                X1 = clamp(x0 + 1, 0, W - 1)
            const Y0 = clamp(y0, 0, CELL - 1),
                Y1 = clamp(y0 + 1, 0, CELL - 1)
            const d = a.data
            const v =
                (d[Y0 * W + X0] * (1 - ax) + d[Y0 * W + X1] * ax) * (1 - ay) +
                (d[Y1 * W + X0] * (1 - ax) + d[Y1 * W + X1] * ax) * ay
            return (v + Math.hypot(cx - ccx, cy - ccy)) * cellW
        }
        /** Letter under the pointer ray (world uv on the z = 0 plane), or the nearest within a hair of it. */
        const pick = (ux: number, uy: number): number => {
            const a = atlas
            if (!a || !shownCount) return -1
            const camZ = view.camZ
            const L = Math.hypot(ux, uy, camZ)
            const rx = ux / L,
                ry = uy / L,
                rz = -camZ / L
            let best = -1,
                bestT = Infinity,
                near = -1,
                nearD = Infinity
            const lh = view.letterH
            for (let i = 0; i < shownCount; i++) {
                const o = i * 9
                const s = Math.max(1e-3, posData[i * 4 + 3])
                const vx = -posData[i * 4],
                    vy = -posData[i * 4 + 1],
                    vz = camZ - posData[i * 4 + 2]
                const R = invData
                const ox = (R[o] * vx + R[o + 3] * vy + R[o + 6] * vz) / s
                const oy = (R[o + 1] * vx + R[o + 4] * vy + R[o + 7] * vz) / s
                const oz = (R[o + 2] * vx + R[o + 5] * vy + R[o + 8] * vz) / s
                const dx = R[o] * rx + R[o + 3] * ry + R[o + 6] * rz
                const dy = R[o + 1] * rx + R[o + 4] * ry + R[o + 7] * rz
                const dz = R[o + 2] * rx + R[o + 5] * ry + R[o + 8] * rz
                const bev = matData[i * 4 + 1],
                    hd = matData[i * 4 + 2]
                const b = i * 4
                // slab
                let tn = 0,
                    tf = Infinity
                const slab = (o0: number, d0: number, lo: number, hi: number) => {
                    if (Math.abs(d0) < 1e-6) {
                        if (o0 < lo || o0 > hi) tf = -1
                        return
                    }
                    let t0 = (lo - o0) / d0,
                        t1 = (hi - o0) / d0
                    if (t0 > t1) {
                        const t = t0
                        t0 = t1
                        t1 = t
                    }
                    if (t0 > tn) tn = t0
                    if (t1 < tf) tf = t1
                }
                slab(ox, dx, boxData[b] - 0.02, boxData[b + 2] + 0.02)
                slab(oy, dy, boxData[b + 1] - 0.02, boxData[b + 3] + 0.02)
                slab(oz, dz, -hd - 0.02, hd + 0.02)
                if (tf <= tn) continue
                let t = tn
                for (let k = 0; k < 48; k++) {
                    const px = ox + dx * t,
                        py = oy + dy * t,
                        pz = oz + dz * t
                    const d2 = glyphCpu(a, px, py, i, view.cellW)
                    const wx = d2 + bev,
                        wy = Math.abs(pz) - hd + bev
                    const d = Math.min(Math.max(wx, wy), 0) + Math.hypot(Math.max(wx, 0), Math.max(wy, 0)) - bev
                    if (d < 0.002 * lh) {
                        if (t * s < bestT) {
                            bestT = t * s
                            best = i
                        }
                        break
                    }
                    if (d * s < nearD) {
                        nearD = d * s
                        near = i
                    }
                    t += d * 0.95
                    if (t > tf) break
                }
            }
            if (best >= 0) return best
            // a hair's grace round the outline, and more for the letter already lit,
            // so the pointer neither flickers in the gaps nor drops a letter at its edge
            if (near >= 0 && (nearD < 0.03 * lh || (near === hovered && nearD < 0.07 * lh))) return near
            return -1
        }

        /* ---- pacing and the resolution budget */
        let dirty = true
        let busy = true
        let due = 0
        let lastTick = 0
        let lastDraw = 0
        let cadence = 16.7
        let drawEma = 16.7
        let drawn = 0
        let slow = 0
        let fast = 0

        function wake(d: boolean) {
            if (d) dirty = true
            if (disposed || scheduled) return
            scheduled = true
            raf = requestAnimationFrame(loop)
        }
        wakeRef.current = wake

        const spring = (x: Float32Array, v: Float32Array, i: number, target: number, om: number, zeta: number, dt: number) => {
            let rem = dt
            while (rem > 1e-6) {
                const h = Math.min(rem, 1 / 240)
                const acc = om * om * (target - x[i]) - 2 * zeta * om * v[i]
                v[i] += acc * h
                x[i] += v[i] * h
                rem -= h
            }
        }

        /** Advances motion by dt and lays out every letter. Returns whether anything is still moving. */
        const step = (dt: number): boolean => {
            const p = liveRef.current
            const adv = p.advanced
            const pl = p.placement

            // Shown scale (Framer zoom, scaled previews) and the pointer, from one rect read.
            if (ptr.moved || drawn % 30 === 1) {
                const r = root.getBoundingClientRect()
                if (r.width > 0) {
                    const s = r.width / cssW
                    if (Math.abs(s - shown) / shown > 0.05) {
                        shown = s
                        if (gl) applySize()
                    }
                    if (ptr.moved) {
                        ptr.x = ((ptr.cx - r.left) / r.width) * cssW
                        ptr.y = ((ptr.cy - r.top) / r.height) * cssH
                    }
                }
            }
            const pointerMoved = ptr.moved
            ptr.moved = false

            /* frame → world: S contains the 1200×800 composition */
            const S = Math.min(cssH, cssW / REF_ASPECT)
            const half = S / 2
            const cx = cssW / 2 + (num(pl.x, DEFAULT_PLACEMENT.x) / 100) * cssW
            const cy = cssH / 2 + (num(pl.y, DEFAULT_PLACEMENT.y) / 100) * cssH
            const ang = num(pl.angle, DEFAULT_PLACEMENT.angle) * DEG
            const ca = Math.cos(ang),
                sa = Math.sin(ang)
            const tilt = clamp(num(pl.tilt, DEFAULT_PLACEMENT.tilt), -60, 60) * DEG
            const ctl = Math.cos(-tilt),
                stl = Math.sin(-tilt)
            const camZ = 12 - clamp(num(adv.perspective, DEFAULT_ADVANCED.perspective), 0, 100) * 0.1

            const condense = clamp(num(adv.condense, DEFAULT_ADVANCED.condense), 40, 140) / 100
            const a = ensureAtlas(p, condense)
            const n = a.n
            count = n

            const sp = clamp(num(p.speed, DEFAULTS.speed), 0, 100) / 50
            const hs = clamp(num(adv.hover, DEFAULT_ADVANCED.hover), 0, 100) / 50
            const pointerOn = ptr.over && hs > 0
            if (!reduced) clock += dt * sp
            const sweeping = !!p.autoSweep && !pointerOn && !reduced && sp > 0
            if (sweeping) sweep += dt * sp

            const cycle = Math.max(1000, num(adv.cycleMs, DEFAULT_ADVANCED.cycleMs))
            const tc = (((sweep * 1000) % cycle) + cycle) % cycle
            const dwell = Math.max(100, num(adv.dwellMs, DEFAULT_ADVANCED.dwellMs))
            const sweepStart = num(adv.sweepStartMs, DEFAULT_ADVANCED.sweepStartMs)
            const stepMs = n > 1 ? Math.max(0, Math.min(num(adv.staggerMs, DEFAULT_ADVANCED.staggerMs), (cycle - sweepStart - dwell - 600) / (n - 1))) : 0

            // pick against what is on screen now (last frame's layout)
            let hit = -1
            if (pointerOn && initialized) {
                const dx = (ptr.x - view.cx) / view.S * 2,
                    dy = (view.cy - ptr.y) / view.S * 2
                hit = pick(dx * view.ca - dy * view.sa, dx * view.sa + dy * view.ca)
            }
            hovered = hit

            // size: `size` px in an 800 px frame, shrunk if the word would overrun the reference width
            let letterH = (Math.max(10, num(p.size, DEFAULTS.size)) * 2) / REF_PX
            const tracking = num(adv.tracking, DEFAULT_ADVANCED.tracking) / 100
            let total = 0
            for (let i = 0; i < n; i++) {
                total += (a.bounds[i * 4 + 2] - a.bounds[i * 4]) / CAP_FRAC
                if (i > 0) total += tracking + a.spaceBefore[i] * 0.32
            }
            total *= letterH
            const fit = total > 2 * REF_ASPECT * FIT_SHARE ? (2 * REF_ASPECT * FIT_SHARE) / total : 1
            letterH *= fit
            total *= fit
            const cellW = letterH / CAP_FRAC
            const gapW = tracking * letterH
            const wordYw = (0.5 - num(adv.wordY, DEFAULT_ADVANCED.wordY) / 100) * 2
            const hd = Math.max(0.004, ((clamp(num(p.depth, DEFAULTS.depth), 0, 60) / 100) * letterH) / 2)

            let cursor = -total / 2
            const kTilt = dt ? 1 - Math.exp(-dt / 0.1) : 1
            let moving = pointerMoved
            let sx0 = Infinity,
                sy0 = Infinity,
                sx1 = -Infinity,
                sy1 = -Infinity,
                behind = false
            const swell0 = reduced ? 0 : (num(adv.swell, DEFAULT_ADVANCED.swell) / 100) * hs
            const press = (num(adv.press, DEFAULT_ADVANCED.press) / 100) * hs
            const glowMargin =
                ((Math.max(1, num(adv.glowBlur, DEFAULT_ADVANCED.glowBlur)) * 2.4 + Math.max(0, num(adv.glowSpread, DEFAULT_ADVANCED.glowSpread)) + Math.abs(num(adv.glowOffset, DEFAULT_ADVANCED.glowOffset))) * S) / REF_PX + 4

            for (let i = 0; i < n; i++) {
                let target: number
                if (pointerOn) target = hit === i ? 1 : 0
                else if (!p.autoSweep) target = 0
                else if (reduced) target = n >= 3 && i > 0 && i < n - 1 ? 1 : 0
                else {
                    const s0 = sweepStart + i * stepMs
                    target = tc >= s0 && tc < s0 + dwell ? 1 : 0
                }
                if (!initialized) {
                    hv[i] = target
                    hvV[i] = 0
                }
                const enter = target > 0.5
                const zeta = reduced || !enter ? 1 : 1 - (clamp(num(adv.bounce, DEFAULT_ADVANCED.bounce), 0, 100) / 100) * 0.8
                const dur = reduced ? 200 : enter ? num(adv.enterMs, DEFAULT_ADVANCED.enterMs) : num(adv.leaveMs, DEFAULT_ADVANCED.leaveMs)
                const om = (enter && !reduced ? 2.58 : 4.7) / Math.max(0.05, dur / 1000)
                spring(hv, hvV, i, target, om, zeta, dt)
                const pt = !reduced && ptr.down && pointerOn && hit === i ? 1 : 0
                spring(pr, prV, i, pt, 30, 0.45, dt)
                if (Math.abs(hv[i] - target) > 1e-3 || Math.abs(hvV[i]) > 1e-3) moving = true
                else {
                    hv[i] = target
                    hvV[i] = 0
                }
                if (Math.abs(pr[i] - pt) > 1e-3 || Math.abs(prV[i]) > 1e-3) moving = true
                else {
                    pr[i] = pt
                    prV[i] = 0
                }

                // the lit letter leans after the pointer, measured against its on-screen box
                let ox = 0,
                    oy = 0
                if (pointerOn && hit === i && !reduced) {
                    const q = i * 6
                    ox = clamp((ptr.x - scr[q + 4]) / Math.max(1, (scr[q + 2] - scr[q]) / 2), -1, 1)
                    oy = clamp((ptr.y - scr[q + 5]) / Math.max(1, (scr[q + 3] - scr[q + 1]) / 2), -1, 1)
                }
                tx[i] += (ox - tx[i]) * kTilt
                ty[i] += (oy - ty[i]) * kTilt
                if (Math.abs(ox - tx[i]) > 1e-3 || Math.abs(oy - ty[i]) > 1e-3) moving = true

                const b0 = a.bounds[i * 4],
                    b1 = a.bounds[i * 4 + 1],
                    b2 = a.bounds[i * 4 + 2],
                    b3 = a.bounds[i * 4 + 3]
                const wi = (b2 - b0) * cellW
                if (i > 0) cursor += gapW + a.spaceBefore[i] * 0.32 * letterH
                const px = cursor + wi / 2 - ((b0 + b2) / 2) * cellW
                cursor += wi

                const hm = clamp(hv[i], 0, 1)
                const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0
                const sway = reduced ? 0 : 1
                const ph = (2 * Math.PI * (clock * 1000 - i * num(adv.phaseMs, DEFAULT_ADVANCED.phaseMs))) / Math.max(200, num(adv.swayMs, DEFAULT_ADVANCED.swayMs))
                const front = 1 - (clamp(num(adv.faceFront, DEFAULT_ADVANCED.faceFront), 0, 100) / 100) * hm
                const maxTilt = num(adv.maxTilt, DEFAULT_ADVANCED.maxTilt)
                const ry = (-u * num(adv.outerTurn, DEFAULT_ADVANCED.outerTurn) * front + sway * num(adv.swayAngle, DEFAULT_ADVANCED.swayAngle) * Math.sin(ph) + tx[i] * maxTilt * hs) * DEG
                const rx = (PITCH[i % 4] * num(adv.pitch, DEFAULT_ADVANCED.pitch) * front + ty[i] * maxTilt * hs) * DEG
                const rz = (LEAN[i % 4] * num(adv.lean, DEFAULT_ADVANCED.lean) + sway * num(adv.swayRoll, DEFAULT_ADVANCED.swayRoll) * Math.cos(ph)) * DEG
                const py = wordYw + LIFT[i % 4] * letterH + sway * (num(adv.swayLift, DEFAULT_ADVANCED.swayLift) / 100) * 2 * Math.sin(ph + 1.2)
                const pz = DEPTHZ[i % 4] * letterH + 0.1 * letterH * hm
                const s = Math.max(0.2, (1 + swell0 * hv[i]) * (1 - press * pr[i]))

                // Placement Tilt: the whole word leans about its own centre line
                rotation(rx, ry, rz, Rm, 0)
                const o = i * 9
                for (let c = 0; c < 3; c++) {
                    invData[o + c] = Rm[c]
                    invData[o + 3 + c] = ctl * Rm[3 + c] - stl * Rm[6 + c]
                    invData[o + 6 + c] = stl * Rm[3 + c] + ctl * Rm[6 + c]
                }
                const ly = py - wordYw
                posData[i * 4] = px
                posData[i * 4 + 1] = wordYw + ctl * ly - stl * pz
                posData[i * 4 + 2] = stl * ly + ctl * pz
                posData[i * 4 + 3] = s
                const bx0 = b0 * cellW - 0.01,
                    by0 = b1 * cellW - 0.01
                const bx1 = b2 * cellW + 0.01,
                    by1 = b3 * cellW + 0.01
                boxData[i * 4] = bx0
                boxData[i * 4 + 1] = by0
                boxData[i * 4 + 2] = bx1
                boxData[i * 4 + 3] = by1
                const bev = ((num(adv.bevel, DEFAULT_ADVANCED.bevel) + (num(adv.hoverBevel, DEFAULT_ADVANCED.hoverBevel) - num(adv.bevel, DEFAULT_ADVANCED.bevel)) * hm) / 100) * letterH
                matData[i * 4] = hv[i]
                matData[i * 4 + 1] = clamp(bev, 0.002, hd * 0.95)
                matData[i * 4 + 2] = hd
                matData[i * 4 + 3] = i

                // projected box (CSS px) for the pointer lean and the scissor
                let x0 = Infinity,
                    y0 = Infinity,
                    x1 = -Infinity,
                    y1 = -Infinity
                const R = invData
                const wxC = posData[i * 4],
                    wyC = posData[i * 4 + 1],
                    wzC = posData[i * 4 + 2]
                for (let c = 0; c < 8; c++) {
                    const lx = (c & 1 ? bx1 : bx0) * s
                    const lyy = (c & 2 ? by1 : by0) * s
                    const lz = (c & 4 ? hd : -hd) * s
                    const wx = R[o] * lx + R[o + 1] * lyy + R[o + 2] * lz + wxC
                    const wy = R[o + 3] * lx + R[o + 4] * lyy + R[o + 5] * lz + wyC
                    const wz = R[o + 6] * lx + R[o + 7] * lyy + R[o + 8] * lz + wzC
                    const dz = camZ - wz
                    if (dz < 0.05) behind = true
                    const k = camZ / Math.max(0.05, dz)
                    const ux = wx * k,
                        uy = wy * k
                    const X = cx + (ux * ca + uy * sa) * half
                    const Y = cy - (-ux * sa + uy * ca) * half
                    if (X < x0) x0 = X
                    if (X > x1) x1 = X
                    if (Y < y0) y0 = Y
                    if (Y > y1) y1 = Y
                }
                const q = i * 6
                scr[q] = x0
                scr[q + 1] = y0
                scr[q + 2] = x1
                scr[q + 3] = y1
                const kc = camZ / Math.max(0.05, camZ - wzC)
                scr[q + 4] = cx + (wxC * kc * ca + wyC * kc * sa) * half
                scr[q + 5] = cy - (-wxC * kc * sa + wyC * kc * ca) * half
                sx0 = Math.min(sx0, x0 - glowMargin)
                sy0 = Math.min(sy0, y0 - glowMargin)
                sx1 = Math.max(sx1, x1 + glowMargin)
                sy1 = Math.max(sy1, y1 + glowMargin)
            }
            initialized = n > 0
            shownCount = n
            view.S = S
            view.cx = cx
            view.cy = cy
            view.ca = ca
            view.sa = sa
            view.camZ = camZ
            view.letterH = letterH
            view.cellW = cellW
            scissor.full = behind
            scissor.x0 = sx0
            scissor.y0 = sy0
            scissor.x1 = sx1
            scissor.y1 = sy1
            return moving
        }

        const letData = new Float32Array(6 * 4 * MAX_LETTERS)
        const order = new Int32Array(MAX_LETTERS)
        let glowW = 0,
            glowH = 0
        type Uni = ReturnType<typeof uniformsOf>
        const setCommon = (U: Uni, adv: LilacJellyAdvanced, unit: number, n: number, cells: number) => {
            U.u2("uCenter", view.cx * kPx, (cssH - view.cy) * kPx)
            U.u2("uRoll", view.ca, view.sa)
            U.u1("uUnit", unit)
            U.u1("uCamZ", view.camZ)
            U.i1("uCount", n)
            U.u1("uCells", cells)
            U.u1("uCellWorld", view.cellW)
            U.u3("uGlowRest", parseColor(adv.glowRest, DEFAULT_ADVANCED.glowRest))
            U.u3("uGlowHover", parseColor(adv.glowHover, DEFAULT_ADVANCED.glowHover))
            U.u4(
                "uGlow",
                clamp(num(adv.glowRestOpacity, DEFAULT_ADVANCED.glowRestOpacity), 0, 100) / 100,
                clamp(num(adv.glowHoverOpacity, DEFAULT_ADVANCED.glowHoverOpacity), 0, 100) / 100,
                (Math.max(1, num(adv.glowBlur, DEFAULT_ADVANCED.glowBlur)) * 2) / REF_PX,
                (num(adv.glowOffset, DEFAULT_ADVANCED.glowOffset) * 2) / REF_PX
            )
            U.u1("uGlowSpread", (Math.max(0, num(adv.glowSpread, DEFAULT_ADVANCED.glowSpread)) * 2) / REF_PX)
        }

        const draw = () => {
            if (!gl || !progMain || !progGlow || !tex || !letTex || !glowTex || !glowFbo || !vao || lost) return
            const p = liveRef.current
            const adv = p.advanced
            const W = canvas.width,
                H = canvas.height
            gl.disable(gl.SCISSOR_TEST)
            gl.disable(gl.BLEND)
            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            gl.viewport(0, 0, W, H)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)
            const n = count
            if (!n || !atlas) return
            // only the box round the word and its glow is ever shaded
            let x0 = 0,
                y0 = 0,
                x1 = W,
                y1 = H
            if (!scissor.full) {
                x0 = clamp(Math.floor(scissor.x0 * kPx), 0, W)
                x1 = clamp(Math.ceil(scissor.x1 * kPx), 0, W)
                y0 = clamp(Math.floor((cssH - scissor.y1) * kPx), 0, H)
                y1 = clamp(Math.ceil((cssH - scissor.y0) * kPx), 0, H)
            }
            if (x1 <= x0 || y1 <= y0) return
            let query: WebGLQuery | null = null
            if (timerExt && pending.length < 4) {
                query = freeQueries.pop() || gl.createQuery()
                if (query) gl.beginQuery(timerExt.TIME_ELAPSED_EXT, query)
            }

            // the per-letter table: rows of R, position + scale, box, material; nearest
            // letter first, so a letter hidden behind one already hit is never marched
            for (let i = 0; i < n; i++) order[i] = i
            order.subarray(0, n).sort((a, b) => posData[b * 4 + 2] - posData[a * 4 + 2])
            for (let k = 0; k < n; k++) {
                const i = order[k]
                const o = k * 24
                for (let r = 0; r < 3; r++) {
                    letData[o + r * 4] = invData[i * 9 + r * 3]
                    letData[o + r * 4 + 1] = invData[i * 9 + r * 3 + 1]
                    letData[o + r * 4 + 2] = invData[i * 9 + r * 3 + 2]
                }
                for (let c = 0; c < 4; c++) {
                    letData[o + 12 + c] = posData[i * 4 + c]
                    letData[o + 16 + c] = boxData[i * 4 + c]
                    letData[o + 20 + c] = matData[i * 4 + c]
                }
            }
            gl.bindVertexArray(vao)
            gl.activeTexture(gl.TEXTURE1)
            gl.bindTexture(gl.TEXTURE_2D, letTex)
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 6, n, gl.RGBA, gl.FLOAT, letData)
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D, tex)

            const unit = view.S * 0.5 * kPx
            const cells = Math.max(1, atlas.n)

            // glow, at a fraction of the resolution its blur allows (up to a quarter)
            const blurDev = ((Math.max(1, num(adv.glowBlur, DEFAULT_ADVANCED.glowBlur)) * view.S) / REF_PX) * kPx
            const gs = clamp(Math.floor(blurDev / 6), 1, 4)
            const gw = Math.ceil(W / gs),
                gh = Math.ceil(H / gs)
            gl.activeTexture(gl.TEXTURE2)
            gl.bindTexture(gl.TEXTURE_2D, glowTex)
            if (gw !== glowW || gh !== glowH) {
                glowW = gw
                glowH = gh
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gw, gh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
            }
            gl.activeTexture(gl.TEXTURE0)
            gl.bindFramebuffer(gl.FRAMEBUFFER, glowFbo)
            gl.viewport(0, 0, gw, gh)
            gl.clear(gl.COLOR_BUFFER_BIT)
            if (num(adv.glowRestOpacity, DEFAULT_ADVANCED.glowRestOpacity) > 0 || num(adv.glowHoverOpacity, DEFAULT_ADVANCED.glowHoverOpacity) > 0) {
                const gx0 = Math.floor(x0 / gs),
                    gy0 = Math.floor(y0 / gs)
                gl.enable(gl.SCISSOR_TEST)
                gl.scissor(gx0, gy0, Math.ceil(x1 / gs) - gx0, Math.ceil(y1 / gs) - gy0)
                gl.useProgram(progGlow)
                setCommon(UG, adv, unit, n, cells)
                UG.u1("uGlowScale", gs)
                gl.drawArrays(gl.TRIANGLES, 0, 3)
            }

            // the letters, over the glow
            gl.bindFramebuffer(gl.FRAMEBUFFER, null)
            gl.viewport(0, 0, W, H)
            gl.enable(gl.SCISSOR_TEST)
            gl.scissor(x0, y0, x1 - x0, y1 - y0)
            gl.useProgram(progMain)
            setCommon(UM, adv, unit, n, cells)
            UM.u1("uPixK", 1 / (view.camZ * unit))
            UM.u2("uGlowRes", gw * gs, gh * gs)
            UM.u1("uLetterH", view.letterH)
            UM.u3("uRest", parseColor(p.restColor, DEFAULTS.restColor))
            UM.u3("uHoverCol", parseColor(p.hoverColor, DEFAULTS.hoverColor))
            UM.u3("uRim", parseColor(adv.rimColor, DEFAULT_ADVANCED.rimColor))
            UM.u3("uSky", parseColor(adv.studioTop, DEFAULT_ADVANCED.studioTop))
            UM.u3("uFloor", parseColor(adv.studioFloor, DEFAULT_ADVANCED.studioFloor))
            // key light: from Key Angle round the picture (0° right, 90° above), Off-Axis from the lens
            const ka = num(adv.keyAngle, DEFAULT_ADVANCED.keyAngle) * DEG
            const ko = clamp(num(adv.keyOffAxis, DEFAULT_ADVANCED.keyOffAxis), 0, 85) * DEG
            const kx = Math.cos(ka) * Math.sin(ko),
                ky = Math.sin(ka) * Math.sin(ko),
                kz = Math.cos(ko)
            KEY[0] = kx
            KEY[1] = ky
            KEY[2] = kz
            UM.u3("uKey", KEY)
            // fill opposite the key, lower and wider
            const fl = Math.hypot(-kx * 0.9, -ky * 0.6 - 0.2, 0.5)
            FILL[0] = (-kx * 0.9) / fl
            FILL[1] = (-ky * 0.6 - 0.2) / fl
            FILL[2] = 0.5 / fl
            UM.u3("uFill", FILL)
            UM.u4(
                "uLight",
                clamp(num(adv.keyLight, DEFAULT_ADVANCED.keyLight), 0, 150) / 100,
                clamp(num(adv.ambient, DEFAULT_ADVANCED.ambient), 0, 100) / 100,
                clamp(num(adv.gloss, DEFAULT_ADVANCED.gloss), 0, 100) / 100,
                clamp(num(adv.sss, DEFAULT_ADVANCED.sss), 0, 100) / 100
            )
            UM.u4(
                "uSatin",
                clamp(num(adv.shade, DEFAULT_ADVANCED.shade), 0, 100) / 100,
                clamp(num(adv.faceGradient, DEFAULT_ADVANCED.faceGradient), 0, 100) / 100,
                clamp(num(adv.satinGloss, DEFAULT_ADVANCED.satinGloss), 0, 100) / 100,
                clamp(num(adv.sheen, DEFAULT_ADVANCED.sheen), 0, 100) / 100
            )
            UM.u4(
                "uSurf",
                clamp(num(adv.edgeLight, DEFAULT_ADVANCED.edgeLight), 0, 100) / 100,
                clamp(num(adv.occlusion, DEFAULT_ADVANCED.occlusion), 0, 100) / 100,
                (clamp(num(adv.fillLight, DEFAULT_ADVANCED.fillLight), 0, 100) / 100) * 2,
                0
            )
            UM.u4(
                "uJelly",
                clamp(num(adv.absorption, DEFAULT_ADVANCED.absorption), 0, 100) / 100,
                (clamp(num(adv.refraction, DEFAULT_ADVANCED.refraction), 0, 100) / 100) * 0.9,
                clamp(num(adv.reflection, DEFAULT_ADVANCED.reflection), 0, 100) / 100,
                0
            )
            gl.drawArrays(gl.TRIANGLES, 0, 3)
            if (query && timerExt) {
                gl.endQuery(timerExt.TIME_ELAPSED_EXT)
                pending.push(query)
            }
        }
        const KEY = [0, 0, 1]
        const FILL = [0, 0, 1]

        function loop(now: number) {
            scheduled = false
            if (disposed) return
            if (!visible || document.hidden) {
                due = 0
                lastDraw = 0
                lastTick = 0
                return
            }
            // the display's own cadence: the floor of the tick gaps (Framer's canvas often ticks at 30 Hz)
            if (lastTick) cadence = Math.min(Math.min(100, now - lastTick), cadence + 0.2)
            lastTick = now
            // 60 fps while anything springs or the pointer moves, 30 for the slow idle sway
            const interval = busy ? 1000 / 60 : 1000 / 30
            if (due && now < due - 3 && !dirty) {
                wake(false)
                return
            }
            due = due && now - due < interval ? due + interval : now + interval
            const dt = lastDraw ? Math.min((now - lastDraw) / 1000, 1 / 15) : 0
            if (lastDraw && gl) {
                drawEma += (now - lastDraw - drawEma) * 0.1
                // Resolution budget: the GPU's own time against the frame it has, or,
                // without a timer, the draw gaps against what the display can tick.
                if (++drawn > 30) {
                    pollGpu()
                    let over: boolean
                    let under: boolean
                    if (timerExt && gpuEma >= 0) {
                        over = gpuEma > interval * 0.9
                        under = gpuEma < interval * 0.45
                    } else {
                        const expect = Math.max(1, Math.ceil(interval / cadence - 0.05)) * cadence
                        over = drawEma > expect * 1.45
                        under = drawEma < expect * 1.15
                    }
                    slow = over ? slow + 1 : 0
                    fast = under ? fast + 1 : 0
                    if (slow > 20 && quality > 0.6) {
                        quality = Math.max(0.6, quality * 0.88)
                        slow = 0
                        applySize()
                    } else if (fast > 60 && quality < 1) {
                        quality = Math.min(1, quality * 1.08)
                        fast = 0
                        applySize()
                    }
                }
            } else drawn++
            lastDraw = now
            dirty = false

            busy = step(dt)
            draw()

            const p = liveRef.current
            const adv = p.advanced
            const sp = num(p.speed, DEFAULTS.speed) > 0 && !reduced
            const swaying =
                sp && (num(adv.swayAngle, DEFAULT_ADVANCED.swayAngle) > 0 || num(adv.swayRoll, DEFAULT_ADVANCED.swayRoll) > 0 || num(adv.swayLift, DEFAULT_ADVANCED.swayLift) > 0)
            const sweeping = sp && !!p.autoSweep && !(ptr.over && num(adv.hover, DEFAULT_ADVANCED.hover) > 0)
            if (gl && (busy || swaying || sweeping)) wake(false)
            else {
                // Settled. A still frame is drawn once, so draw it at full resolution,
                // and forget the frame clock so the next wake is not read as a slow frame.
                lastDraw = 0
                lastTick = 0
                due = 0
                if (quality < 1 && gl) {
                    quality = 1
                    applySize()
                    wake(true)
                }
            }
        }

        const ro = new ResizeObserver((es) => {
            const r = es[es.length - 1].contentRect
            if (!r.width || !r.height) return
            cssW = r.width
            cssH = r.height
            if (gl) {
                applySize()
                // resizing wipes the buffer: lay out and redraw now, before the browser paints it blank
                if (!lost) {
                    step(0)
                    draw()
                }
            }
            wake(true)
        })
        ro.observe(root)

        wake(true)

        return () => {
            disposed = true
            wakeRef.current = () => {}
            cancelAnimationFrame(raf)
            clearTimeout(refine)
            ro.disconnect()
            io?.disconnect()
            root.removeEventListener("pointerenter", onMove)
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerdown", onDown)
            root.removeEventListener("pointerleave", onLeave)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
            window.removeEventListener("scroll", onScroll, { capture: true })
            mq?.removeEventListener?.("change", onMq)
            fontsApi?.removeEventListener?.("loadingdone", onFonts)
            document.removeEventListener("visibilitychange", onVis)
            canvas.removeEventListener("webglcontextlost", onLost)
            canvas.removeEventListener("webglcontextrestored", onRestored)
            if (!gl || lost || gl.isContextLost()) return
            for (const q of [...pending, ...freeQueries]) gl.deleteQuery(q)
            for (const t of [tex, letTex, glowTex]) if (t) gl.deleteTexture(t)
            if (glowFbo) gl.deleteFramebuffer(glowFbo)
            if (buf) gl.deleteBuffer(buf)
            if (vao) gl.deleteVertexArray(vao)
            shaders.forEach((sh) => gl?.deleteShader(sh))
            if (progMain) gl.deleteProgram(progMain)
            if (progGlow) gl.deleteProgram(progGlow)
        }
    }, [generation])

    const vig = clamp(num(advanced.vignette, 0), 0, 100) / 100
    const grain = clamp(num(advanced.grain, 0), 0, 100) / 100

    return (
        <div
            ref={rootRef}
            role="img"
            aria-label={typeof text === "string" ? text : undefined}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                // only used when the parent leaves the height open; a sized frame is filled exactly
                aspectRatio: `${REF_W} / ${REF_H}`,
                touchAction: "pan-y",
                ...style,
                overflow: "hidden",
                background,
            }}
        >
            <canvas
                ref={canvasRef}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", pointerEvents: "none" }}
            />
            {vig > 0 ? (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        pointerEvents: "none",
                        background: `radial-gradient(closest-corner at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,${(vig * 0.6).toFixed(3)}) 115%)`,
                    }}
                />
            ) : null}
            {grain > 0 && grainUrl ? (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        pointerEvents: "none",
                        backgroundImage: `url(${grainUrl})`,
                        backgroundSize: "128px 128px",
                        mixBlendMode: "overlay",
                        opacity: grain * 0.5,
                    }}
                />
            ) : null}
        </div>
    )
}

// ─── Property controls ─────────────────────────────────────────────────────

