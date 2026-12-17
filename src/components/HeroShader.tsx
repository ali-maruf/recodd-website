"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ScreenQuad } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    // Derived from the clip-space position rather than the geometry's uv
    // attribute, which drei's ScreenQuad triangle does not provide (every
    // pixel was sampling the same texel).
    vUv = position.xy * 0.5 + 0.5;
    // ScreenQuad hands us a clip-space triangle — no projection needed.
    // z = 0, not 1: a triangle sitting exactly on the far plane gets clipped
    // away on some backends (ANGLE/Metal in Chrome on macOS), which left the
    // hero drawing nothing at all.
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uVelocity;    // 0..1 scroll velocity
  uniform float uQuantise;    // 1 -> 0 over the first 1.2s
  uniform float uHasVideo;
  uniform vec2  uResolution;
  uniform sampler2D uTexture;

  // Cheap hash noise — no texture fetch.
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Subtle barrel distortion, like a cheap broadcast lens.
  vec2 barrel(vec2 uv, float amount) {
    vec2 c = uv - 0.5;
    float r2 = dot(c, c);
    c *= 1.0 + amount * r2;
    return c + 0.5;
  }

  // Procedural test pattern so the hero reads as intentional before real
  // footage is dropped in. TODO: remove once uHasVideo is always 1.
  vec3 testPattern(vec2 uv, float t) {
    vec3 col = vec3(0.05);

    // Drifting SMPTE-ish colour bars.
    float bars = floor(fract(uv.x * 7.0 + t * 0.03) * 7.0);
    vec3 barCol = vec3(0.04);
    if (bars < 1.0) barCol = vec3(1.0, 0.10, 0.10);
    else if (bars < 2.0) barCol = vec3(0.04);
    else if (bars < 3.0) barCol = vec3(1.0, 0.91, 0.0);
    else if (bars < 4.0) barCol = vec3(0.09);
    else if (bars < 5.0) barCol = vec3(0.98);
    else if (bars < 6.0) barCol = vec3(0.06);
    else barCol = vec3(1.0, 0.10, 0.10);

    float band = smoothstep(0.40, 0.44, uv.y) * (1.0 - smoothstep(0.93, 0.97, uv.y));
    col = mix(col, barCol, band * 0.92);

    // Slow horizontal sweep, like a head scanning tape.
    float sweep = smoothstep(0.0, 0.05, abs(fract(uv.y - t * 0.06) - 0.5));
    col += (1.0 - sweep) * 0.10;

    // Soft vertical luminance ramp so the headline always has contrast.
    col *= 0.5 + 0.5 * smoothstep(0.0, 0.85, uv.y);
    return col;
  }

  void main() {
    float vel = clamp(uVelocity, 0.0, 1.0);

    // 1 — barrel
    vec2 uv = barrel(vUv, 0.06 + vel * 0.05);

    // 2 — pixel quantise, chunky blocks resolving to sharp footage
    float blocks = mix(220.0, 6.0, clamp(uQuantise, 0.0, 1.0));
    vec2 grid = uResolution / max(uResolution.x, uResolution.y);
    vec2 quv = floor(uv * blocks * grid) / (blocks * grid);
    uv = mix(uv, quv, clamp(uQuantise, 0.0, 1.0));

    // 3 — RGB channel split, scaled by scroll velocity
    float split = (0.0012 + vel * 0.010) * (1.0 + uQuantise * 2.0);

    vec3 col;
    if (uHasVideo > 0.5) {
      col.r = texture2D(uTexture, uv + vec2(split, 0.0)).r;
      col.g = texture2D(uTexture, uv).g;
      col.b = texture2D(uTexture, uv - vec2(split, 0.0)).b;
    } else {
      col.r = testPattern(uv + vec2(split, 0.0), uTime).r;
      col.g = testPattern(uv, uTime).g;
      col.b = testPattern(uv - vec2(split, 0.0), uTime).b;
    }

    // 4 — animated noise
    float n = hash(floor(uv * 520.0) + floor(uTime * 24.0));
    col += (n - 0.5) * (0.055 + vel * 0.07);

    // 5 — horizontal tear on fast scroll
    float tear = step(0.985 - vel * 0.02, hash(vec2(floor(uv.y * 90.0), floor(uTime * 12.0))));
    col = mix(col, col.brg, tear * vel * 0.8);

    // 6 — scanline + vignette, matched to the CSS overlay
    col *= 0.88 + 0.12 * sin(uv.y * uResolution.y * 1.4);
    float vig = smoothstep(1.05, 0.28, length(vUv - 0.5));
    col *= vig;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function Pass({ videoEl }: { videoEl: HTMLVideoElement | null }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const { size } = useThree();
  const start = useRef(performance.now());

  const texture = useMemo(() => {
    if (!videoEl) return null;
    const t = new THREE.VideoTexture(videoEl);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    return t;
  }, [videoEl]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uVelocity: { value: 0 },
      uQuantise: { value: 1 },
      uHasVideo: { value: texture ? 1 : 0 },
      uResolution: { value: new THREE.Vector2(size.width, size.height) },
      uTexture: { value: texture },
    }),
    // Resolution is updated per-frame below; only the texture rebuilds these.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [texture]
  );

  useEffect(() => () => texture?.dispose(), [texture]);

  useFrame(() => {
    const m = material.current;
    if (!m) return;
    const elapsed = (performance.now() - start.current) / 1000;
    m.uniforms.uTime.value = elapsed;
    // Chunky blocks resolve to sharp footage over the first 1.2 seconds.
    m.uniforms.uQuantise.value = Math.max(0, 1 - elapsed / 1.2);
    m.uniforms.uVelocity.value +=
      ((window.__recoddVelocity ?? 0) - m.uniforms.uVelocity.value) * 0.12;
    m.uniforms.uResolution.value.set(size.width, size.height);
  });

  return (
    <ScreenQuad>
      <shaderMaterial
        ref={material}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </ScreenQuad>
  );
}

