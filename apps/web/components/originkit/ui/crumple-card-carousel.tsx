/* eslint-disable */
// @ts-nocheck
// Delivered by Originkit · stack: nextjs · styling: tailwind
// Set these props to match the Originkit preview:
//   advanced={{"ink":"#000000","glow":8,"teal":"#0F2A2E","grain":0,"paper":"#F4F4F4","pitch":87,"reach":65,"shard":"#3FC9C9","easeIn":100,"orange":"#FF5F0F","shadow":40,"stepMs":1500,"tumble":360,"ambient":50,"easeOut":100,"offsetY":0,"priceBg":"#1C0029","wrinkle":72,"ballSize":38,"edgeLead":44,"idleSpin":35,"priceInk":"#CDB8F0","segments":11,"springHz":22,"vignette":0,"cardAspect":97,"lightAngle":267,"creaseScale":23}}
"use client";

const RenderTarget = {
  current: () => "preview",
  hasRestrictions: () => false,
  canvas: "canvas",
  export: "export",
  preview: "preview",
  thumbnail: "thumbnail",
};

import * as React from "react"
import { useEffect, useRef } from "react"
import * as THREE from "three"

/** Tuning values. Stripped at publish; the tuned values are baked in here. */
const ADVANCED_DEFAULTS = {
    stepMs: 1500,
    easeIn: 100,
    easeOut: 100,
    reach: 65,
    springHz: 22,
    pitch: 87,
    offsetY: 0,
    ballSize: 38,
    edgeLead: 44,
    wrinkle: 72,
    creaseScale: 23,
    segments: 11,
    tumble: 360,
    idleSpin: 35,
    lightAngle: 267,
    ambient: 50,
    paper: "#F4F4F4",
    ink: "#000000",
    orange: "#FF5F0F",
    priceBg: "#1C0029",
    priceInk: "#CDB8F0",
    teal: "#0F2A2E",
    shard: "#3FC9C9",
    glow: 8,
    shadow: 40,
    hover: 50,
    tilt: 0,
    scrollSens: 50,
    grain: 0,
    vignette: 0,
}

// ── moved controls (builder) ──
/**
 * Controls moved in the builder: into Advanced, out of it, or into groups of
 * their own. The code reads each one where it was first written, so the props
 * are put back in that shape before anything reads them.
 */
const MOVED_CONTROLS: { into: Record<string, string>; out: Record<string, string> } = {"into":{"tilt":"advanced","scrollSens":"advanced"},"out":{"hover":"advanced"}}
const GROUP_FALLBACKS: Record<string, any> = { advanced: ADVANCED_DEFAULTS }
function withMovedControls(props: any): any {
    const out = { ...props }
    for (const [k, g] of Object.entries(MOVED_CONTROLS.into)) out[k] = props?.[g]?.[k] ?? GROUP_FALLBACKS[g]?.[k]
    for (const [k, g] of Object.entries(MOVED_CONTROLS.out)) {
        if (out[k] !== undefined) out[g] = { ...(out[g] ?? {}), [k]: out[k] }
    }
    return out
}
// ── /moved controls ──

const START_INDEX = 1
const TEX_W = 1024

// card faces shown while the Images list is empty
const DEFAULT_IMAGES = [
    "https://images.unsplash.com/photo-1611938766054-6b4f25b06f2e?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1771926011294-aa3f3c08e89b?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1653656120465-ae4eaa59ed33?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1684255403360-70cf261e0689?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1675108278067-41ebf3e5edcd?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1684607776189-24a70a10a804?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1622023585351-06eebdec74b2?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1613698809174-93715bc96879?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1744840875266-a68f253017f6?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
    "https://images.unsplash.com/photo-1631563129221-6e4a469f22d3?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
]

// ── colour helpers ──
function parseRgb(input: any, fallback: number[]): number[] {
    if (typeof input !== "string") return fallback
    const s = input.trim()
    if (s[0] === "#") {
        let h = s.slice(1)
        if (h.length === 3 || h.length === 4)
            h = h
                .slice(0, 3)
                .split("")
                .map((ch) => ch + ch)
                .join("")
        if (h.length < 6) return fallback
        const n = parseInt(h.slice(0, 6), 16)
        if (isNaN(n)) return fallback
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    const m = s.match(/[\d.]+/g)
    if (!m || m.length < 3) return fallback
    return [Number(m[0]), Number(m[1]), Number(m[2])]
}

function mulberry(seed: number) {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6d2b79f5) >>> 0
        let t = a
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

function hash1(i: number) {
    const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453
    return x - Math.floor(x)
}

function bezierEase(x1: number, x2: number, x: number) {
    if (x <= 0) return 0
    if (x >= 1) return 1
    const bx = (t: number) => 3 * (1 - t) * (1 - t) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t
    const by = (t: number) => 3 * (1 - t) * t * t + t * t * t
    let lo = 0
    let hi = 1
    let t = x
    for (let k = 0; k < 26; k++) {
        t = (lo + hi) / 2
        if (bx(t) < x) lo = t
        else hi = t
    }
    return by(t)
}

function smooth(e0: number, e1: number, x: number) {
    const t = Math.min(1, Math.max(0, (x - e0) / Math.max(1e-4, e1 - e0)))
    return t * t * (3 - 2 * t)
}

// ── built-in card art ──
type Art = {
    paper: string
    ink: string
    orange: string
    priceBg: string
    priceInk: string
    teal: string
    shard: string
}

function drawTeal(ctx: CanvasRenderingContext2D, W: number, H: number, c: Art) {
    const rnd = mulberry(11)
    ctx.fillStyle = c.teal
    ctx.fillRect(0, 0, W, H)
    for (let k = 0; k < 110; k++) {
        const x = rnd() * W
        const y = rnd() * H
        const s = 10 + rnd() * 38
        const dark = rnd() < 0.3
        ctx.globalAlpha = dark ? 0.6 : 0.55 + rnd() * 0.45
        ctx.fillStyle = dark ? "#1C3A3E" : c.shard
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + (rnd() - 0.5) * s * 2, y + (rnd() - 0.2) * s)
        ctx.lineTo(x + (rnd() - 0.5) * s, y - rnd() * s * 1.4)
        ctx.closePath()
        ctx.fill()
    }
    ctx.globalAlpha = 1
}

