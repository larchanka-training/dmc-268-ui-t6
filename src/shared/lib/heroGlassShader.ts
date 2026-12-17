/**
 * Shared WebGL glass background shader used by the landing hero, docs-site hero, and login page.
 * Pure TypeScript with zero UI/framework imports so every workspace package can import it cleanly.
 */

export const HERO_GLASS_VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

/** Duration of the stripe reveal animation in milliseconds. */
export const HERO_GLASS_INTRO_MS = 4600

/** Multiplier applied to the measured text/form box to size the dimmed ellipse radii. */
export const GLASS_TEXT_RADIUS = { x: 0.62, y: 0.8 } as const

/** Default dimming under text/hero blocks: [lightFactor, ceiling, falloffRadius]. */
export const LANDING_GLASS_DIM = [0.72, 0.44, 1.3] as const

export const BASE_GLASS_UNIFORMS = [
  'uRes',
  'uScale',
  'uTime',
  'uMouse',
  'uIntro',
  'uMobile',
  'uText',
] as const

export const LOGIN_GLASS_UNIFORMS = [...BASE_GLASS_UNIFORMS, 'uDim'] as const

/**
 * Brightest ramp value allowed inside the login form block (`ui#313` AC1). Final pixels there clip
 * to `ramp(SAFE)` (~#235fe6), holding at least 5.2:1 against `--rv-text` (#f8fafc); darkest real
 * frames measured in the browser gave a minimum of 6.69:1.
 */
const SAFE_CEILING = 0.48

/**
 * CSS pixels the hard login ceiling continues past the measured text union.
 * A 12px line box can end a couple of pixels wider than the element that holds it (#313).
 * `FORM_EDGE_PX` in the login ceiling helper is this same distance.
 */
export const GLASS_FORM_EDGE_PX = 2

const glslFloat = (value: number) => value.toFixed(6)

const SHADER_FUNCTIONS = `
const float CA = 0.035;
const float GRAIN = 0.3;
const float ANGLE = 0.73;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float plasma(vec2 p, float t) {
  float h = cos(3.0 * p.x + t);
  float d = cos(p.x * cos(t) + 5.0 * p.y * sin(t) + t);
  float x = 0.3 * p.x - 0.5 + cos(t), y = 0.3 * p.y - 0.5 + sin(t * 0.5);
  float r = sin(20.0 * sqrt(x * x + y * y + 1.0) + t);
  return smoothstep(0.15, 0.85, ((h + d + r) / 3.0 + 1.0) * 0.5);
}

float patches(vec2 p, float t) {
  vec2 m = uMouse * 0.22;
  float spread = mix(1.0, 0.45, uMobile);
  vec2 c1 = vec2((-0.75 + 0.30 * sin(t * 0.11)) * spread, 0.10 + 0.28 * cos(t * 0.13)) + m;
  vec2 c2 = vec2((0.70 + 0.28 * cos(t * 0.09 + 1.0)) * spread, -0.15 + 0.30 * sin(t * 0.12 + 2.0)) + m;
  vec2 c3 = vec2(0.55 * sin(t * 0.07 + 4.0) * spread, 0.38 * cos(t * 0.10 + 1.0)) + m * 1.4;
  float f = exp(-dot(p - c1, p - c1) / 0.20) + exp(-dot(p - c2, p - c2) / 0.20) + exp(-dot(p - c3, p - c3) / 0.14);
  return smoothstep(0.30, 0.85, f);
}

float lens(float f) { return f * (0.55 + 0.9 * f * f); }

float light(vec2 sp, float t) {
  return (0.35 + 0.65 * plasma((sp - uMouse * 0.12) * 1.2, t * 0.07)) * patches(sp, t);
}

// Single pass over the stripes: geometry is computed once for all channels; only light shifts.
vec3 field(vec2 p, vec2 disp, float t) {
  vec2 q = rot(ANGLE) * p;
  float w = 0.36, s = q.x / w;
  float id = floor(s);
  float f = fract(s) * 2.0 - 1.0;
  float bend = lens(f) * 1.5;
  vec2 sp = rot(-ANGLE) * vec2((id + 0.5 + bend) * w, q.y);
  vec2 d = disp * (0.35 + 0.65 * abs(bend) / 2.175);
  vec3 v = vec3(light(sp - d * 1.6, t), light(sp, t), light(sp + d, t));
  v = v * (1.0 - 0.8 * pow(abs(f), 5.0)) + smoothstep(0.93, 1.0, -f) * 0.06;
  v *= 0.8 + 0.4 * hash(vec2(id, 1.0));
  float k = smoothstep(0.0, 1.0, (uIntro - abs(id + 0.5) * 0.07) / 0.55);
  return v * k * smoothstep(k * 3.4, k * 3.4 - 0.9, abs(q.y));
}

// Landing palette: --bg -> #1e3a8a -> --blue -> --glow -> #dbeafe.
// Catmull-Rom spline avoids Mach contour lines where piecewise-linear stops have kinks.
vec3 cr(vec3 a, vec3 b, vec3 c, vec3 d, float x) {
  float x2 = x * x, x3 = x2 * x;
  return 0.5 * (2.0 * b + (c - a) * x + (2.0 * a - 5.0 * b + 4.0 * c - d) * x2 + (3.0 * b - a - 3.0 * c + d) * x3);
}

vec3 ramp(float v) {
  v = clamp(v, 0.0, 1.0) * 4.0;
  vec3 c0 = vec3(0.035, 0.051, 0.094), c1 = vec3(0.118, 0.227, 0.541), c2 = vec3(0.145, 0.388, 0.922),
       c3 = vec3(0.376, 0.647, 0.980), c4 = vec3(0.859, 0.918, 0.996);
  vec3 col;
  if (v < 1.0) col = cr(2.0 * c0 - c1, c0, c1, c2, v);
  else if (v < 2.0) col = cr(c0, c1, c2, c3, v - 1.0);
  else if (v < 3.0) col = cr(c1, c2, c3, c4, v - 2.0);
  else col = cr(c2, c3, c4, 2.0 * c4 - c3, v - 3.0);
  return clamp(col, 0.0, 1.0);
}

// Smooth minimum instead of hard min(): bends over knee width k so the cap leaves no flat plateau.
vec3 smin(vec3 a, vec3 b, float k) {
  vec3 h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
`

