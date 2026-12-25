"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { noise } from "@/lib/hash";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";

/** 32 §4 — the five stops of `--glow-band`, per theme, as the shader wants them. */
const DARK = ["#071510", "#0a3d29", "#0f6b49", "#1fa766", "#9cf06a"];
const LIGHT = ["#f4fbf7", "#dff7e8", "#b9f0cd", "#7fe3a8", "#3dd68c"];

const hex = (h: string): number[] => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];

const PAL = { dark: DARK.map(hex), light: LIGHT.map(hex) };
const SPEED = 1;

const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}";

/** Verbatim from A 3090–3137: simplex noise, four smoothstep mixes, a per-frame grain. */
const FS = [
  "#ifdef GL_FRAGMENT_PRECISION_HIGH",
  "precision highp float;",
  "#else",
  "precision mediump float;",
  "#endif",
  "uniform vec2 uRes;uniform float uT;uniform float uGrain;",
  "uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;uniform vec3 uC4;",
  "vec3 m289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}",
  "vec4 m289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}",
  "vec4 perm(vec4 x){return m289(((x*34.0)+1.0)*x);}",
  "vec4 tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}",
  "float sn(vec3 v){",
  "  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);",
  "  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);",
  "  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);",
  "  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;",
  "  i=m289(i);",
  "  vec4 p=perm(perm(perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));",
  "  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;",
  "  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);",
  "  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);",
  "  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);",
  "  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));",
  "  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;",
  "  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);",
  "  vec4 nm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));",
  "  p0*=nm.x;p1*=nm.y;p2*=nm.z;p3*=nm.w;",
  "  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;",
  "  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));",
  "}",
  "void main(){",
  "  vec2 uv=gl_FragCoord.xy/uRes;",
  "  vec2 q=vec2(uv.x*uRes.x/uRes.y,uv.y);",
  "  float t=uT*0.045;",
  "  vec2 w=q+0.35*vec2(sn(vec3(q*0.9,t)),sn(vec3(q*0.9+7.3,t)));",
  "  vec3 c=uC0;",
  "  c=mix(c,uC1,smoothstep(-0.35,0.55,sn(vec3(w*vec2(0.7,1.3),t*1.1+1.0))));",
  "  c=mix(c,uC2,smoothstep(-0.1,0.75,sn(vec3(w*vec2(1.1,0.9)+3.1,t*0.9+4.0))));",
  "  c=mix(c,uC3,smoothstep(0.05,0.85,sn(vec3(w*vec2(1.4,1.0)+9.4,t*1.3+8.0))));",
  "  c=mix(c,uC4,smoothstep(0.3,0.95,sn(vec3(w*vec2(0.9,1.6)+14.2,t*0.8+12.0))));",
  "  float g=fract(sin(dot(gl_FragCoord.xy+floor(uT*12.0),vec2(12.9898,78.233)))*43758.5453);",
  "  gl_FragColor=vec4(c+(g-0.5)*uGrain,1.0);",
  "}",
].join("\n");

const compile = (gl: WebGLRenderingContext, type: number, src: string): WebGLShader => {
  const sh = gl.createShader(type);
  if (sh === null) throw new Error("createShader returned null");
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!Boolean(gl.getShaderParameter(sh, gl.COMPILE_STATUS))) {
    throw new Error(gl.getShaderInfoLog(sh) ?? "shader compile failed");
  }
  return sh;
};

/**
 * Everything browser-only, returned as its own teardown. Kept out of the component so the
 * effect is a `try`/`catch` and nothing else — the source's `part()` isolation (31 §0): if
 * WebGL throws, the canvas is hidden and `var(--glow-band)` underneath it stays.
 */