function drawDope(ctx: CanvasRenderingContext2D, W: number, H: number, c: Art) {
    ctx.fillStyle = c.paper
    ctx.fillRect(0, 0, W, H)
    ctx.save()
    ctx.translate(W * 0.52, H * 0.5)
    ctx.rotate(-Math.PI / 2)
    const fs = W * 0.46
    ctx.font = `900 ${fs}px Impact, "Anton", "Bebas Neue", "Oswald", "Arial Narrow", sans-serif`
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    const m = Math.max(1, ctx.measureText("DOPE").width)
    ctx.scale((H * 0.72) / m, 1)
    ctx.fillStyle = c.ink
    ctx.fillText("DOPE", 0, fs * 0.04)
    ctx.restore()
}

function drawFace(ctx: CanvasRenderingContext2D, W: number, H: number, c: Art) {
    const rnd = mulberry(23)
    ctx.fillStyle = c.orange
    ctx.fillRect(0, 0, W, H)
    const hl = ctx.createRadialGradient(W * 0.85, H * 0.1, 0, W * 0.85, H * 0.1, W * 0.9)
    hl.addColorStop(0, "rgba(255,255,255,0.14)")
    hl.addColorStop(1, "rgba(255,255,255,0)")
    ctx.fillStyle = hl
    ctx.fillRect(0, 0, W, H)
    const skin = "#1A1418"
    const hair = "#120E10"
    // shoulders
    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.moveTo(W * 0.18, H)
    ctx.bezierCurveTo(W * 0.24, H * 0.83, W * 0.44, H * 0.75, W * 0.58, H * 0.73)
    ctx.bezierCurveTo(W * 0.8, H * 0.71, W * 0.95, H * 0.78, W, H * 0.8)
    ctx.lineTo(W, H)
    ctx.closePath()
    ctx.fill()
    ctx.fillRect(W * 0.44, H * 0.56, W * 0.2, H * 0.2)
    // hair mass
    ctx.fillStyle = hair
    ctx.beginPath()
    ctx.ellipse(W * 0.5, H * 0.33, W * 0.3, H * 0.17, 0, 0, Math.PI * 2)
    ctx.fill()
    for (let k = 0; k < 30; k++) {
        const a = Math.PI * (0.85 + (k / 29) * 1.3)
        const r = W * (0.055 + rnd() * 0.02)
        ctx.beginPath()
        ctx.arc(W * 0.5 + Math.cos(a) * W * 0.3, H * 0.34 + Math.sin(a) * H * 0.18, r, 0, Math.PI * 2)
        ctx.fill()
    }
    // head
    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.ellipse(W * 0.53, H * 0.51, W * 0.16, H * 0.16, 0, 0, Math.PI * 2)
    ctx.fill()
    const rim = ctx.createRadialGradient(W * 0.64, H * 0.55, 0, W * 0.64, H * 0.55, W * 0.16)
    rim.addColorStop(0, "rgba(108,77,91,0.55)")
    rim.addColorStop(1, "rgba(108,77,91,0)")
    ctx.fillStyle = rim
    ctx.beginPath()
    ctx.ellipse(W * 0.53, H * 0.51, W * 0.16, H * 0.16, 0, 0, Math.PI * 2)
    ctx.fill()
    // stipple on the dark areas only
    const img = ctx.getImageData(0, 0, W, H).data
    ctx.fillStyle = "rgba(255,255,255,0.32)"
    for (let k = 0; k < 14000; k++) {
        const x = Math.floor(rnd() * W)
        const y = Math.floor(rnd() * H)
        const o = (y * W + x) * 4
        if (img[o] + img[o + 1] + img[o + 2] < 150) ctx.fillRect(x, y, 1.4, 1.4)
    }
    // nose and mouth
    ctx.fillStyle = "#0A0809"
    ctx.beginPath()
    ctx.moveTo(W * 0.51, H * 0.48)
    ctx.quadraticCurveTo(W * 0.47, H * 0.55, W * 0.49, H * 0.565)
    ctx.lineTo(W * 0.56, H * 0.565)
    ctx.quadraticCurveTo(W * 0.56, H * 0.52, W * 0.54, H * 0.48)
    ctx.fill()
    ctx.strokeStyle = "#432C39"
    ctx.lineWidth = W * 0.008
    ctx.beginPath()
    ctx.moveTo(W * 0.545, H * 0.49)
    ctx.lineTo(W * 0.555, H * 0.555)
    ctx.stroke()
    ctx.fillStyle = "#2A1D24"
    ctx.beginPath()
    ctx.ellipse(W * 0.53, H * 0.605, W * 0.06, H * 0.024, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = "#6C4D5B"
    ctx.beginPath()
    ctx.moveTo(W * 0.48, H * 0.6)
    ctx.quadraticCurveTo(W * 0.53, H * 0.615, W * 0.58, H * 0.6)
    ctx.stroke()
    // glasses
    const gy = H * 0.465
    const lens = W * 0.058
    for (const gx of [W * 0.45, W * 0.61]) {
        ctx.fillStyle = "#D9C7B0"
        ctx.beginPath()
        ctx.ellipse(gx, gy + lens * 0.15, lens * 0.7, lens * 0.4, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = "#050405"
        ctx.beginPath()
        ctx.arc(gx - lens * 0.3, gy - lens * 0.05, lens * 0.32, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = "rgba(242,178,28,0.15)"
        ctx.beginPath()
        ctx.arc(gx, gy, lens, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.strokeStyle = "#F2B21C"
    ctx.lineWidth = W * 0.016
    for (const gx of [W * 0.45, W * 0.61]) {
        ctx.beginPath()
        ctx.arc(gx, gy, lens, 0, Math.PI * 2)
        ctx.stroke()
    }
    ctx.beginPath()
    ctx.moveTo(W * 0.45 + lens, gy)
    ctx.quadraticCurveTo(W * 0.53, gy - lens * 0.4, W * 0.61 - lens, gy)
    ctx.moveTo(W * 0.45 - lens, gy)
    ctx.lineTo(W * 0.37, gy - lens * 0.2)
    ctx.moveTo(W * 0.61 + lens, gy)
    ctx.lineTo(W * 0.69, gy - lens * 0.2)
    ctx.stroke()
}

function drawPrices(ctx: CanvasRenderingContext2D, W: number, H: number, c: Art) {
    ctx.fillStyle = c.priceBg
    ctx.fillRect(0, 0, W, H)
    const vals = ["$430,000", "$441,100", "$452,200", "$463,300", "$474,400", "$486,600", "$490,000"]
    const sizes = vals.map((_, k) => W * (0.045 + k * 0.02))
    const total = sizes.reduce((a, s) => a + s * 1.12, 0)
    const fit = (H * 0.86) / total
    let y = H * 0.06
    ctx.textBaseline = "alphabetic"
    ctx.textAlign = "left"
    ctx.fillStyle = c.priceInk
    for (let k = 0; k < vals.length; k++) {
        const s = sizes[k]
        y += s * 1.12 * fit
        ctx.font = `300 ${s}px "Helvetica Neue", Helvetica, Arial, sans-serif`
        ctx.globalAlpha = 0.62 + (0.38 * k) / 6
        ctx.fillText(vals[k], W * 0.07, y)
    }
    ctx.globalAlpha = 1
}

function drawMascot(ctx: CanvasRenderingContext2D, W: number, H: number, c: Art) {
    ctx.fillStyle = c.paper
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = c.ink
    ctx.fillStyle = c.ink
    ctx.lineWidth = W * 0.01
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    const X = (u: number) => u * W
    const Y = (v: number) => v * H
    ctx.beginPath()
    ctx.ellipse(X(0.52), Y(0.27), W * 0.085, H * 0.075, -0.35, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(X(0.47), Y(0.255), W * 0.009, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(X(0.475), Y(0.272), W * 0.03, 0.25 * Math.PI, 0.85 * Math.PI)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(X(0.5), Y(0.34))
    ctx.lineTo(X(0.48), Y(0.4))
    ctx.moveTo(X(0.565), Y(0.335))
    ctx.lineTo(X(0.58), Y(0.4))
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(X(0.48), Y(0.4))
    ctx.bezierCurveTo(X(0.36), Y(0.43), X(0.32), Y(0.6), X(0.38), Y(0.66))
    ctx.lineTo(X(0.62), Y(0.66))
    ctx.bezierCurveTo(X(0.68), Y(0.6), X(0.66), Y(0.43), X(0.58), Y(0.4))
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(X(0.44), Y(0.43))
    ctx.bezierCurveTo(X(0.29), Y(0.47), X(0.29), Y(0.58), X(0.45), Y(0.56))
    ctx.moveTo(X(0.62), Y(0.43))
    ctx.bezierCurveTo(X(0.75), Y(0.48), X(0.73), Y(0.59), X(0.57), Y(0.57))
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(X(0.46), Y(0.556), W * 0.018, 0, Math.PI * 2)
    ctx.arc(X(0.56), Y(0.566), W * 0.018, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(X(0.43), Y(0.66))
    ctx.lineTo(X(0.43), Y(0.85))
    ctx.lineTo(X(0.35), Y(0.855))
    ctx.moveTo(X(0.57), Y(0.66))
    ctx.lineTo(X(0.57), Y(0.85))
    ctx.lineTo(X(0.49), Y(0.855))
    ctx.stroke()
}

function drawBlackWhite(ctx: CanvasRenderingContext2D, W: number, H: number) {
    const rnd = mulberry(57)
    ctx.fillStyle = "#111111"
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = "#ECECEC"
    for (let k = 0; k < 46; k++) {
        const x = rnd() * W
        const y = rnd() * H
        const s = 18 + rnd() * 60
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2 + rnd()
            ctx.lineTo(x + Math.cos(a) * s * (0.4 + rnd()), y + Math.sin(a) * s * (0.4 + rnd()))
        }
        ctx.closePath()
        ctx.fill()
    }
}

const BUILTIN_DRAW = [
    (ctx: CanvasRenderingContext2D, W: number, H: number, c: Art) => drawTeal(ctx, W, H, c),
    drawDope,
    drawFace,
    drawPrices,
    drawMascot,
    (ctx: CanvasRenderingContext2D, W: number, H: number) => drawBlackWhite(ctx, W, H),
]

// ── shaders ──
const NOISE = `
vec3 mod289(vec3 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0*floor(p*ns.z*ns.z);
  vec4 x_ = floor(j*ns.z);
  vec4 y_ = floor(j - 7.0*x_);
  vec4 x = x_*ns.x + ns.yyyy;
  vec4 y = y_*ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m*m;
  return 42.0*dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
float ridged(vec3 p){
  float s = 0.0; float a = 0.5; float f = 1.0;
  for (int o = 0; o < 3; o++) { float n = 1.0 - abs(snoise(p*f)); s += a*n*n; f *= 2.03; a *= 0.5; }
  return s / 0.875;
}
`

const VERT = `
uniform vec2 uSize;
uniform float uC;
uniform float uAmp;
uniform float uRadius;
uniform float uSeed;
uniform float uTilt;
uniform vec3 uAxis;
uniform float uSpin;
uniform float uEdgeLead;
uniform float uFreq;
uniform float uWrinkle;
uniform vec2 uRot;
uniform float uBall;
varying vec2 vUv;
varying vec3 vPos;
${NOISE}
mat3 axisRot(vec3 a, float g){
  float s = sin(g); float c = cos(g); float t = 1.0 - c;
  return mat3(t*a.x*a.x + c, t*a.x*a.y + s*a.z, t*a.x*a.z - s*a.y,
              t*a.x*a.y - s*a.z, t*a.y*a.y + c, t*a.y*a.z + s*a.x,
              t*a.x*a.z + s*a.y, t*a.y*a.z - s*a.x, t*a.z*a.z + c);
}
void main(){
  vUv = uv;
  vec2 q = uv - 0.5;
  vec3 flatP = vec3(q * uSize, 0.0);
  float edge = max(abs(q.x), abs(q.y)) * 2.0;
  float lead = clamp(uEdgeLead, 0.0, 0.9);
  float cv = clamp((uC - (1.0 - edge) * lead) / (1.0 - lead), 0.0, 1.0);
  cv = cv * cv * (3.0 - 2.0 * cv);
  float asp = uSize.x / max(uSize.y, 1.0);
  // crumpled sheet: the whole card crushed in from its edges and creased all over,
  // still about card-sized so the print reads
  vec3 cq = vec3(q * vec2(asp, 1.0) * uFreq * 1.7, uSeed * 9.0);
  float crease = ridged(cq) - 0.55;
  float fine = ridged(cq * 2.4 + vec3(5.0)) - 0.55;
  vec2 warp = vec2(snoise(cq * 0.55 + vec3(3.1)), snoise(cq * 0.55 + vec3(7.7)));
  float shrink = 1.0 - 0.18 * cv * (0.5 + 0.5 * edge);
  vec3 sheetP = vec3(q * uSize * shrink + warp * 0.09 * uSize.y * cv,
                     (crease * 0.8 + fine * 0.4) * uAmp * uSize.y * 0.6 * cv);
  float w = sin(cv * 3.14159265) * uWrinkle;
  vec3 wq = vec3(q * 3.2, uSeed * 9.0);
  sheetP += w * vec3(snoise(wq) * 0.04 * uSize.y,
                     snoise(wq + vec3(17.0)) * 0.04 * uSize.y,
                     (ridged(wq * 1.4) - 0.55) * 0.2 * uSize.y);
  // further out the sheet balls up
  vec2 qn = vec2(q.x * 2.0 * asp, q.y * 2.0);
  float rr = length(qn) / length(vec2(asp, 1.0));
  float th = rr * 2.95;
  float ph = atan(qn.y, qn.x + 0.0001);
  vec3 dir = vec3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th));
  vec3 sp = dir * uFreq + vec3(uSeed * 7.13, uSeed * 3.71, uSeed * 5.17);
  float cr = ridged(sp) - 0.55;
  float lump = snoise(dir * 1.3 + vec3(uSeed * 11.0));
  vec3 ballP = dir * uRadius * (1.0 + uAmp * cr + 0.14 * lump);
  float bv = smoothstep(0.0, 1.0, clamp(uBall, 0.0, 1.0));
  vec3 p = mix(sheetP, ballP, bv);
  float tz = uTilt * (1.0 - clamp(uC, 0.0, 1.0));
  float cz = cos(tz); float sz = sin(tz);
  p.xy = mat2(cz, sz, -sz, cz) * p.xy;
  p = axisRot(uAxis, uSpin) * p;
  float ry = uRot.x; float rx = uRot.y;
  p = vec3(p.x * cos(ry) + p.z * sin(ry), p.y, -p.x * sin(ry) + p.z * cos(ry));
  p = vec3(p.x, p.y * cos(rx) - p.z * sin(rx), p.y * sin(rx) + p.z * cos(rx));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`

const FRAG = `
uniform sampler2D uMap;
uniform vec3 uPaper;
uniform vec3 uLight;
uniform float uAmbient;
uniform vec2 uSize;
uniform float uCorner;
varying vec2 vUv;
varying vec3 vPos;
void main(){
  // rounded corners, cut in the sheet's own (uv) space so they crumple with the paper
  float rc = min(uCorner, 0.5 * min(uSize.x, uSize.y));
  if (rc > 0.0) {
    vec2 bq = abs((vUv - 0.5) * uSize) - (0.5 * uSize - vec2(rc));
    float sd = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - rc;
    if (sd > 0.0) discard;
  }
  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
  if (n.z < 0.0) n = -n;
  vec3 L = normalize(uLight);
  vec3 base = gl_FrontFacing ? texture2D(uMap, vUv).rgb : uPaper;
  float lit = uAmbient + (1.0 - uAmbient) * max(dot(n, L), 0.0);
  float ref = uAmbient + (1.0 - uAmbient) * max(L.z, 0.0001);
  float shade = clamp(lit / max(ref, 0.0001), 0.0, 1.3);
  vec3 hv = normalize(L + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(n, hv), 0.0), 40.0) * 0.08;
  gl_FragColor = vec4(min(base * shade + vec3(spec), vec3(1.0)), 1.0);
}
`

const GRAIN_URL =
    "url(\"data:image/svg+xml;utf8," +
    encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>"
    ) +
    "\")"

/**
 * Crumple Card Carousel — a row (or column) of paper cards that steps along; the centre card
 * lies flat, its neighbours are crushed, creased sheets, and cards further out ball up.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
export default function CrumpleCardCarousel(props) {
    props = withMovedControls(props)
    const {
        images = [{"alt":"","src":"https://images.unsplash.com/photo-1611938766054-6b4f25b06f2e?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1771926011294-aa3f3c08e89b?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1653656120465-ae4eaa59ed33?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1684255403360-70cf261e0689?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1675108278067-41ebf3e5edcd?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1684607776189-24a70a10a804?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1622023585351-06eebdec74b2?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1613698809174-93715bc96879?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1744840875266-a68f253017f6?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0},{"image":{"alt":"","src":"https://images.unsplash.com/photo-1631563129221-6e4a469f22d3?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D"},"imageY":0}],
        imageY = 0,
        speed = 15,
        hold = 500,
        crumple = 100,
        tilt = 0,
        itemWidth = 507,
        itemHeight = 400,
        gap = -150,
        radius = 10,
        scrollSens = 50,
        dragSens = 100,
        direction = "horizontal",
        bounce = 0,
        background = "#000000",
        style,
    } = props
    const adv = { ...ADVANCED_DEFAULTS, ...(props.advanced ?? {}) }

    const rootRef = useRef<HTMLDivElement>(null)
    const mountRef = useRef<HTMLDivElement>(null)
    const shadowRef = useRef<HTMLDivElement>(null)
    const propsRef = useRef<any>(null)
    propsRef.current = {
        images,
        imageY,
        speed,
        hold,
        crumple,
        tilt,
        itemWidth,
        itemHeight,
        gap,
        radius,
        scrollSens,
        dragSens,
        direction,
        bounce,
        advanced: props.advanced,
    }

    useEffect(() => {
        const root = rootRef.current
        const mount = mountRef.current
        if (!root || !mount) return

        const target = RenderTarget.current()
        const isStatic = target === RenderTarget.thumbnail || target === RenderTarget.export
        const reduce =
            typeof window !== "undefined" &&
            !!window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        const frozen = isStatic || reduce

        const canvas = document.createElement("canvas")
        canvas.style.position = "absolute"
        canvas.style.inset = "0"
        canvas.style.width = "100%"
        canvas.style.height = "100%"
        canvas.style.display = "block"
        mount.appendChild(canvas)

        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true })
        renderer.setClearColor(0x000000, 0)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        const scene = new THREE.Scene()
        // deep range: every card gets its own depth layer (see the depth rank in the loop)
        const camera = new THREE.OrthographicCamera(-600, 600, 400, -400, 1, 120000)
        camera.position.set(0, 0, 60000)

        let w = Math.max(1, root.offsetWidth)
        let h = Math.max(1, root.offsetHeight)
        const resize = () => {
            w = Math.max(1, root.offsetWidth)
            h = Math.max(1, root.offsetHeight)
            renderer.setSize(w, h, false)
            camera.left = -w / 2
            camera.right = w / 2
            camera.top = h / 2
            camera.bottom = -h / 2
            camera.updateProjectionMatrix()
        }
        resize()
        const ro = new ResizeObserver(resize)
        ro.observe(root)

        // geometry (rebuilt when the segment count or aspect changes)
        let geo: any = null
        let geoSig = ""
        const ensureGeo = (seg: number, aspect: number) => {
            const sx = Math.max(4, Math.round(seg))
            const sy = Math.max(4, Math.round(sx / Math.max(0.2, aspect)))
            const sig = sx + "x" + sy
            if (sig === geoSig && geo) return
            const old = geo
            geo = new THREE.PlaneGeometry(1, 1, sx, sy)
            geoSig = sig
            for (const m of meshes) m.geometry = geo
            if (old) old.dispose()
        }

        const POOL = 8
        const meshes: any[] = []
        for (let k = 0; k < POOL; k++) {
            const mat = new THREE.ShaderMaterial({
                uniforms: {
                    uMap: { value: null },
                    uSize: { value: new THREE.Vector2(300, 380) },
                    uC: { value: 0 },
                    uAmp: { value: 0.3 },
                    uRadius: { value: 70 },
                    uSeed: { value: 0 },
                    uTilt: { value: 0 },
                    uAxis: { value: new THREE.Vector3(0, 1, 0) },
                    uSpin: { value: 0 },
                    uEdgeLead: { value: 0.35 },
                    uFreq: { value: 2.4 },
                    uWrinkle: { value: 0.6 },
                    uRot: { value: new THREE.Vector2(0, 0) },
                    uBall: { value: 0 },
                    uPaper: { value: new THREE.Vector3(0.95, 0.95, 0.95) },
                    uLight: { value: new THREE.Vector3(-0.4, 0.4, 0.82) },
                    uAmbient: { value: 0.5 },
                    uCorner: { value: 0 },
                },
                vertexShader: VERT,
                fragmentShader: FRAG,
                side: THREE.DoubleSide,
            })
            const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat)
            mesh.frustumCulled = false
            mesh.visible = false
            scene.add(mesh)
            meshes.push(mesh)
        }
        // replace the placeholder geometries
        for (const m of meshes) {
            const g = m.geometry
            m.geometry = null
            g.dispose()
        }
        geoSig = ""

        // built-in textures
        let builtins: any[] = []
        let builtinSig = ""
        const ensureBuiltins = (sig: string, art: Art, cw: number, ch: number) => {
            if (sig === builtinSig) return
            for (const t of builtins) t.dispose()
            builtins = BUILTIN_DRAW.map((draw) => {
                const c = document.createElement("canvas")
                c.width = cw
                c.height = ch
                const ctx = c.getContext("2d")
                if (ctx) draw(ctx, cw, ch, art)
                const tex = new THREE.CanvasTexture(c)
                tex.colorSpace = THREE.NoColorSpace
                tex.anisotropy = 4
                return tex
            })
            builtinSig = sig
        }

        // uploads, loaded once per src; one cropped face per src and Y offset
        const uploads = new Map<string, any>()
        const faceTex = new Map<string, { tex: any; sig: string }>()
        const uploadTex = (src: string, offY: number, sig: string, paper: string, cw: number, ch: number) => {
            let u = uploads.get(src)
            if (!u) {
                u = { ready: false, failed: false, img: null, tex: null, sig: "" }
                const img = new Image()
                img.crossOrigin = "anonymous"
                img.onload = () => {
                    u.img = img
                    u.ready = true
                }
                img.onerror = () => {
                    u.failed = true
                }
                img.src = src
                uploads.set(src, u)
            }
            if (!u.ready || u.failed) return null
            const key = src + "|" + offY
            let f = faceTex.get(key)
            if (!f) {
                f = { tex: null, sig: "" }
                faceTex.set(key, f)
            }
            if (f.sig !== sig) {
                const c = document.createElement("canvas")
                c.width = cw
                c.height = ch
                const ctx = c.getContext("2d")
                if (ctx) {
                    ctx.fillStyle = paper
                    ctx.fillRect(0, 0, cw, ch)
                    const iw = u.img.naturalWidth || Math.min(cw, ch)
                    const ih = u.img.naturalHeight || Math.min(cw, ch)
                    // cover: the photo fills the whole card, centred, overflow cropped. A Y offset
                    // (fraction of card height) slides it down (+) or up (-); the photo is scaled
                    // up just enough that the shifted photo still covers the card edge to edge
                    const oy = Math.max(-0.5, Math.min(0.5, offY / 100))
                    const s = Math.max(cw / iw, (ch * (1 + 2 * Math.abs(oy))) / ih)
                    const dw = iw * s
                    const dh = ih * s
                    try {
                        ctx.drawImage(u.img, (cw - dw) / 2, (ch - dh) / 2 + oy * ch, dw, dh)
                    } catch (e) {
                        u.failed = true
                    }
                }
                if (f.tex) f.tex.dispose()
                f.tex = new THREE.CanvasTexture(c)
                f.tex.colorSpace = THREE.NoColorSpace
                f.tex.anisotropy = 4
                f.sig = sig
            }
            return u.failed ? null : f.tex
        }

        // pointer
        const ptr = { x: 0, y: 0, tx: 0, ty: 0, over: 0, tOver: 0, down: 0, tDown: 0 }
        const onMove = (e: PointerEvent) => {
            ptr.tx = (e.offsetX / Math.max(1, w)) * 2 - 1
            ptr.ty = -((e.offsetY / Math.max(1, h)) * 2 - 1)
            ptr.tOver = 1
        }
        const onEnter = () => {
            ptr.tOver = 1
        }
        const onLeave = () => {
            ptr.tOver = 0
        }
        // manual scroll: wheel and drag move the deck, then it settles on a card
        let t = 0
        let last = -1
        let raf = 0
        let offsetTarget = 0
        // the shown deck position and its velocity (cards, cards/s), driven by a spring
        let disp = NaN
        let vel = 0
        // one physical body per card index: position along the deck (px) and velocity
        const bodies = new Map<number, { s: number; v: number }>()
        // last frame's card footprints along the deck (for click hit tests), deck goal and centre offset
        let hits: { i: number; s: number; ext: number }[] = []
        let lastGoal = START_INDEX
        let lastCy = 0
        let lastInput = -1e9
        let pitchPx = 1
        let autoStep = 0
        let autoFrac = 0
        let cycS = 1
        const drag = { on: false, id: -1, p0: 0, o0: 0, moved: false, ox: 0, oy: 0 }
        const horiz = () => propsRef.current?.direction === "horizontal"
        const sens = (key: string) => (frozen ? 0 : Math.max(0, Number(propsRef.current?.[key]) || 0) / 50)
        // grabbing mid-step finishes that step inside the offset, so the deck stops on a card
        const grab = () => {
            lastInput = performance.now()
            if (autoFrac > 0 && autoFrac < 1) {
                const jump = 1 - autoFrac
                t = (autoStep + 1) * cycS + 1e-6
                offsetTarget -= jump
                autoFrac = 0
            }
        }

        const onDown = (e: PointerEvent) => {
            ptr.tDown = 1
            if (sens("dragSens") <= 0) return
            grab()
            drag.on = true
            drag.id = e.pointerId
            drag.p0 = horiz() ? e.clientX : e.clientY
            drag.o0 = offsetTarget
            drag.moved = false
            drag.ox = e.offsetX
            drag.oy = e.offsetY
        }
        const onDragMove = (e: PointerEvent) => {
            if (!drag.on || e.pointerId !== drag.id) return
            lastInput = performance.now()
            const pos = horiz() ? e.clientX : e.clientY
            if (Math.abs(pos - drag.p0) > 6) drag.moved = true
            offsetTarget = drag.o0 - ((pos - drag.p0) / Math.max(1, pitchPx)) * sens("dragSens")
        }
        const onUp = () => {
            ptr.tDown = 0
            if (drag.on) {
                drag.on = false
                lastInput = performance.now()
                // a click (no drag) brings the clicked card to the centre; a click on empty
                // space either side steps one card that way
                if (!drag.moved) {
                    offsetTarget = drag.o0
                    const pos = horiz() ? drag.ox - w / 2 : drag.oy - h / 2 + lastCy
                    let hit: { i: number; s: number; ext: number } | null = null
                    for (const hb of hits) {
                        const dd = Math.abs(pos - hb.s)
                        if (dd <= hb.ext && (!hit || dd < Math.abs(pos - hit.s))) hit = hb
                    }
                    const delta = hit
                        ? hit.i - Math.round(lastGoal)
                        : Math.abs(pos) < pitchPx * 0.5
                          ? 0
                          : Math.sign(pos)
                    offsetTarget = Math.round(offsetTarget) + delta
                    return
                }
                // a flick carries on up to two cards before the spring pulls one into place
                offsetTarget += Math.max(-2, Math.min(2, vel * 0.12))
            }
        }
        const onWheel = (e: WheelEvent) => {
            const s = sens("scrollSens")
            if (s <= 0) return
            e.preventDefault()
            grab()
            const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? h : 1
            const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
            offsetTarget += delta * unit * 0.006 * s
        }
        root.addEventListener("pointermove", onMove)
        root.addEventListener("pointerenter", onEnter)
        root.addEventListener("pointerleave", onLeave)
        root.addEventListener("pointerdown", onDown)
        root.addEventListener("wheel", onWheel, { passive: false })
        window.addEventListener("pointermove", onDragMove)
        window.addEventListener("pointerup", onUp)
        window.addEventListener("pointercancel", onUp)

        const frame = (now: number) => {
            raf = requestAnimationFrame(frame)
            const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 1 / 20)
            last = now
            const p = propsRef.current
            const a = { ...ADVANCED_DEFAULTS, ...(p.advanced ?? {}) }

            // autoplay holds while the deck is scrolled or dragged, and for a moment after
            const busy = drag.on || now - lastInput < 1500
            const rate = frozen || busy ? 0 : Math.max(0, Number(p.speed) || 0) / 50
            t += dt * rate
            if (!drag.on && now - lastInput > 140) offsetTarget = Math.round(offsetTarget)

            const k = frozen ? 0 : Math.max(0, a.hover) / 50
            const ease = 1 - Math.exp(-dt * 6)
            ptr.x += (ptr.tx - ptr.x) * ease
            ptr.y += (ptr.ty - ptr.y) * ease
            ptr.over += (ptr.tOver - ptr.over) * ease
            ptr.down += (ptr.tDown - ptr.down) * (1 - Math.exp(-dt * 9))
            const pk = ptr.over * k

            // stepped scroll: hold, then one eased step
            const moveS = Math.max(0.05, a.stepMs / 1000)
            const holdS = Math.max(0, (Number(p.hold) || 0) / 1000)
            const cyc = moveS + holdS
            const step = Math.floor(t / cyc)
            const tc = t - step * cyc
            const prog = tc < holdS ? 0 : bezierEase(a.easeIn / 100, a.easeOut / 100, (tc - holdS) / moveS)
            autoStep = step
            autoFrac = prog
            cycS = cyc
            // the deck follows its goal on a spring: each card is pulled into place and
            // overshoots by Bounce; a drag follows the pointer directly
            const goal = START_INDEX + step + prog + offsetTarget
            lastGoal = goal
            if (Number.isNaN(disp) || frozen) {
                disp = goal
                vel = 0
            } else if (drag.on) {
                const prev = disp
                disp += (goal - disp) * (1 - Math.exp(-dt * 28))
                if (dt > 0) vel = (disp - prev) / dt
            } else if (dt > 0) {
                const om = Math.PI * 2 * Math.max(0.2, a.springHz / 10)
                const zeta = 1 - (Math.min(100, Math.max(0, Number(p.bounce) || 0)) / 100) * 0.85
                const sub = 4
                const hs = dt / sub
                for (let ss = 0; ss < sub; ss++) {
                    vel += (om * om * (goal - disp) - 2 * zeta * om * vel) * hs
                    disp += vel * hs
                }
            }
            const scroll = disp
            const horizontal = p.direction === "horizontal"

            // layout, composed for an 800 px tall stage
            const S = h / 800
            const cardH = Math.max(20, (Number(p.itemHeight) || 400) * S)
            const cardW = Math.max(20, (Number(p.itemWidth) || 388) * S)
            const aspect = cardW / cardH
            const pitch = ((horizontal ? cardW : cardH) * a.pitch) / 100
            pitchPx = pitch
            const cy = (-cardH * a.offsetY) / 100
            const ballR = (cardH * a.ballSize) / 200

            ensureGeo(a.segments, aspect)
            // card texture: long side TEX_W, short side follows the card's shape
            const tw = aspect >= 1 ? TEX_W : Math.max(16, Math.round(TEX_W * aspect))
            const ch = aspect >= 1 ? Math.max(16, Math.round(TEX_W / aspect)) : TEX_W
            const art: Art = {
                paper: a.paper,
                ink: a.ink,
                orange: a.orange,
                priceBg: a.priceBg,
                priceInk: a.priceInk,
                teal: a.teal,
                shard: a.shard,
            }
            const sig = [tw, ch, a.paper, a.ink, a.orange, a.priceBg, a.priceInk, a.teal, a.shard].join("|")
            ensureBuiltins(sig, art, tw, ch)

            const list = Array.isArray(p.images) ? p.images : []
            // items are { image, imageY }; plain images (strings or { src }) from older saves still work
            const picked: { src: string; y: number }[] = list
                .map((it: any) => {
                    const im = it && typeof it === "object" && "image" in it ? it.image : it
                    const src = typeof im === "string" ? im : im && im.src
                    return { src, y: (it && typeof it === "object" && Number(it.imageY)) || 0 }
                })
                .filter((f: any) => typeof f.src === "string" && f.src.length > 0)
            // no uploads: the default photo set; the built-in posters stand in while a photo loads
            const cardFaces = picked.length > 0 ? picked : DEFAULT_IMAGES.map((src) => ({ src, y: 0 }))
            const allY = Number(p.imageY) || 0
            const n = cardFaces.length > 0 ? cardFaces.length : builtins.length
            const texFor = (i: number) => {
                const idx = ((i % n) + n) % n
                if (cardFaces.length > 0) {
                    const face = cardFaces[idx]
                    const offY = Math.max(-50, Math.min(50, Math.round(allY + face.y)))
                    const tex = uploadTex(face.src, offY, tw + "x" + ch + "|" + a.paper, a.paper, tw, ch)
                    if (tex) return tex
                    return builtins[((i % builtins.length) + builtins.length) % builtins.length]
                }
                return builtins[idx]
            }

            const paperRgb = parseRgb(a.paper, [244, 244, 244])
            const la = (a.lightAngle * Math.PI) / 180
            const lx = Math.cos(la) * 0.55 + ptr.x * 0.45 * pk
            const ly = Math.sin(la) * 0.55 + ptr.y * 0.45 * pk
            const amp = (Math.max(0, p.crumple) / 100) * 0.55
            const reach = Math.max(0.05, a.reach / 100)
            const tiltRad = (-(Number(p.tilt) || 0) * Math.PI) / 180
            const base = Math.floor(scroll)
            let centreC = 1

            // physics: each card is a body sprung to its slot; bodies collide by their current
            // footprint, so a crushed neighbour is pushed aside instead of sliding through the
            // flat card, and a push carries its velocity on down the row
            const axisHalf = (horizontal ? cardW : cardH) / 2
            // Gap: the space kept between neighbouring cards (negative lets them overlap)
            const gapPx = (Number(p.gap) || 0) * S
            const cornerPx = ((Math.min(100, Math.max(0, Number(p.radius) || 0)) / 100) * Math.min(cardW, cardH)) / 2
            const bk = Math.PI * 2 * Math.max(0.2, a.springHz / 10) * 1.6
            const bz = 0.55 - (Math.min(100, Math.max(0, Number(p.bounce) || 0)) / 100) * 0.4
            const info: any[] = []
            let anchor = 0
            for (let j = 0; j < POOL; j++) {
                const i = base - 3 + j
                const d = i - scroll
                const ad = Math.abs(d)
                let c = smooth(0, reach, ad)
                const nearCentre = 1 - smooth(0, 0.5, ad)
                c = Math.min(1, c + ptr.down * 0.12 * k * nearCentre)
                // neighbours are crushed sheets; two or more slots out they ball up
                const ball = smooth(1.35, 2.35, ad)
                const ext = axisHalf * (1 - 0.12 * c) * (1 - ball) + ballR * 1.3 * ball
                const goalS = d * pitch
                let b = bodies.get(i)
                if (!b) {
                    b = { s: goalS, v: 0 }
                    bodies.set(i, b)
                }
                if (frozen) {
                    b.s = goalS
                    b.v = 0
                } else if (dt > 0) {
                    const hstep = dt / 4
                    for (let ss = 0; ss < 4; ss++) {
                        b.v += (bk * bk * (goalS - b.s) - 2 * bz * bk * b.v) * hstep
                        b.s += b.v * hstep
                    }
                }
                info.push({ i, d, ad, c, ball, ext, b, z: 0 })
                if (ad < info[anchor].ad) anchor = j
            }
            // the card nearest the centre holds its place; the rest are pushed out from it
            for (let j = anchor + 1; j < POOL; j++) {
                const pr = info[j - 1]
                const cu = info[j]
                const min = pr.b.s + pr.ext + cu.ext + gapPx
                if (cu.b.s < min) {
                    cu.b.s = min
                    cu.b.v = Math.max(cu.b.v, pr.b.v)
                }
            }
            for (let j = anchor - 1; j >= 0; j--) {
                const nx = info[j + 1]
                const cu = info[j]
                const max = nx.b.s - nx.ext - cu.ext - gapPx
                if (cu.b.s > max) {
                    cu.b.s = max
                    cu.b.v = Math.min(cu.b.v, nx.b.v)
                }
            }
            bodies.forEach((_, key) => {
                if (key < base - 3 || key > base - 3 + POOL - 1) bodies.delete(key)
            })
            hits = info.map((it) => ({ i: it.i, s: it.b.s, ext: it.ext }))
            lastCy = cy
            // depth: the flatter (more central) a card, the nearer the camera, each on its own
            // layer deeper than any crease or spin can reach, so sheets never cut into each other
            const layer = cardH * 1.6
            info
                .map((_, j) => j)
                .sort((x0, x1) => info[x0].ad - info[x1].ad)
                .forEach((j, r) => {
                    info[j].z = -r * layer
                })

            for (let j = 0; j < POOL; j++) {
                const mesh = meshes[j]
                const { i, c, ball, z } = info[j]
                const sPos = info[j].b.s
                const x = horizontal ? sPos : 0
                const y = horizontal ? cy : cy - sPos
                centreC = Math.min(centreC, c)
                const reachY = Math.max(ballR * 1.6, cardH * 0.7 * (1 - ball) + ballR * 1.6 * ball)
                const reachX = Math.max(ballR * 1.6, cardW * 0.7 * (1 - ball) + ballR * 1.6 * ball)
                const off = horizontal
                    ? x - reachX > w / 2 || x + reachX < -w / 2
                    : y - reachY > h / 2 || y + reachY < -h / 2
                if (off) {
                    mesh.visible = false
                    continue
                }
                mesh.visible = true
                mesh.position.set(x, y, z)
                const u = mesh.material.uniforms
                const hs = hash1(i)
                const hs2 = hash1(i + 91.7)
                const hs3 = hash1(i + 213.3)
                u.uMap.value = texFor(i)
                u.uSize.value.set(cardW, cardH)
                u.uC.value = c
                u.uAmp.value = amp
                u.uRadius.value = ballR
                u.uSeed.value = hs * 10
                u.uTilt.value = tiltRad
                u.uAxis.value.set(hs2 - 0.5, hs3 - 0.5, (hs - 0.5) * 0.6).normalize()
                u.uBall.value = ball
                u.uSpin.value =
                    c * (0.5 + hs2 * 0.4) +
                    ball * ((a.tumble * Math.PI) / 180 + (t * a.idleSpin * Math.PI) / 180) +
                    c * ptr.x * 0.6 * pk
                u.uEdgeLead.value = a.edgeLead / 100
                u.uFreq.value = a.creaseScale / 10
                u.uWrinkle.value = a.wrinkle / 100
                u.uRot.value.set(ptr.x * 0.32 * pk * (1 - c), -ptr.y * 0.32 * pk * (1 - c))
                u.uPaper.value.set(paperRgb[0] / 255, paperRgb[1] / 255, paperRgb[2] / 255)
                u.uLight.value.set(lx, ly, 0.82)
                u.uAmbient.value = Math.min(0.95, Math.max(0, a.ambient / 100))
                u.uCorner.value = cornerPx
            }

            const sh = shadowRef.current
            if (sh) {
                sh.style.left = `${w / 2 - cardW * 0.6}px`
                sh.style.top = `${h / 2 - cy - cardH * 0.4}px`
                sh.style.width = `${cardW * 1.2}px`
                sh.style.height = `${cardH * 1.0}px`
                sh.style.filter = `blur(${Math.round(cardW * 0.15)}px)`
                sh.style.opacity = String((Math.max(0, a.shadow) / 100) * (1 - centreC))
            }

            renderer.render(scene, camera)
        }
        raf = requestAnimationFrame(frame)

        return () => {
            cancelAnimationFrame(raf)
            ro.disconnect()
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerenter", onEnter)
            root.removeEventListener("pointerleave", onLeave)
            root.removeEventListener("pointerdown", onDown)
            root.removeEventListener("wheel", onWheel)
            window.removeEventListener("pointermove", onDragMove)
            window.removeEventListener("pointerup", onUp)
            window.removeEventListener("pointercancel", onUp)
            for (const m of meshes) {
                scene.remove(m)
                m.material.dispose()
            }
            if (geo) geo.dispose()
            for (const tx of builtins) tx.dispose()
            faceTex.forEach((f) => {
                if (f.tex) f.tex.dispose()
            })
            renderer.dispose()
            if (canvas.parentNode) canvas.parentNode.removeChild(canvas)
        }
    }, [])

    return (
        <div
            ref={rootRef}
            style={{
                minWidth: 1200,
                minHeight: 800,
                ...style,
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "hidden",
                background,
                isolation: "isolate",
                touchAction: "none",
            }}
        >
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    background: `radial-gradient(ellipse 48% 58% at 50% 48%, rgba(255,255,255,${
                        Math.max(0, adv.glow) / 100
                    }) 0%, rgba(255,255,255,0) 100%)`,
                }}
            />
            <div
                ref={shadowRef}
                style={{
                    position: "absolute",
                    pointerEvents: "none",
                    borderRadius: "50%",
                    background: "radial-gradient(ellipse at center, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0) 70%)",
                    opacity: 0,
                }}
            />
            <div ref={mountRef} style={{ position: "absolute", inset: 0 }} />
            {adv.grain > 0 && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        pointerEvents: "none",
                        backgroundImage: GRAIN_URL,
                        backgroundSize: "180px 180px",
                        mixBlendMode: "overlay",
                        opacity: (adv.grain / 100) * 0.7,
                    }}
                />
            )}
            {adv.vignette > 0 && (
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        pointerEvents: "none",
                        background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,1) 100%)",
                        opacity: adv.vignette / 100,
                    }}
                />
            )}
        </div>
    )
}

