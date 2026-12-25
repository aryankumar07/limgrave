/**
 * Draws a photo that shifts in perspective: near parts (light in the depth map) move one way, far
 * parts the other. Each pixel walks through the depth from near to far and stops at the first
 * surface it meets, so the person covers the mountains instead of dragging them along. The strip
 * uncovered beside the person is filled with the background next to it, mirrored. Everything behind
 * the person can darken to a flat shadow in the canvas's CSS `color`.
 */
const VERT = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = vec2(aPosition.x * 0.5 + 0.5, 0.5 - aPosition.y * 0.5);
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uColor;
uniform sampler2D uDepth;
uniform vec2 uShift;
uniform vec3 uShadow;
uniform float uShade;
const int STEPS = 32;
const float BEHIND = 0.06;
const float EDGE = 0.004;
// Depths between the scenery and the person.
const vec2 PERSON = vec2(0.44, 0.5);
const float RIM = 0.0035;
float depthAt(vec2 p) { return textureLod(uDepth, p, 0.0).r; }
vec2 at(float z) { return vUv - uShift * (z * 2.0 - 1.0); }
void main() {
  // The first surface on the way from near to far: coarse steps, then halving the last one.
  float zHit = 0.0;
  float zMiss = 1.0;
  for (int i = 0; i <= STEPS; i++) {
    zHit = 1.0 - float(i) / float(STEPS);
    if (depthAt(at(zHit)) >= zHit) break;
    zMiss = zHit;
  }
  for (int i = 0; i < 6; i++) {
    float z = (zHit + zMiss) * 0.5;
    if (depthAt(at(z)) >= z) zHit = z; else zMiss = z;
  }
  vec2 p = at(zHit);
  // Much nearer just ahead: this is the flank of a near edge, where the photo has no pixels.
  // Mirror what is beside it instead.
  vec2 ahead = uShift * EDGE / max(length(uShift), 1e-6);
  if (depthAt(p + ahead) - zHit > BEHIND) p = 2.0 * (p - ahead * 0.5) - at(depthAt(p - ahead));
  bool inside = all(greaterThanEqual(p, vec2(0.0))) && all(lessThanEqual(p, vec2(1.0)));
  outColor = inside ? textureGrad(uColor, p, dFdx(vUv), dFdy(vUv)) : vec4(0.0);
  // The person is a little too wide in the depth map: look around for the edge, so no rim stays lit.
  float nearest = depthAt(p);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7854;
    nearest = min(nearest, depthAt(p + RIM * vec2(cos(a), sin(a) * 1.64)));
  }
  float scenery = 1.0 - smoothstep(PERSON.x, PERSON.y, nearest);
  outColor.rgb = mix(outColor.rgb, uShadow * outColor.a, uShade * scenery);
}`;

export type DepthPhoto = {
  /** Shift of the nearest parts in CSS px; the farthest move as much the other way. `shade`: 0…1. */
  draw(x: number, y: number, shade: number): void;
  destroy(): void;
};

/** Returns null without WebGL2: the caller then keeps showing the plain image. */
export function createDepthPhoto(
  canvas: HTMLCanvasElement,
  color: HTMLImageElement,
  depth: HTMLImageElement,
): DepthPhoto | null {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl || gl.isContextLost()) return null;

  const prog = gl.createProgram();
  const shaders = ([[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const).map(([type, src]) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(prog, shader);
    return shader;
  });
  gl.bindAttribLocation(prog, 0, "aPosition");
  gl.linkProgram(prog);
  shaders.forEach((s) => gl.deleteShader(s));
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  gl.useProgram(prog);

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const textures = [color, depth].map((image, unit) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    return tex;
  });
  gl.uniform1i(gl.getUniformLocation(prog, "uColor"), 0);
  gl.uniform1i(gl.getUniformLocation(prog, "uDepth"), 1);
  const shift = gl.getUniformLocation(prog, "uShift");
  const shadow = gl.getUniformLocation(prog, "uShadow");
  const shadeAt = gl.getUniformLocation(prog, "uShade");

  return {
    draw(x, y, shade) {
      const { clientWidth, clientHeight } = canvas;
      const dpr = Math.min(window.devicePixelRatio, 2);
      const w = Math.max(1, Math.round(clientWidth * dpr));
      const h = Math.max(1, Math.round(clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(shift, x / Math.max(1, clientWidth), y / Math.max(1, clientHeight));
      const [r, g, b] = getComputedStyle(canvas).color.match(/[\d.]+/g)!.map((v) => Number(v) / 255);
      gl.uniform3f(shadow, r, g, b);
      gl.uniform1f(shadeAt, shade);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() {
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(quad);
      gl.deleteProgram(prog);
    },
  };
}
