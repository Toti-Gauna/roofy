import { forward, invert, lookAt, multiply, normalize, ortho, perspective, transform, type Mat4, type Vec3 } from '@/lib/homes/math';
import type { Home } from '@/lib/homes/model';
import { buildScene, STRIDE } from './scene';

/**
 * The homes' renderer: raw WebGL2, no library (the repo takes no new dependency). Static sun shadow maps (one with the
 * roof, one without it for the cut-away model), soft corner occlusion inside the rooms, procedural floors, tiles, grass,
 * façades and water, a sky with the sun to the north, and filmic tone mapping. Any `Home` of `lib/homes` draws with it.
 * It is loaded only when the visitor asks for 3D (`import()`), so the pages stay light.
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

/**
 * How the light and colour feel. `classic`: the original midday light (the 360 tour keeps it). `portal`: the property
 * portal's look (docs/portal-arte.md): a lower, warmer sun with longer shadows, a pale sky, warmer ambient light and a
 * final grade that calms the greens and warms the whites, like a photographed architect's model.
 */
export type Look = 'classic' | 'portal';

interface LookDef {
  sun: Vec3;
  sunCol: Vec3;
  zenith: Vec3;
  horizon: Vec3;
  hemiSky: Vec3;
  hemiGround: Vec3;
  grade: number;
}

const LOOKS: Record<Look, LookDef> = {
  classic: {
    sun: normalize([-0.42, 0.6, -0.68]),
    sunCol: [3.1, 2.85, 2.45],
    zenith: [0.11, 0.27, 0.62],
    horizon: [0.6, 0.7, 0.8],
    hemiSky: [0.46, 0.58, 0.78],
    hemiGround: [0.3, 0.28, 0.22],
    grade: 0,
  },
  portal: {
    sun: normalize([-0.56, 0.47, -0.68]),
    sunCol: [3.25, 2.78, 2.16],
    zenith: [0.24, 0.4, 0.66],
    horizon: [0.7, 0.75, 0.8],
    hemiSky: [0.52, 0.56, 0.62],
    hemiGround: [0.33, 0.3, 0.24],
    grade: 1,
  },
};

export interface RenderOptions {
  /** The cut-away model: no roof (and nothing above the home), the sun inside the rooms. */
  cutaway?: boolean;
}

export interface Engine {
  /** Draws a frame; `time` in seconds moves the water. */
  render(cam: Camera, time: number, opts?: RenderOptions): void;
  /** Matches the drawing buffer to the canvas's CSS size (capped at 2× pixel density). */
  resize(): void;
  /** Where a world point falls on the canvas, in CSS pixels, and whether it is in front of the camera. */
  project(p: Vec3): { x: number; y: number; front: boolean };
  dispose(): void;
}

const COMMON = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform float uGrade;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
vec3 skyColor(vec3 d) {
  float y = d.y;
  vec3 c = mix(uHorizon, uZenith, pow(clamp(y, 0.0, 1.0), 0.5));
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
/** The portal's grade, on display colours: greens calmed toward sage, whites warmed, a soft curve and lifted blacks. */
vec3 grade(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // Greens and yellow-greens (grass, leaves): well above blue and not below red. Wood, brick and whites stay out.
  float green = clamp((c.g - c.b) * 2.5, 0.0, 1.0) * clamp((c.g - c.r) * 6.0 + 0.6, 0.0, 1.0);
  c = mix(vec3(l), c, mix(0.92, 0.5, green));
  c *= mix(vec3(1.0), vec3(0.88, 0.94, 1.0), green);
  c *= vec3(1.025, 1.0, 0.955);
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.22);
  return clamp(c * 0.955 + 0.022, 0.0, 1.0);
}
vec3 tonemap(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  vec3 m = clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  vec3 o = pow(m, vec3(1.0 / 2.2));
  return uGrade > 0.0 ? mix(o, grade(o), uGrade) : o;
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
uniform vec4 uInside[16];
uniform int uInsideN;
uniform vec4 uAO[16];
uniform int uAON;
uniform vec3 uLampPos[8];
uniform vec3 uLampCol[8];
uniform float uWallH;
uniform float uCut;
uniform float uFog;
uniform vec3 uHemiSky;
uniform vec3 uHemiGround;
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
  if (p.y > uWallH + 0.02 || p.y < -0.2) return 0.0;
  for (int i = 0; i < 16; i++) {
    if (i >= uInsideN) break;
    vec4 r = uInside[i];
    if (p.x > r.x - 0.08 && p.x < r.z + 0.08 && p.z > r.y - 0.08 && p.z < r.w + 0.08) return 1.0;
  }
  return 0.0;
}