const mesh = (cv: HTMLCanvasElement, reduce: boolean): (() => void) => {
  const gl = cv.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: "low-power",
  });
  if (gl === null) throw new Error("no webgl context");

  const pr = gl.createProgram();
  if (pr === null) throw new Error("createProgram returned null");
  gl.attachShader(pr, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(pr, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(pr, 0, "p");
  gl.linkProgram(pr);
  if (!Boolean(gl.getProgramParameter(pr, gl.LINK_STATUS))) {
    throw new Error(gl.getProgramInfoLog(pr) ?? "program link failed");
  }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(pr, "uRes");
  const uT = gl.getUniformLocation(pr, "uT");
  const uGrain = gl.getUniformLocation(pr, "uGrain");
  const uC = [0, 1, 2, 3, 4].map((k) => gl.getUniformLocation(pr, `uC${k}`));

  const root = document.documentElement;
  const isLight = (): boolean => root.getAttribute("data-theme") === "light";
  const scale = 0.5 * Math.min(window.devicePixelRatio || 1, 2);
  const t0 = performance.now();
  // The source seeds the phase with `Math.random() * 60`; the repo's seeded noise does the
  // same job from the mount time and keeps the module free of an ambient random read (§1.4).
  const seed = noise(Math.trunc(t0)) * 60;

  let w = 2;
  let h = 2;
  let raf = 0;
  let shown = false;
  let seen = false;
  let dead = false;

  const size = (): void => {
    w = Math.max(2, Math.round(Math.min(cv.clientWidth, 2400) * scale));
    h = Math.max(2, Math.round(Math.min(cv.clientHeight, 1400) * scale));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
  };

  const paint = (at: number): void => {
    const P = isLight() ? PAL.light : PAL.dark;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    gl.uniform1f(uT, seed + (reduce ? 0 : ((at - t0) / 1000) * SPEED));
    gl.uniform1f(uGrain, isLight() ? 0.03 : 0.04);
    uC.forEach((loc, k) => {
      const c = P[k];
      if (c !== undefined) gl.uniform3fv(loc, c);
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!shown) {
      shown = true;
      cv.classList.add("on");
    }
  };

  const loop = (at: number): void => {
    raf = 0;
    if (dead) return;
    paint(at);
    if (seen && !reduce) raf = requestAnimationFrame(loop);
  };
  const wake = (): void => {
    if (raf === 0 && !dead) raf = requestAnimationFrame(loop);
  };
  const resize = (): void => {
    size();
    wake();
  };

  size();

  const sizes = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
  if (sizes === null) window.addEventListener("resize", resize);
  else sizes.observe(cv);

  // A theme flip changes all five stops, so it needs one more frame — but no resize.
  const theme = new MutationObserver(wake);
  theme.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

  const views =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          const entry = entries[entries.length - 1];
          if (entry === undefined) return;
          seen = entry.isIntersecting;
          if (seen) wake();
        });
  if (views === null) {
    seen = true;
    wake();
  } else {
    views.observe(cv);
  }

  const onLost = (event: Event): void => {
    event.preventDefault();
    seen = false;
    cv.classList.remove("on");
  };
  cv.addEventListener("webglcontextlost", onLost);

  return () => {
    dead = true;
    if (raf !== 0) cancelAnimationFrame(raf);
    sizes?.disconnect();
    views?.disconnect();
    theme.disconnect();
    window.removeEventListener("resize", resize);
    cv.removeEventListener("webglcontextlost", onLost);
    cv.classList.remove("on");
  };
};

/**
 * 23 §5.1 / 32 §4 — `div.glow.end-glow > div.glow-band > canvas.mesh`, the one moving thing in
 * the backdrop and the only real WebGL on either surface.
 *
 * Client, for the context, `devicePixelRatio`, three observers and a frame loop. The two
 * wrapper divs ride along rather than being hoisted into the server shell: they carry no text,
 * and `.glow-band`'s `background:var(--glow-band)` is the fallback the canvas fades in over —
 * splitting them would put the fallback and the thing that covers it in different files.
 *
 * Under `prefers-reduced-motion` the shader still paints, once, at `uT = seed`: the band is a
 * colour field, and freezing it is the reduced-motion answer, not hiding it.
 *
 * `aria-hidden` and `pointer-events:none` in CSS — decoration, never focus.
 */
export function GlowBand(): ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const cv = ref.current;
    if (cv === null) return;
    try {
      return mesh(cv, reduce);
    } catch (err) {
      cv.style.display = "none";
      console.warn("Upcause end band:", err);
      return;
    }
  }, [reduce]);

  return (
    <div className="glow end-glow" aria-hidden="true">
      <div className="glow-band">
        <canvas className="mesh" ref={ref} />
      </div>
    </div>
  );
}
