import { HOUSE_BOUNDS, WALL_H, WALL_T } from '@/lib/tour360/house';
import { forward, invert, lookAt, multiply, normalize, ortho, perspective, transform, type Mat4, type Vec3 } from './math';
import { buildScene, STRIDE } from './scene';

/**
 * The tour's renderer: raw WebGL2, no library (the repo takes no new dependency). One static sun shadow map (rendered
 * once), soft corner occlusion inside the rooms, procedural floors, tiles, grass and water, a sky with the sun to the
 * north, and filmic tone mapping. It is loaded only when the visitor enters the house (`import()` from Tour360.tsx).
 */

export interface Camera {
  x: number;
  y: number;
  z: number;
  /** Degrees: 0 looks north (−z), 90 east (+x). */
  yaw: number;
  pitch: number;
  /** Vertical field of view, degrees. */
  fov: number;
}

export interface Engine {
  /** Draws a frame; `time` in seconds moves the water. */
  render(cam: Camera, time: number): void;
  /** Matches the drawing buffer to the canvas's CSS size (capped at 2× pixel density). */
  resize(): void;
  /** Where a world point falls on the canvas, in CSS pixels, and whether it is in front of the camera. */
  project(p: Vec3): { x: number; y: number; front: boolean };
  dispose(): void;
}

const SUN: Vec3 = normalize([-0.42, 0.6, -0.68]);

const COMMON = /* glsl */ `
uniform vec3 uSunDir;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
vec3 skyColor(vec3 d) {
  float y = d.y;
  vec3 zenith = vec3(0.11, 0.27, 0.62);
  vec3 horizon = vec3(0.60, 0.70, 0.80);
  vec3 c = mix(horizon, zenith, pow(clamp(y, 0.0, 1.0), 0.5));
  c = mix(c, vec3(0.34, 0.38, 0.30), smoothstep(0.0, -0.08, y));
  float s = max(dot(d, uSunDir), 0.0);
  c += vec3(1.0, 0.82, 0.58) * (pow(s, 6.0) * 0.28 + pow(s, 64.0) * 0.6) + vec3(1.0, 0.95, 0.85) * smoothstep(0.9993, 0.9997, s) * 40.0;
  // A few soft clouds.
  if (y > 0.0) {
    vec2 q = d.xz / (y + 0.12) * 1.3;
    float cl = smoothstep(0.55, 0.85, fbm(q * 0.9 + vec2(3.1, 1.7)));
    c = mix(c, vec3(1.05, 1.03, 1.0), cl * 0.55 * smoothstep(0.0, 0.25, y));
  }
  return c * 1.25;
}
vec3 tonemap(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  vec3 m = clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  return pow(m, vec3(1.0 / 2.2));
}
`;

