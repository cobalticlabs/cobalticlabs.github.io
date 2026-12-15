const simplexNoise = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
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
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

export const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform vec2 uMouse;
uniform vec3 uBox;
uniform float uBoxMix;
uniform float uSpikes;
varying vec3 vPos;
varying vec3 vBoxN;
varying vec3 vSmoothN;
varying vec3 vFace;
varying float vNoise;
${simplexNoise}

// How far the surface is pushed out along direction n.
float lift(vec3 n) {
  float t = uTime;
  float n1 = snoise(n * 1.25 + vec3(t * 0.11, t * 0.08, 0.0));
  float n2 = snoise(n * 3.0 - vec3(0.0, t * 0.17, t * 0.12));
  float n3 = snoise(n * 6.0 + vec3(t * 0.35));
  float wobble = (n1 * 0.2 + n2 * 0.025) * uAmp * (1.0 - uBoxMix);
  float spikes = uSpikes * 0.24 * pow(max(n3, 0.0), 1.4);
  vec3 viewN = normalize(normalMatrix * n);
  // uMouse is the cursor relative to the shape, in radii: bulge toward it, more when close.
  float reach = length(uMouse);
  vec3 towards = normalize(vec3(uMouse / max(reach, 1.0), 0.6));
  float near = 1.0 - smoothstep(0.9, 3.0, reach);
  float pull = (0.08 + 0.18 * near) * clamp(uAmp, 0.0, 1.0) * pow(max(dot(viewN, towards), 0.0), 6.0) * (1.0 - uBoxMix);
  return wobble + spikes + pull;
}

