/**
 * A small stable-fluids simulation in WebGL2 that carries red dye: velocity is advected, curled
 * (vorticity confinement) and made divergence-free each frame; dye rides the velocity and decays.
 * Settings and the pointer maths are in lib/smoke.ts. No React here: SmokeCursor owns the lifecycle.
 */
import { gridSize, SMOKE, splatRadius, type Size } from "@/lib/smoke";

const VERT = `#version 300 es
precision highp float;
in vec2 aPosition;
uniform vec2 texelSize;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  vL = vUv - vec2(texelSize.x, 0.0);
  vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y);
  vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAG_HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 o;
`;

const SHADERS = {
  clear: `uniform sampler2D uTexture; uniform float value;
    void main() { o = value * texture(uTexture, vUv); }`,
  splat: `uniform sampler2D uTarget; uniform float aspectRatio; uniform vec3 color; uniform vec2 point; uniform float radius;
    void main() {
      vec2 p = vUv - point; p.x *= aspectRatio;
      o = vec4(texture(uTarget, vUv).xyz + exp(-dot(p, p) / radius) * color, 1.0);
    }`,
  advection: `uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 texelSize; uniform float dt; uniform float dissipation;
    void main() {
      vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
      o = texture(uSource, coord) / (1.0 + dissipation * dt);
    }`,
  divergence: `uniform sampler2D uVelocity;
    void main() {
      float L = texture(uVelocity, vL).x; float R = texture(uVelocity, vR).x;
      float T = texture(uVelocity, vT).y; float B = texture(uVelocity, vB).y;
      vec2 C = texture(uVelocity, vUv).xy;
      if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x;
      if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
      o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
    }`,
  curl: `uniform sampler2D uVelocity;
    void main() {
      float L = texture(uVelocity, vL).y; float R = texture(uVelocity, vR).y;
      float T = texture(uVelocity, vT).x; float B = texture(uVelocity, vB).x;
      o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
    }`,
  vorticity: `uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
    void main() {
      float L = texture(uCurl, vL).x; float R = texture(uCurl, vR).x;
      float T = texture(uCurl, vT).x; float B = texture(uCurl, vB).x;
      float C = texture(uCurl, vUv).x;
      vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      f /= length(f) + 0.0001;
      f *= curl * C; f.y *= -1.0;
      vec2 v = texture(uVelocity, vUv).xy + f * dt;
      o = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
    }`,
  pressure: `uniform sampler2D uPressure; uniform sampler2D uDivergence;
    void main() {
      float L = texture(uPressure, vL).x; float R = texture(uPressure, vR).x;
      float T = texture(uPressure, vT).x; float B = texture(uPressure, vB).x;
      o = vec4((L + R + B + T - texture(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0);
    }`,
  gradient: `uniform sampler2D uPressure; uniform sampler2D uVelocity;
    void main() {
      float L = texture(uPressure, vL).x; float R = texture(uPressure, vR).x;
      float T = texture(uPressure, vT).x; float B = texture(uPressure, vB).x;
      o = vec4(texture(uVelocity, vUv).xy - vec2(R - L, T - B), 0.0, 1.0);
    }`,
  // Density (red channel) → premultiplied smoke colour. Thin smoke is see-through on any background,
  // dense smoke saturates to the solid colour.
  display: `uniform sampler2D uTexture; uniform vec3 color; uniform float opacity;
    void main() {
      float a = 1.0 - exp(-max(texture(uTexture, vUv).r, 0.0) * opacity);
      o = vec4(color * a, a);
    }`,
} as const;

type Name = keyof typeof SHADERS;
type Program = { prog: WebGLProgram; uni: (name: string) => WebGLUniformLocation | null };
type Fbo = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
type Double = { read: Fbo; write: Fbo; swap(): void };