const MAIN_VS = /* glsl */ `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec3 aCol;
layout(location = 3) in float aMat;
uniform mat4 uVP;
uniform mat4 uLightVP;
out vec3 vPos;
out vec3 vNor;
out vec3 vCol;
flat out int vMat;
out vec4 vLight;
void main() {
  vPos = aPos;
  vNor = aNor;
  vCol = aCol;
  vMat = int(aMat + 0.5);
  vLight = uLightVP * vec4(aPos + aNor * 0.025, 1.0);
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

const MAIN_FS = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 vPos;
in vec3 vNor;
in vec3 vCol;
flat in int vMat;
in vec4 vLight;
uniform sampler2DShadow uShadow;
uniform vec3 uSunCol;
uniform vec3 uEye;
uniform float uTime;
uniform float uExposure;
uniform float uTexel;
uniform vec4 uRooms[3];
uniform vec3 uLampPos[4];
uniform vec3 uLampCol[4];
uniform vec4 uHouse;
out vec4 outColor;
${COMMON}

float shadowAt() {
  vec3 c = vLight.xyz / vLight.w * 0.5 + 0.5;
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  float s = 0.0;
  for (int x = -1; x <= 1; x++)
    for (int y = -1; y <= 1; y++) s += texture(uShadow, vec3(c.xy + vec2(x, y) * uTexel * 1.25, c.z - 0.0008));
  return s / 9.0;
}

float inside(vec3 p) {
  bool a = p.x > uHouse.x && p.x < uHouse.z && p.z > 0.0 && p.z < 5.2;
  bool b = p.x > 0.0 && p.x < 7.6 && p.z >= 5.2 && p.z < uHouse.w;
  return (a || b) && p.y < ${(WALL_H + 0.02).toFixed(2)} ? 1.0 : 0.0;
}

float roomAO(vec3 p) {
  for (int i = 0; i < 3; i++) {
    vec4 r = uRooms[i];
    if (p.x > r.x - 0.09 && p.x < r.z + 0.09 && p.z > r.y - 0.09 && p.z < r.w + 0.09 && p.y < ${(WALL_H + 0.02).toFixed(2)}) {
      float dx = max(min(p.x - r.x, r.z - p.x), 0.0);
      float dz = max(min(p.z - r.y, r.w - p.z), 0.0);
      float d0 = max(p.y, 0.0), d1 = max(${WALL_H.toFixed(2)} - p.y, 0.0);
      const float R = 0.6;
      float ex = 1.0 - clamp(dx / R, 0.0, 1.0), ez = 1.0 - clamp(dz / R, 0.0, 1.0);
      float e0 = 1.0 - clamp(d0 / R, 0.0, 1.0), e1 = 1.0 - clamp(d1 / R, 0.0, 1.0);
      ex *= ex; ez *= ez; e0 *= e0; e1 *= e1;
      float occ = 0.6 * ex * ez + ex * e0 + ez * e0 + 0.6 * (ex * e1 + ez * e1);
      return clamp(1.0 - 0.5 * occ, 0.45, 1.0);
    }
  }
  return 1.0;
}

/** Plane coordinates for a pattern: the face's two axes, picked by its normal. */
vec2 planeUV(vec3 p, vec3 n) {
  vec3 a = abs(n);
  if (a.y > 0.5) return p.xz;
  if (a.x > 0.5) return vec2(p.z, p.y);
  return vec2(p.x, p.y);
}

float lines(vec2 q, vec2 size, float width) {
  vec2 f = fract(q / size);
  vec2 w = fwidth(q / size) * 1.2 + width / size;
  vec2 g = smoothstep(vec2(0.0), w, f) * smoothstep(vec2(0.0), w, 1.0 - f);
  return g.x * g.y;
}

void main() {
  vec3 n = normalize(vNor);
  vec3 p = vPos;
  vec3 V = normalize(uEye - p);
  vec3 col = vCol;
  float specK = 0.02;
  float gloss = 16.0;
  float env = 0.0;
  float wrap = 0.0;
  int m = vMat;

  if (m == 5) { outColor = vec4(tonemap(col * uExposure), 1.0); return; }

  if (m == 1 || m == 8) {
    // Wood: planks on the floor (and the deck), grain elsewhere.
    vec2 q = planeUV(p, n);
    if (n.y > 0.5 && p.y < 0.05) {
      float w = m == 1 ? 0.19 : 0.145;
      float L = m == 1 ? 1.45 : 2.4;
      float row = floor(q.y / w);
      float off = hash(vec2(row, 3.1)) * L;
      float seg = floor((q.x + off) / L);
      float id = hash(vec2(row, seg));
      float grain = fbm(vec2(q.x * 2.5 + id * 17.0, q.y * 48.0));
      col *= 0.86 + 0.2 * id + 0.16 * (grain - 0.5);
      float seam = lines(vec2((q.x + off), q.y), vec2(L, w), m == 1 ? 0.002 : 0.008);
      col *= mix(m == 1 ? 0.68 : 0.3, 1.0, seam);
    } else {
      float grain = fbm(vec2(q.x * 2.0, q.y * 30.0) + q.yx * 0.5);
      col *= 0.88 + 0.24 * (grain - 0.5);
    }
    specK = m == 1 ? 0.09 : 0.03;
    gloss = 48.0;
    env = m == 1 ? 0.05 : 0.0;
  } else if (m == 2 || m == 13) {
    vec2 q = planeUV(p, n);
    vec2 size = m == 2 ? vec2(0.6, 0.6) : vec2(0.3, 0.1);
    vec2 cell = floor(q / size);
    col *= 0.94 + 0.08 * hash(cell);
    col *= mix(0.72, 1.0, lines(q, size, 0.003));
    specK = 0.18;
    gloss = 70.0;
    env = 0.06;
  } else if (m == 3) {
    float g = fbm(p.xz * 0.6);
    col *= 0.72 + 0.5 * g + 0.25 * (noise(p.xz * 18.0) - 0.5);
    col = mix(col, col * vec3(1.1, 1.05, 0.7), smoothstep(0.55, 0.8, fbm(p.xz * 0.25 + 4.0)) * 0.5);
  } else if (m == 7) {
    vec2 q = planeUV(p, n);
    col *= 0.95 + 0.08 * (noise(q * 40.0) - 0.5) + 0.05 * (fbm(q * 3.0) - 0.5);
    specK = 0.2;
    gloss = 80.0;
    env = 0.06;
  } else if (m == 6) {
    specK = 0.35;
    gloss = 90.0;
    env = 0.12;
  } else if (m == 9) {
    vec2 q = planeUV(p, n);
    col *= 0.93 + 0.12 * (noise(q * 55.0) - 0.5) + 0.06 * (fbm(q * 4.0) - 0.5);
    wrap = 0.25;
  } else if (m == 11) {
    vec2 q = planeUV(p, n);
    col *= 0.975 + 0.05 * (fbm(q * 2.5) - 0.5);
  } else if (m == 12) {
    col *= 0.62 + 0.7 * noise(p.xz * 5.0 + p.y * 7.0);
    wrap = 0.45;
  }

  float inHouse = inside(p);

  if (m == 4) {
    // Water: moving normals, the sky's reflection on top, the pool's teal below, the sun's glints.
    vec2 w = p.xz;
    float t = uTime;
    vec3 wn = normalize(vec3(0.05 * sin(w.x * 3.1 + t * 1.3) + 0.035 * sin(w.y * 5.3 - t * 1.7 + w.x * 1.3) + 0.02 * sin((w.x + w.y) * 9.0 + t * 2.3),
                             1.0,
                             0.05 * cos(w.y * 2.7 + t * 1.1) + 0.035 * cos(w.x * 4.7 + t * 1.9 - w.y) + 0.02 * cos((w.x - w.y) * 8.0 - t * 2.1)));
    float F = 0.03 + 0.97 * pow(1.0 - max(dot(wn, V), 0.0), 5.0);
    vec3 refl = skyColor(reflect(-V, wn));
    float caustic = pow(noise(w * 2.2 + vec2(t * 0.35, -t * 0.25)) * noise(w * 3.1 - vec2(t * 0.3, t * 0.2)) * 1.8, 2.0);
    vec3 body = col * (0.55 + 0.9 * caustic) * (uSunCol * 0.32 + vec3(0.25, 0.32, 0.36));
    float sh = shadowAt();
    vec3 Hh = normalize(uSunDir + V);
    vec3 c = mix(body, refl, F) + uSunCol * pow(max(dot(wn, Hh), 0.0), 400.0) * 6.0 * sh;
    outColor = vec4(tonemap(c * uExposure) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
    return;
  }

  float ndl = dot(n, uSunDir);
  float lit = max(wrap > 0.0 ? (ndl + wrap) / (1.0 + wrap) : ndl, 0.0);
  float sh = lit > 0.0 ? shadowAt() : 0.0;
  vec3 hemiOut = mix(vec3(0.30, 0.28, 0.22), vec3(0.46, 0.58, 0.78), n.y * 0.5 + 0.5);
  vec3 hemiIn = mix(vec3(0.54, 0.49, 0.42), vec3(0.64, 0.62, 0.58), n.y * 0.5 + 0.5) * 0.68;
  float ao = roomAO(p);
  vec3 amb = mix(hemiOut, hemiIn, inHouse) * ao;

  vec3 lamps = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec3 d = uLampPos[i] - p;
    float dist = length(d);
    float att = 1.0 / (1.0 + dist * dist * 3.0);
    lamps += uLampCol[i] * max(dot(n, d / dist) * 0.8 + 0.2, 0.0) * att * 0.5;
  }

  vec3 Hh = normalize(uSunDir + V);
  vec3 spec = uSunCol * pow(max(dot(n, Hh), 0.0), gloss) * specK * sh * step(0.0, ndl);
  float F = pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vec3 envCol = inHouse > 0.5 ? vec3(0.55, 0.5, 0.44) : skyColor(reflect(-V, n));
  vec3 c = col * (uSunCol * lit * sh + amb + lamps) + spec + envCol * env * (0.25 + 0.75 * F);

  if (m == 10) {
    // The mirror: the reflected ray meets the bathroom's west wall (tiles to 1.2 m, the door, the ceiling).
    vec3 r = reflect(-V, n);
    float t = (5.08 - p.x) / min(r.x, -0.01);
    vec3 hp = p + r * t;
    vec3 wc = vec3(0.83, 0.78, 0.71) * 0.36;
    if (hp.y < 1.2) wc = vec3(0.78, 0.75, 0.7) * 0.34 * mix(0.75, 1.0, lines(vec2(hp.z, hp.y), vec2(0.3, 0.1), 0.004));
    if (hp.y > ${WALL_H.toFixed(2)}) wc = vec3(0.86, 0.85, 0.82) * 0.3;
    if (hp.z > 5.6 && hp.z < 6.4 && hp.y < 2.1) wc = vec3(0.5, 0.36, 0.24) * 0.3;
    if (hp.z < 5.68 && hp.y < 2.05 && hp.z > 5.27) wc = vec3(0.6, 0.45, 0.3) * 0.32;
    c = wc * mix(1.0, 0.8, smoothstep(5.27, 9.3, hp.z)) + vec3(0.06) * F;
  }

  float dist = length(uEye - p);
  c = mix(c, skyColor(normalize(vec3(p.x - uEye.x, 0.02, p.z - uEye.z))) * 0.85, (1.0 - exp(-max(dist - 18.0, 0.0) * 0.02)) * (1.0 - inHouse));
  outColor = vec4(tonemap(c * uExposure) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

const SKY_VS = /* glsl */ `#version 300 es
out vec2 vNdc;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
  vNdc = p;
  gl_Position = vec4(p, 1.0, 1.0);
}`;

const SKY_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vNdc;
uniform mat4 uInvVP;
uniform float uExposure;
out vec4 outColor;
${COMMON}
void main() {
  vec4 w = uInvVP * vec4(vNdc, 1.0, 1.0);
  vec3 d = normalize(w.xyz / w.w);
  outColor = vec4(tonemap(skyColor(d) * uExposure) + (hash(gl_FragCoord.xy) - 0.5) / 255.0, 1.0);
}`;