/**
 * Effect 03 — HERO SHADER.
 * Fullscreen showreel behind a custom GLSL pass. Mounted only after first
 * paint (see Hero) and only on desktop, so it never touches LCP.
 */
export default function HeroShader({ videoSrc }: { videoSrc?: string }) {
  // State, not a ref: the texture must rebuild once the video can play.
  // (A ref here updates silently and the shader never sees the footage.)
  const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!videoSrc) return;
    const v = document.createElement("video");
    v.src = videoSrc;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.crossOrigin = "anonymous";
    const ready = () => setVideoEl(v);
    v.addEventListener("canplay", ready, { once: true });
    // If the file is missing the shader simply keeps its test pattern.
    void v.play().catch(() => undefined);
    return () => {
      v.removeEventListener("canplay", ready);
      v.pause();
      v.removeAttribute("src");
      v.load();
      setVideoEl(null);
    };
  }, [videoSrc]);

  // Only render while the hero is on screen: a fullscreen shader running
  // every frame behind the rest of the page is pure waste.
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Cap the pixels drawn per frame. A 1440p or 4K screen at full density
  // means 4–8 million fragment-shader runs a frame; the effect is pixelated
  // and grainy by design, so ~2.4 MP is visually indistinguishable.
  const [dpr, setDpr] = useState(1);
  useEffect(() => {
    const MAX_PIXELS = 2_400_000;
    const update = () => {
      const area = window.innerWidth * window.innerHeight;
      const budget = Math.sqrt(MAX_PIXELS / Math.max(area, 1));
      setDpr(Math.max(0.75, Math.min(1.5, window.devicePixelRatio || 1, budget)));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        className="absolute inset-0"
        // "default" lets the browser pick the GPU. "low-power" forced the
        // integrated one on PCs that have a dedicated card.
        gl={{ antialias: false, powerPreference: "default" }}
        dpr={dpr}
        flat
        frameloop={visible ? "always" : "never"}
        style={{ position: "absolute", inset: 0 }}
      >
        <Pass videoEl={videoEl} />
      </Canvas>
    </div>
  );
}