export interface HeroGlassShaderOptions {
  /** Apply the strict contrast ceiling under the login form (`uDim`, `SAFE`, `TEXT_PAD`, `TEXT_HALF`). */
  formCeiling?: boolean
}

function buildFormConfig(formCeiling: boolean) {
  if (!formCeiling) {
    return {
      dimUniform: '',
      formConstants: '',
      dimSection: `  float tm = smoothstep(${glslFloat(LANDING_GLASS_DIM[2])}, 0.45, length((px - uText.xy) / uText.zw));
  v = smin(v * mix(1.0, ${glslFloat(LANDING_GLASS_DIM[0])}, tm), vec3(mix(0.9, ${glslFloat(LANDING_GLASS_DIM[1])}, tm)), 0.12);`,
      postCap: '',
    }
  }
  return {
    dimUniform: 'uniform vec3 uDim;\n',
    formConstants: `const float SAFE = ${glslFloat(SAFE_CEILING)};
// Hard ceiling continues this far past the measured union (#313).
const float TEXT_PAD = ${glslFloat(GLASS_FORM_EDGE_PX)};
// Map uText ellipse radii back to half-box size for the inner form ceiling.
const vec2 TEXT_HALF = vec2(${glslFloat(0.5 / GLASS_TEXT_RADIUS.x)}, ${glslFloat(0.5 / GLASS_TEXT_RADIUS.y)});
`,
    dimSection: `  // Softly dim and cap under text/form; tb adds a 24px feather inside the form rectangle (#313).
  float tm = smoothstep(uDim.z, 0.45, length((px - uText.xy) / uText.zw));
  float outside = length(max(abs(px - uText.xy) - uText.zw * TEXT_HALF, 0.0));
  float tb = 1.0 - smoothstep(0.0, 24.0, max(outside - TEXT_PAD, 0.0));
  float cap = min(mix(0.9, uDim.y, tm), mix(1.0, SAFE, tb));
  v = smin(v * mix(1.0, uDim.x, tm), vec3(cap), 0.12);`,
    postCap: `\n  // Grain, aberration and dither can push past cap (#313): clip final RGB under the form.\n  col = mix(col, min(col, ramp(cap)), max(smoothstep(0.0, 0.15, tm), tb));`,
  }
}

/** Build the fragment shader from the single GLSL source, adding login form ceiling only when requested. */
export function buildHeroGlassFragmentShader(options: HeroGlassShaderOptions = {}): string {
  const { dimUniform, formConstants, dimSection, postCap } = buildFormConfig(
    options.formCeiling === true,
  )

  return `
precision highp float;
uniform vec2 uRes;
uniform float uScale;
uniform float uTime;
uniform vec2 uMouse;
uniform float uIntro;
uniform float uMobile;
${dimUniform}uniform vec4 uText;
${formConstants}${SHADER_FUNCTIONS}
void main() {
  vec2 size = uRes / uScale;
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale;

  vec2 c = size * vec2(0.5, mix(0.42, 0.25, uMobile));
  vec2 e = size * mix(vec2(0.58, 0.62), vec2(0.9, 0.36), uMobile);
  float vig = 1.0 - smoothstep(0.30, 0.78, length((px - c) / e));

  vec2 uv = vec2(px.x - c.x, c.y - px.y) / mix(450.0, 300.0, uMobile);

  vec2 dir = vec2(1.0, -0.45) * CA * (0.6 + 0.6 * length(uv)) * mix(0.15, 1.0, smoothstep(0.3, 1.0, uIntro));
  vec3 v = clamp(field(uv, dir, uTime), 0.0, 1.0);
  v *= vig * smoothstep(0.0, 0.5, uIntro) * mix(0.9, 0.7, uMobile);

${dimSection}

  float n = hash(floor(gl_FragCoord.xy / max(uScale, 1.0)) + 3.7) - 0.5;
  v += n * GRAIN * (0.06 * vig + 4.0 * v * (1.0 - v));

  vec3 col = ramp(v.g);
  col += vec3(0.07, 0.16, 0.62) * max(v.r - v.g, 0.0) * 1.6;
  col += vec3(0.10, 0.42, 0.62) * max(v.b - v.g, 0.0) * 1.1;
  col += (hash(gl_FragCoord.xy * 1.37 + 9.1) - 0.5) / 255.0;${postCap}
  gl_FragColor = vec4(col, 1.0);
}
`
}

export function compileGlassShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return shader
}