const GLASS_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vNor;
in vec3 vCol;
flat in int vMat;
in vec4 vLight;
uniform vec3 uEye;
uniform float uExposure;
uniform float uEyeInside;
out vec4 outColor;
${COMMON}
void main() {
  vec3 V = normalize(uEye - vPos);
  vec3 n = normalize(vNor);
  if (dot(n, V) < 0.0) n = -n;
  float F = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
  vec3 refl = uEyeInside > 0.5 ? vec3(0.5, 0.46, 0.4) : skyColor(reflect(-V, n));
  float a = clamp(mix(uEyeInside > 0.5 ? 0.06 : 0.22, 0.95, F), 0.0, 1.0);
  outColor = vec4(tonemap(refl * uExposure), a);
}`;

const BLOB_FS = /* glsl */ `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vNor;
in vec3 vCol;
flat in int vMat;
in vec4 vLight;
out vec4 outColor;
void main() {
  vec2 uv = abs(vCol.xy);
  float a = (1.0 - smoothstep(0.35, 1.0, uv.x)) * (1.0 - smoothstep(0.35, 1.0, uv.y));
  outColor = vec4(0.0, 0.0, 0.0, a * 0.42);
}`;

const SHADOW_VS = /* glsl */ `#version 300 es
layout(location = 0) in vec3 aPos;
uniform mat4 uLightVP;
void main() { gl_Position = uLightVP * vec4(aPos, 1.0); }`;

const SHADOW_FS = /* glsl */ `#version 300 es
precision mediump float;
void main() {}`;

function compile(gl: WebGL2RenderingContext, vs: string, fs: string): WebGLProgram {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    return s;
  };
  const p = gl.createProgram()!;
  gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) ?? 'program');
  return p;
}

function vao(gl: WebGL2RenderingContext, data: Float32Array): { vao: WebGLVertexArrayObject; count: number } {
  const v = gl.createVertexArray()!;
  gl.bindVertexArray(v);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  const bytes = STRIDE * 4;
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, bytes, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, bytes, 12);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 3, gl.FLOAT, false, bytes, 24);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, bytes, 36);
  gl.bindVertexArray(null);
  return { vao: v, count: data.length / STRIDE };
}

/** `null` when the browser has no WebGL2 (the page then shows the plan and the room list only). */
export function createEngine(canvas: HTMLCanvasElement): Engine | null {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const scene = buildScene();
  const main = compile(gl, MAIN_VS, MAIN_FS);
  const sky = compile(gl, SKY_VS, SKY_FS);
  const glassProg = compile(gl, MAIN_VS, GLASS_FS);
  const blobProg = compile(gl, MAIN_VS, BLOB_FS);
  const shadowProg = compile(gl, SHADOW_VS, SHADOW_FS);
  const opaque = vao(gl, scene.opaque);
  const glass = vao(gl, scene.glass);
  const blobs = vao(gl, scene.blobs);
  const skyVao = gl.createVertexArray()!;

  // ---- The sun's shadow map, rendered once: nothing in the house moves. ----
  const SIZE = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
  const depth = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SIZE, SIZE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);

  const center: Vec3 = [5.5, 1, -0.5];
  const lightView = lookAt([center[0] + SUN[0] * 40, center[1] + SUN[1] * 40, center[2] + SUN[2] * 40], center);
  let [minX, minY, minZ, maxX, maxY, maxZ] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const x of [-4.5, 15.5]) for (const y of [-0.5, 6.5]) for (const z of [-11.5, 13]) {
    const [lx, ly, lz] = transform(lightView, [x, y, z]);
    minX = Math.min(minX, lx); maxX = Math.max(maxX, lx);
    minY = Math.min(minY, ly); maxY = Math.max(maxY, ly);
    minZ = Math.min(minZ, lz); maxZ = Math.max(maxZ, lz);
  }
  const lightVP = multiply(ortho(minX, maxX, minY, maxY, -maxZ - 1, -minZ + 1), lightView);

  gl.viewport(0, 0, SIZE, SIZE);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(2, 4);
  gl.useProgram(shadowProg);
  gl.uniformMatrix4fv(gl.getUniformLocation(shadowProg, 'uLightVP'), false, lightVP);
  gl.bindVertexArray(opaque.vao);
  gl.drawArrays(gl.TRIANGLES, 0, opaque.count);
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // ---- Static uniforms. ----
  const u = (p: WebGLProgram, name: string) => gl.getUniformLocation(p, name);
  const h = WALL_T / 2;
  const aoRooms = [
    [h, h, 11 - h, 5.2 - h], // living and kitchen read as one room: the wall between them is mostly open
    ...scene.rooms.slice(2),
  ];
  gl.useProgram(main);
  gl.uniform3fv(u(main, 'uSunDir'), SUN);
  gl.uniform3fv(u(main, 'uSunCol'), [3.1, 2.85, 2.45]);
  gl.uniform1f(u(main, 'uTexel'), 1 / SIZE);
  gl.uniform4fv(u(main, 'uRooms'), aoRooms.flat());
  gl.uniform3fv(u(main, 'uLampPos'), scene.lamps.flatMap((l) => l.pos));
  gl.uniform3fv(u(main, 'uLampCol'), scene.lamps.flatMap((l) => l.color));
  gl.uniform4fv(u(main, 'uHouse'), [HOUSE_BOUNDS.x0, HOUSE_BOUNDS.z0, HOUSE_BOUNDS.x1, HOUSE_BOUNDS.z1]);
  gl.uniformMatrix4fv(u(main, 'uLightVP'), false, lightVP);
  gl.uniform1i(u(main, 'uShadow'), 0);
  for (const p of [sky, glassProg]) {
    gl.useProgram(p);
    gl.uniform3fv(u(p, 'uSunDir'), SUN);
  }

  let vp: Mat4 = new Float32Array(16);
  let width = 1;
  let height = 1;

  const isInside = (x: number, z: number, y: number) =>
    y < WALL_H && ((x > 0 && x < 11 && z > 0 && z < 5.2) || (x > 0 && x < 7.6 && z >= 5.2 && z < 9.4));

  return {
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    },

    render(cam, time) {
      const aspect = width / height;
      const proj = perspective((cam.fov * Math.PI) / 180, aspect, 0.05, 200);
      const f = forward(cam.yaw, cam.pitch);
      const eye: Vec3 = [cam.x, cam.y, cam.z];
      const view = lookAt(eye, [eye[0] + f[0], eye[1] + f[1], eye[2] + f[2]]);
      vp = multiply(proj, view);
      const rot = new Float32Array(view);
      rot[12] = rot[13] = rot[14] = 0;
      const invVP = invert(multiply(proj, rot));
      const exposure = isInside(cam.x, cam.z, cam.y) ? 1.0 : 0.82;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.depthMask(true);
      gl.disable(gl.BLEND);

      gl.useProgram(main);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, depth);
      gl.uniformMatrix4fv(u(main, 'uVP'), false, vp);
      gl.uniform3fv(u(main, 'uEye'), eye);
      gl.uniform1f(u(main, 'uTime'), time);
      gl.uniform1f(u(main, 'uExposure'), exposure);
      gl.bindVertexArray(opaque.vao);
      gl.drawArrays(gl.TRIANGLES, 0, opaque.count);

      gl.useProgram(sky);
      gl.uniformMatrix4fv(u(sky, 'uInvVP'), false, invVP);
      gl.uniform1f(u(sky, 'uExposure'), exposure);
      gl.bindVertexArray(skyVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(-1, -2);
      gl.useProgram(blobProg);
      gl.uniformMatrix4fv(u(blobProg, 'uVP'), false, vp);
      gl.bindVertexArray(blobs.vao);
      gl.drawArrays(gl.TRIANGLES, 0, blobs.count);
      gl.disable(gl.POLYGON_OFFSET_FILL);

      gl.enable(gl.CULL_FACE);
      gl.useProgram(glassProg);
      gl.uniformMatrix4fv(u(glassProg, 'uVP'), false, vp);
      gl.uniform3fv(u(glassProg, 'uEye'), eye);
      gl.uniform1f(u(glassProg, 'uExposure'), exposure);
      gl.uniform1f(u(glassProg, 'uEyeInside'), isInside(cam.x, cam.z, cam.y) ? 1 : 0);
      gl.bindVertexArray(glass.vao);
      gl.drawArrays(gl.TRIANGLES, 0, glass.count);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(null);
    },

    project(p) {
      const [x, y, , w] = transform(vp, p);
      if (w <= 0.05) return { x: 0, y: 0, front: false };
      return { x: ((x / w) * 0.5 + 0.5) * width, y: (1 - ((y / w) * 0.5 + 0.5)) * height, front: true };
    },

    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