export type SmokeEngine = {
  /** Match the drawing buffer to the canvas's CSS box (call on resize). */
  resize(): void;
  /** Add dye and push at uv (u, v) with velocity (dx, dy). */
  splat(u: number, v: number, dx: number, dy: number): void;
  step(dt: number): void;
  render(): void;
  /** Empty the fluid and the canvas. */
  clear(): void;
  destroy(): void;
};

/** Returns null when WebGL2 or half-float render targets are unavailable: the caller then shows the
 *  crosshair alone. */
export function createSmokeEngine(canvas: HTMLCanvasElement): SmokeEngine | null {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
  });
  if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;

  const owned: { tex: WebGLTexture[]; fb: WebGLFramebuffer[]; prog: WebGLProgram[]; sh: WebGLShader[] } = {
    tex: [],
    fb: [],
    prog: [],
    sh: [],
  };

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    owned.sh.push(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };

  let programs: Record<Name, Program>;
  try {
    const vert = compile(gl.VERTEX_SHADER, VERT);
    programs = Object.fromEntries(
      (Object.keys(SHADERS) as Name[]).map((name) => {
        const prog = gl.createProgram()!;
        gl.attachShader(prog, vert);
        gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_HEAD + SHADERS[name]));
        gl.bindAttribLocation(prog, 0, "aPosition");
        gl.linkProgram(prog);
        owned.prog.push(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
        const cache = new Map<string, WebGLUniformLocation | null>();
        const uni = (n: string) => {
          if (!cache.has(n)) cache.set(n, gl.getUniformLocation(prog, n));
          return cache.get(n)!;
        };
        return [name, { prog, uni }];
      }),
    ) as Record<Name, Program>;
  } catch {
    return null;
  }

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);
  gl.disable(gl.BLEND);

  const makeFbo = (w: number, h: number, filter: number): Fbo => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    owned.tex.push(tex);
    owned.fb.push(fb);
    return { tex, fb, w, h };
  };
  const makeDouble = (w: number, h: number, filter: number): Double => {
    const d = {
      read: makeFbo(w, h, filter),
      write: makeFbo(w, h, filter),
      swap() {
        [d.read, d.write] = [d.write, d.read];
      },
    };
    return d;
  };
  const freeTargets = () => {
    owned.fb.forEach((f) => gl.deleteFramebuffer(f));
    owned.tex.forEach((t) => gl.deleteTexture(t));
    owned.fb = [];
    owned.tex = [];
  };

  let velocity: Double, dye: Double, pressure: Double, divergence: Fbo, curl: Fbo;
  let allocated = false;
  let sim: Size = { w: 0, h: 0 };
  let dyeSize: Size = { w: 0, h: 0 };

  const allocate = () => {
    freeTargets();
    const w = canvas.width;
    const h = canvas.height;
    sim = gridSize(w, h, SMOKE.simRes);
    dyeSize = gridSize(w, h, SMOKE.dyeRes);
    velocity = makeDouble(sim.w, sim.h, gl.LINEAR);
    dye = makeDouble(dyeSize.w, dyeSize.h, gl.LINEAR);
    pressure = makeDouble(sim.w, sim.h, gl.NEAREST);
    divergence = makeFbo(sim.w, sim.h, gl.NEAREST);
    curl = makeFbo(sim.w, sim.h, gl.NEAREST);
    allocated = true;
  };

  /** Bind `p`, set its texelSize for `size`, and return a helper to bind samplers in order. */
  const bind = (name: Name, size: Size) => {
    const p = programs[name];
    gl.useProgram(p.prog);
    gl.uniform2f(p.uni("texelSize"), 1 / size.w, 1 / size.h);
    let unit = 0;
    return {
      p,
      tex(uniform: string, fbo: Fbo) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, fbo.tex);
        gl.uniform1i(p.uni(uniform), unit++);
      },
    };
  };
  const draw = (target: Fbo | null) => {
    if (target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
      gl.viewport(0, 0, target.w, target.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const engine: SmokeEngine = {
    resize() {
      const w = Math.max(1, Math.round(canvas.clientWidth));
      const h = Math.max(1, Math.round(canvas.clientHeight));
      if (w === canvas.width && h === canvas.height && allocated) return;
      // Smoke is soft: one buffer pixel per CSS pixel is plenty, whatever the devicePixelRatio.
      canvas.width = w;
      canvas.height = h;
      allocate();
    },

    splat(u, v, dx, dy) {
      const aspect = canvas.width / canvas.height;
      let s = bind("splat", sim);
      s.tex("uTarget", velocity.read);
      gl.uniform1f(s.p.uni("aspectRatio"), aspect);
      gl.uniform2f(s.p.uni("point"), u, v);
      gl.uniform3f(s.p.uni("color"), dx, dy, 0);
      gl.uniform1f(s.p.uni("radius"), splatRadius(aspect));
      draw(velocity.write);
      velocity.swap();

      s = bind("splat", dyeSize);
      s.tex("uTarget", dye.read);
      gl.uniform1f(s.p.uni("aspectRatio"), aspect);
      gl.uniform2f(s.p.uni("point"), u, v);
      gl.uniform3f(s.p.uni("color"), SMOKE.density, 0, 0);
      gl.uniform1f(s.p.uni("radius"), splatRadius(aspect));
      draw(dye.write);
      dye.swap();
    },

    step(dt) {
      let s = bind("curl", sim);
      s.tex("uVelocity", velocity.read);
      draw(curl);

      s = bind("vorticity", sim);
      s.tex("uVelocity", velocity.read);
      s.tex("uCurl", curl);
      gl.uniform1f(s.p.uni("curl"), SMOKE.curl);
      gl.uniform1f(s.p.uni("dt"), dt);
      draw(velocity.write);
      velocity.swap();

      s = bind("divergence", sim);
      s.tex("uVelocity", velocity.read);
      draw(divergence);

      s = bind("clear", sim);
      s.tex("uTexture", pressure.read);
      gl.uniform1f(s.p.uni("value"), SMOKE.pressure);
      draw(pressure.write);
      pressure.swap();

      for (let i = 0; i < SMOKE.pressureIters; i++) {
        s = bind("pressure", sim);
        s.tex("uDivergence", divergence);
        s.tex("uPressure", pressure.read);
        draw(pressure.write);
        pressure.swap();
      }

      s = bind("gradient", sim);
      s.tex("uPressure", pressure.read);
      s.tex("uVelocity", velocity.read);
      draw(velocity.write);
      velocity.swap();

      s = bind("advection", sim);
      s.tex("uVelocity", velocity.read);
      s.tex("uSource", velocity.read);
      gl.uniform1f(s.p.uni("dt"), dt);
      gl.uniform1f(s.p.uni("dissipation"), SMOKE.velocityDissipation);
      draw(velocity.write);
      velocity.swap();

      // Dye is advected in velocity-grid units: texelSize stays the sim's.
      s = bind("advection", sim);
      s.tex("uVelocity", velocity.read);
      s.tex("uSource", dye.read);
      gl.uniform1f(s.p.uni("dt"), dt);
      gl.uniform1f(s.p.uni("dissipation"), SMOKE.densityDissipation);
      draw(dye.write);
      dye.swap();
    },

    render() {
      const s = bind("display", dyeSize);
      s.tex("uTexture", dye.read);
      gl.uniform3f(s.p.uni("color"), ...SMOKE.color);
      gl.uniform1f(s.p.uni("opacity"), SMOKE.opacity);
      draw(null);
    },

    clear() {
      for (const fb of owned.fb) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },

    destroy() {
      freeTargets();
      owned.prog.forEach((p) => gl.deleteProgram(p));
      owned.sh.forEach((s) => gl.deleteShader(s));
      gl.deleteBuffer(quad);
      owned.prog = [];
      owned.sh = [];
    },
  };

  engine.resize();
  return engine;
}