void main() {
  vec3 n = normalize(position);
  float radius = length(position);
  float t = uTime;
  vec3 q = abs(n) / uBox;
  float s = pow(pow(q.x, 8.0) + pow(q.y, 8.0) + pow(q.z, 8.0), -0.125);
  vec3 base = mix(position, n * s * radius, uBoxMix);
  vec3 boxP = n * s;
  vec3 grad = sign(boxP) * pow(abs(boxP) / uBox, vec3(7.0)) / uBox;
  vBoxN = normalize(normalMatrix * (grad + vec3(1e-6)));
  vFace = vec3(boxP.xy, normalize(grad + vec3(1e-6)).z);

  // Smooth normal from the displaced surface, sampled a little to each side.
  float h = lift(n);
  vec3 t1 = normalize(cross(n, abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 t2 = cross(n, t1);
  float e = 0.012;
  vec3 na = normalize(n + t1 * e);
  vec3 nb = normalize(n + t2 * e);
  vec3 p0 = n * (radius + h);
  vec3 pa = na * (radius + lift(na));
  vec3 pb = nb * (radius + lift(nb));
  vec3 sn = normalize(cross(pa - p0, pb - p0));
  if (dot(sn, n) < 0.0) sn = -sn;
  vSmoothN = normalize(normalMatrix * sn);

  float n1 = snoise(n * 1.25 + vec3(t * 0.11, t * 0.08, 0.0));
  vNoise = mix(n1, boxP.y / uBox.y * 0.7, uBoxMix);
  vec4 mv = modelViewMatrix * vec4(base + n * h, 1.0);
  vPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

export const fragmentShader = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uCobalt;
uniform vec3 uGlow;
uniform vec3 uBox;
uniform float uBoxMix;
uniform float uKind;
uniform float uSheen;
varying vec3 vPos;
varying vec3 vBoxN;
varying vec3 vSmoothN;
varying vec3 vFace;
varying float vNoise;

// Signed distance to a rounded rectangle centred at c.
float rbox(vec2 p, vec2 c, vec2 hs, float r) {
  vec2 d = abs(p - c) - hs + r;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r;
}

// 1 inside the shape, 0 outside, with a soft pixel-wide edge.
float fill(float d) {
  float w = fwidth(d) * 0.8 + 1e-4;
  return 1.0 - smoothstep(-w, w, d);
}

// Screen content for a browser window. p is in face units, h the half size.
vec4 browserScreen(vec2 p, vec2 h, vec3 ink, vec3 glow) {
  float pad = 0.05;
  vec2 inner = h - pad;
  float frame = fill(rbox(p, vec2(0.0), inner, 0.07));
  float barH = 0.15;
  float barY = inner.y - barH * 0.5;
  float bar = fill(rbox(p, vec2(0.0, barY), vec2(inner.x, barH * 0.5), 0.0)) * frame;
  vec3 col = mix(vec3(0.02, 0.03, 0.09), ink * 0.35, 0.5);
  col = mix(col, vec3(0.09, 0.11, 0.22), bar);
  // window dots
  for (int i = 0; i < 3; i++) {
    float x = -inner.x + 0.09 + float(i) * 0.075;
    col = mix(col, glow * 0.9, fill(length(p - vec2(x, barY)) - 0.022) * frame);
  }
  // address bar
  col = mix(col, vec3(0.16, 0.19, 0.36), fill(rbox(p, vec2(0.12, barY), vec2(inner.x * 0.5, 0.035), 0.035)) * frame);
  // page: nav, headline, text, cards
  float top = inner.y - barH;
  col = mix(col, glow * 0.55, fill(rbox(p, vec2(-inner.x + 0.2, top - 0.1), vec2(0.1, 0.022), 0.02)) * frame);
  col = mix(col, vec3(0.85, 0.9, 1.0), fill(rbox(p, vec2(-inner.x * 0.35, top - 0.26), vec2(inner.x * 0.55, 0.05), 0.02)) * frame);
  col = mix(col, vec3(0.5, 0.56, 0.8), fill(rbox(p, vec2(-inner.x * 0.5, top - 0.38), vec2(inner.x * 0.4, 0.02), 0.02)) * frame);
  col = mix(col, glow, fill(rbox(p, vec2(-inner.x + 0.2, top - 0.5), vec2(0.1, 0.035), 0.035)) * frame);
  for (int i = 0; i < 3; i++) {
    float x = -inner.x * 0.66 + float(i) * inner.x * 0.66;
    col = mix(col, vec3(0.1, 0.14, 0.32), fill(rbox(p, vec2(x, -inner.y + 0.2), vec2(inner.x * 0.28, 0.13), 0.04)) * frame);
  }
  return vec4(col, frame);
}

// Screen content for a phone.
vec4 phoneScreen(vec2 p, vec2 h, vec3 ink, vec3 glow) {
  vec2 inner = h - 0.045;
  float frame = fill(rbox(p, vec2(0.0), inner, 0.1));
  vec3 col = mix(vec3(0.02, 0.03, 0.1), ink * 0.45, clamp(0.5 - p.y * 0.4, 0.0, 1.0));
  // dynamic island
  col = mix(col, vec3(0.0), fill(rbox(p, vec2(0.0, inner.y - 0.07), vec2(0.13, 0.03), 0.03)));
  // app icons, 4 x 4
  for (int r = 0; r < 4; r++) {
    for (int c = 0; c < 4; c++) {
      vec2 at = vec2(-inner.x + 0.15 + float(c) * (inner.x * 2.0 - 0.3) / 3.0,
                     inner.y - 0.3 - float(r) * 0.27);
      vec3 tint = mix(glow, vec3(0.3, 0.45, 1.0), fract(float(r * 4 + c) * 0.37));
      col = mix(col, tint * 0.8, fill(rbox(p, at, vec2(0.075), 0.03)) * frame);
    }
  }
  // dock
  col = mix(col, vec3(0.1, 0.13, 0.3), fill(rbox(p, vec2(0.0, -inner.y + 0.17), vec2(inner.x - 0.06, 0.11), 0.08)) * frame);
  for (int c = 0; c < 4; c++) {
    vec2 at = vec2(-inner.x + 0.15 + float(c) * (inner.x * 2.0 - 0.3) / 3.0, -inner.y + 0.17);
    col = mix(col, glow * 0.9, fill(rbox(p, at, vec2(0.07), 0.03)) * frame);
  }
  // home bar
  col = mix(col, vec3(0.8, 0.85, 1.0), fill(rbox(p, vec2(0.0, -inner.y + 0.035), vec2(0.12, 0.008), 0.008)) * frame);
  return vec4(col, frame);
}

void main() {
  vec3 v = normalize(-vPos);
  vec3 sn = normalize(vSmoothN);
  if (dot(sn, v) < 0.0) sn = -sn;
  vec3 n = normalize(mix(sn, normalize(vBoxN), uBoxMix));
  float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.4);
  vec3 r = reflect(-v, n);
  float sky = smoothstep(0.3, 0.8, r.y);
  float strip = exp(-pow((r.x - 0.45) * 6.0, 2.0)) * smoothstep(-0.3, 0.5, r.y);
  float diff = clamp(dot(n, normalize(vec3(-0.4, 0.7, 0.6))), 0.0, 1.0);
  float spec = pow(clamp(dot(r, normalize(vec3(0.55, 0.65, 0.5))), 0.0, 1.0), 48.0);
  vec3 base = mix(uDeep, uCobalt, clamp(0.5 + 0.45 * vNoise, 0.0, 1.0));
  vec3 col = base * (0.28 + 0.72 * diff);

  // Device face: draw a browser or phone screen on the front.
  float front = smoothstep(0.75, 0.95, vFace.z) * uBoxMix;
  if (front > 0.001) {
    vec2 h = uBox.xy;
    vec2 p = clamp(vFace.xy, -h, h);
    vec4 web = browserScreen(p, h, uCobalt, uGlow);
    vec4 phone = phoneScreen(p, h, uCobalt, uGlow);
    vec4 screen = mix(web, phone, uKind);
    // black bezel on the phone, cobalt frame on the browser
    vec3 bezel = mix(col, vec3(0.015, 0.02, 0.05), uKind);
    vec3 face = mix(bezel, screen.rgb, screen.a);
    col = mix(col, face, front);
  }

  col += uGlow * sky * 0.32;
  col += vec3(0.85, 0.9, 1.0) * strip * 0.5;
  col += uGlow * fres * 0.85;
  col += vec3(1.0) * spec * 0.9;
  vec3 film = 0.5 + 0.5 * cos(6.2832 * (fres * 1.3 + r.y * 0.25 + vec3(0.0, 0.33, 0.67)));
  col += film * fres * 0.45 * uSheen;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;