float roomAO(vec3 p) {
  for (int i = 0; i < 16; i++) {
    if (i >= uAON) break;
    vec4 r = uAO[i];
    if (p.x > r.x - 0.09 && p.x < r.z + 0.09 && p.z > r.y - 0.09 && p.z < r.w + 0.09 && p.y < uWallH + 0.02 && p.y > -0.2) {
      float dx = max(min(p.x - r.x, r.z - p.x), 0.0);
      float dz = max(min(p.z - r.y, r.w - p.z), 0.0);
      float d0 = max(p.y, 0.0), d1 = max(uWallH - p.y, 0.0);
      const float R = 0.6;
      float ex = 1.0 - clamp(dx / R, 0.0, 1.0), ez = 1.0 - clamp(dz / R, 0.0, 1.0);
      float e0 = 1.0 - clamp(d0 / R, 0.0, 1.0), e1 = 1.0 - clamp(d1 / R, 0.0, 1.0);
      ex *= ex; ez *= ez; e0 *= e0; e1 *= e1;
      float occ = 0.6 * ex * ez + ex * e0 + ez * e0 + 0.6 * (ex * e1 + ez * e1) * (1.0 - uCut);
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
  } else if (m == 14) {
    // Façades of the buildings around: floors of windows, some lit.
    vec2 q = planeUV(p, n);
    if (abs(n.y) < 0.5) {
      vec2 cell = floor(q / vec2(1.8, 2.9));
      vec2 f = fract(q / vec2(1.8, 2.9));
      float win = step(0.18, f.x) * step(f.x, 0.82) * step(0.28, f.y) * step(f.y, 0.86);
      float h = hash(cell + floor(p.xz * 0.05));
      vec3 glassCol = mix(vec3(0.16, 0.2, 0.25), vec3(0.32, 0.4, 0.48), h);
      col = mix(col * (0.9 + 0.12 * hash(cell * 0.37)), glassCol, win);
      specK = win * 0.4;
      gloss = 120.0;
      env = win * 0.18;
    } else col *= 0.85;
  } else if (m == 15) {
    vec2 q = planeUV(p, n);
    vec2 size = vec2(0.3, 0.3);
    col *= 0.86 + 0.2 * hash(floor(q / size));
    col *= mix(0.62, 1.0, lines(q, size, 0.008));
    specK = 0.05;
  } else if (m == 16) {
    vec2 q = planeUV(p, n);
    col *= 0.9 + 0.14 * (fbm(q * 1.5) - 0.5) + 0.06 * (noise(q * 30.0) - 0.5);
  }

  float inHouse = inside(p) * (1.0 - uCut);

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
  vec3 hemiOut = mix(uHemiGround, uHemiSky, n.y * 0.5 + 0.5);
  vec3 hemiIn = mix(vec3(0.54, 0.49, 0.42), vec3(0.64, 0.62, 0.58), n.y * 0.5 + 0.5) * 0.68;
  float ao = roomAO(p);
  vec3 amb = mix(hemiOut, hemiIn, inHouse) * ao;

  vec3 lamps = vec3(0.0);
  for (int i = 0; i < 8; i++) {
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
    // A mirror: what it shows is the room in soft focus (warm walls, the ceiling above, the floor below).
    vec3 r = reflect(-V, n);
    vec3 wc = mix(vec3(0.27, 0.24, 0.2), vec3(0.34, 0.33, 0.31), smoothstep(-0.25, 0.45, r.y));
    wc *= 0.82 + 0.3 * fbm(vec2(atan(r.z, r.x) * 2.0, r.y * 3.0));
    c = wc + vec3(0.06) * F;
  }

  float dist = length(uEye - p);
  c = mix(c, skyColor(normalize(vec3(p.x - uEye.x, 0.02, p.z - uEye.z))) * 0.85, (1.0 - exp(-max(dist - uFog, 0.0) * 0.012)) * (1.0 - inHouse));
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
/** What the staged build has finished: the geometry, then everything on the GPU, then the sun's light (shadows). */
export type BuildStage = 'walls' | 'furniture' | 'light';

/**
 * The renderer, built as a sequence: the scene's geometry, then the programs and buffers on the GPU, then the sun's
 * shadow maps. `createEngine` runs it at once; `createEngineStaged` hands the page each stage as it really ends.
 */
function* engineSteps(canvas: HTMLCanvasElement, home: Home, look: Look): Generator<BuildStage, Engine | null, void> {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const L = LOOKS[look];
  const SUN = L.sun;
  const scene = buildScene(home);
  yield 'walls';
  const H = home.wallH;
  const main = compile(gl, MAIN_VS, MAIN_FS);
  const sky = compile(gl, SKY_VS, SKY_FS);
  const glassProg = compile(gl, MAIN_VS, GLASS_FS);
  const blobProg = compile(gl, MAIN_VS, BLOB_FS);
  const shadowProg = compile(gl, SHADOW_VS, SHADOW_FS);
  const opaque = vao(gl, scene.opaque);
  const roof = vao(gl, scene.roof);
  const glass = vao(gl, scene.glass);
  const blobs = vao(gl, scene.blobs);
  const skyVao = gl.createVertexArray()!;
  yield 'furniture';

  // ---- The sun's shadow maps, rendered once: nothing in a home moves. ----
  const sb = scene.shadowBox;
  const center: Vec3 = [(sb.x0 + sb.x1) / 2, (sb.y0 + sb.y1) / 2, (sb.z0 + sb.z1) / 2];
  const lightView = lookAt([center[0] + SUN[0] * 60, center[1] + SUN[1] * 60, center[2] + SUN[2] * 60], center);
  let [minX, minY, minZ, maxX, maxY, maxZ] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const x of [sb.x0, sb.x1]) for (const y of [sb.y0, sb.y1]) for (const z of [sb.z0, sb.z1]) {
    const [lx, ly, lz] = transform(lightView, [x, y, z]);
    minX = Math.min(minX, lx); maxX = Math.max(maxX, lx);
    minY = Math.min(minY, ly); maxY = Math.max(maxY, ly);
    minZ = Math.min(minZ, lz); maxZ = Math.max(maxZ, lz);
  }
  // Tall things (the city's towers, the roof) may cast from outside the box: the depth range reaches far toward the sun.
  const lightVP = multiply(ortho(minX, maxX, minY, maxY, -maxZ - 80, -minZ + 1), lightView);

  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const shadowMap = (size: number, withRoof: boolean) => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.viewport(0, 0, size, size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2, 4);
    gl.useProgram(shadowProg);
    gl.uniformMatrix4fv(gl.getUniformLocation(shadowProg, 'uLightVP'), false, lightVP);
    gl.bindVertexArray(opaque.vao);
    gl.drawArrays(gl.TRIANGLES, 0, opaque.count);
    if (withRoof) {
      gl.bindVertexArray(roof.vao);
      gl.drawArrays(gl.TRIANGLES, 0, roof.count);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fb);
    return { tex, size };
  };
  const full = shadowMap(Math.min(4096, maxTex), true);
  // The cut-away model's map is made the first time it is asked for.
  let open: { tex: WebGLTexture; size: number } | null = null;

  // ---- Static uniforms. ----
  const u = (p: WebGLProgram, name: string) => gl.getUniformLocation(p, name);
  const pad16 = (rects: number[][]) => [...rects.slice(0, 16).flat(), ...new Array(Math.max(0, 16 - rects.length) * 4).fill(0)];
  const lamps = [...scene.lamps, ...new Array(Math.max(0, 8 - scene.lamps.length)).fill({ pos: [0, -50, 0], color: [0, 0, 0] })].slice(0, 8);
  gl.useProgram(main);
  gl.uniform3fv(u(main, 'uSunCol'), L.sunCol);
  gl.uniform3fv(u(main, 'uHemiSky'), L.hemiSky);
  gl.uniform3fv(u(main, 'uHemiGround'), L.hemiGround);
  gl.uniform4fv(u(main, 'uInside'), pad16(scene.inside));
  gl.uniform1i(u(main, 'uInsideN'), Math.min(16, scene.inside.length));
  gl.uniform4fv(u(main, 'uAO'), pad16(scene.ao));
  gl.uniform1i(u(main, 'uAON'), Math.min(16, scene.ao.length));
  gl.uniform3fv(u(main, 'uLampPos'), lamps.flatMap((l) => l.pos));
  gl.uniform3fv(u(main, 'uLampCol'), lamps.flatMap((l) => l.color));
  gl.uniform1f(u(main, 'uWallH'), H);
  gl.uniformMatrix4fv(u(main, 'uLightVP'), false, lightVP);
  gl.uniform1i(u(main, 'uShadow'), 0);
  for (const p of [main, sky, glassProg]) {
    gl.useProgram(p);
    gl.uniform3fv(u(p, 'uSunDir'), SUN);
    gl.uniform3fv(u(p, 'uZenith'), L.zenith);
    gl.uniform3fv(u(p, 'uHorizon'), L.horizon);
    gl.uniform1f(u(p, 'uGrade'), L.grade);
  }

  let vp: Mat4 = new Float32Array(16);
  let width = 1;
  let height = 1;

  const isInside = (x: number, z: number, y: number) =>
    y < H && y > -0.2 && scene.inside.some(([x0, z0, x1, z1]) => x > x0 - 0.1 && x < x1 + 0.1 && z > z0 - 0.1 && z < z1 + 0.1);

  return {
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, canvas.clientWidth);
      height = Math.max(1, canvas.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    },

    render(cam, time, opts = {}) {
      const cut = !!opts.cutaway;
      if (cut && !open) open = shadowMap(Math.min(2048, maxTex), false);
      const map = cut && open ? open : full;
      const aspect = width / height;
      const proj = perspective((cam.fov * Math.PI) / 180, aspect, cut ? 0.3 : 0.05, cut ? 500 : 400);
      const f = forward(cam.yaw, cam.pitch);
      const eye: Vec3 = [cam.x, cam.y, cam.z];
      const view = lookAt(eye, [eye[0] + f[0], eye[1] + f[1], eye[2] + f[2]]);
      vp = multiply(proj, view);
      const rot = new Float32Array(view);
      rot[12] = rot[13] = rot[14] = 0;
      const invVP = invert(multiply(proj, rot));
      const inside = !cut && isInside(cam.x, cam.z, cam.y);
      const exposure = inside ? 1.0 : 0.82;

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
      gl.bindTexture(gl.TEXTURE_2D, map.tex);
      gl.uniform1f(u(main, 'uTexel'), 1 / map.size);
      gl.uniformMatrix4fv(u(main, 'uVP'), false, vp);
      gl.uniform3fv(u(main, 'uEye'), eye);
      gl.uniform1f(u(main, 'uTime'), time);
      gl.uniform1f(u(main, 'uExposure'), exposure);
      gl.uniform1f(u(main, 'uCut'), cut ? 1 : 0);
      gl.uniform1f(u(main, 'uFog'), cut ? Math.max(70, scene.fog) : scene.fog);
      gl.bindVertexArray(opaque.vao);
      gl.drawArrays(gl.TRIANGLES, 0, opaque.count);
      if (!cut) {
        gl.bindVertexArray(roof.vao);
        gl.drawArrays(gl.TRIANGLES, 0, roof.count);
      }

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
      gl.uniform1f(u(glassProg, 'uEyeInside'), inside ? 1 : 0);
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

/** The renderer, built at once (the stills script, the tests). `null` without WebGL2. */
export function createEngine(canvas: HTMLCanvasElement, home: Home, look: Look = 'classic'): Engine | null {
  const steps = engineSteps(canvas, home, look);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/**
 * The renderer, built stage by stage: after each one `onStage` hears it and `between` lets the page paint (and, if it
 * wants, hold the stage on screen a moment) before the next one starts. `light` is the last: the engine is ready.
 */
export async function createEngineStaged(
  canvas: HTMLCanvasElement,
  home: Home,
  look: Look,
  onStage: (stage: BuildStage) => void,
  between: () => Promise<void>,
): Promise<Engine | null> {
  const steps = engineSteps(canvas, home, look);
  let step = steps.next();
  while (!step.done) {
    onStage(step.value);
    await between();
    step = steps.next();
  }
  if (step.value) onStage('light');
  return step.value;
}
