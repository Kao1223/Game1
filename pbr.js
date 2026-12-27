'use strict';
// ───────── วัสดุ PBR และแสงที่ใช้ร่วมกันทั้งโลก ─────────
// ENV: สีฟ้า พื้น และดวงอาทิตย์ ณ เวลานั้น วัสดุทุกชิ้นอ่านจากชุดนี้ จึงเปลี่ยนตามเวลาของวันพร้อมกันหมด
const _col = (r = 1, g = r, b = r) => ({ value: new THREE.Color(r, g, b) }), _num = v => ({ value: v });
const ENV = {
  uT: _num(0), uN: _num(null), uNight: _num(0), uAmb: _num(1), uEnvI: _num(0.9),
  uSkyA: _col(0.2, 0.4, 0.6), uSkyB: _col(0.5, 0.7, 0.7), uSkyC: _col(1, 0.9, 0.7), uGrd: _col(0.25, 0.25, 0.15), uSunC: _col(), uSunD: { value: new THREE.Vector3(0.6, 0.8, 0.4).normalize() },
  uC2: _col(), uC3: _col(), uWat: _col(), uPush: { value: [new THREE.Vector4(), new THREE.Vector4()] },
};
const SKYENV_GLSL = `
uniform vec3 uSkyA, uSkyB, uSkyC, uGrd, uSunC, uSunD; uniform float uEnvI, uAmb, uNight;
// แสงแวดล้อมจากท้องฟ้าจริง ณ ทิศที่สะท้อน ยิ่งผิวหยาบยิ่งเบลอ (ใช้แทน environment map ที่ต้องอบใหม่ทุกครั้งที่ฟ้าเปลี่ยน)
vec3 skyEnv(vec3 d, float r){
  float w = mix(0.05, 0.85, r), h = d.y;
  vec3 up = mix(mix(uSkyC, uSkyB, smoothstep(0.0, 0.24 + w * 0.5, h)), uSkyA, smoothstep(0.18, 0.75 + w * 0.3, h));
  return (mix(uGrd, up, smoothstep(-w, w, h)) + uSunC * 0.5 * pow(max(dot(d, uSunD), 0.0), mix(90.0, 4.0, r)) * (1.0 - r * 0.6)) * uEnvI;
}`;
// แทรกแสงสะท้อนท้องฟ้าเข้าในสมการ PBR ของเอนจิน (ส่วน split-sum คงเดิม)
const pbrFrag = fs => fs.replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  #if defined( RE_IndirectSpecular )
  { vec3 nW = inverseTransformDirection( geometry.normal, viewMatrix ), rv = reflect( - inverseTransformDirection( geometry.viewDir, viewMatrix ), nW );
    float ro = material.roughness; radiance += skyEnv( normalize( mix( rv, nW, ro * ro ) ), ro ); }
  #endif`);

// ── เงาสองระดับ (cascaded): ดวงอาทิตย์ดวงเดียวแต่มีแผนที่เงาใกล้ (คม) กับไกล (กว้าง) แล้วเกลี่ยรอยต่อ ──
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/#if \( NUM_DIR_LIGHTS > 0 \)[\s\S]*?#pragma unroll_loop_end\s*#endif/, `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], geometry, directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if ( directLight.visible && receiveShadow ) {
    vec3 cq = abs( vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w - 0.5 ); float cs = 1.0, ck = smoothstep( 0.41, 0.49, max( cq.x, cq.y ) );
    if ( ck < 1.0 ) cs = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
    #if NUM_DIR_LIGHT_SHADOWS > 1
    if ( ck > 0.0 ) cs = mix( cs, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ), ck );
    #else
    cs = mix( cs, 1.0, ck );
    #endif
    directLight.color *= cs;
  }
  #endif
  RE_Direct( directLight, geometry, material, reflectedLight );
#endif`);
// normal map ที่ละเอียดกว่าหนึ่งพิกเซลทำให้แสงสะท้อนแตกเป็นจุดกะพริบตอนหันกล้อง → แปลงส่วนนั้นเป็นความหยาบแทน
THREE.ShaderChunk.lights_physical_fragment = THREE.ShaderChunk.lights_physical_fragment.replace('vec3 dxy = max( abs( dFdx( geometryNormal ) ), abs( dFdy( geometryNormal ) ) );', 'vec3 dxy = max( abs( dFdx( normal ) ), abs( dFdy( normal ) ) ) * 0.9;');
if (!THREE.ShaderChunk.lights_physical_fragment.includes('dFdx( normal )')) console.error('THREE roughness patch missing');
// แสงตรงไล่นุ่มขึ้นเล็กน้อย คงอารมณ์ภาพวาดไว้โดยไม่ทิ้งฟิสิกส์
THREE.ShaderChunk.lights_physical_pars_fragment = THREE.ShaderChunk.lights_physical_pars_fragment.replace(/float dotNL\s*=\s*saturate\(\s*dot\(\s*geometry\.normal,\s*directLight\.direction\s*\)\s*\);\s*vec3 irradiance/, 'float dotNL = saturate( dot( geometry.normal, directLight.direction ) ); dotNL = mix( dotNL, smoothstep( 0.0, 0.55, dotNL ), 0.4 ); vec3 irradiance');
// หมอก: ไม่ทึบสนิท เขาไกลหลายกิโลจึงยังเห็นเป็นเงา (fogNear = ความทึบสูงสุด, fogFar = ระยะที่ทึบ 63%)
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogNear * (1.0 - exp(-pow(vFogDepth / fogFar, 1.35))));
#endif`;

// ── ตารางวัสดุ: [ความเป็นโลหะ, ความหยาบ, ผิว] ── ผิว: 1 เกล็ด 2 ขน/หนัง/ลายไม้ 3 ผ้าทอ 4 โลหะตี
const MATTER = {};
const matter = (hexes, m, r, s = 0) => hexes.forEach(h => { MATTER[h] = [m, r, s]; });
matter(['#e8b13a', '#ffe08a', '#d8a94a', '#f0c050', '#f0bf45', '#ecb840'], 0.72, 0.3, 4);   // ทอง
matter(['#c9d2da', '#f4fbff'], 0.95, 0.26, 4);                                              // เหล็ก
matter(['#fbf0d2', '#fffaf0', '#fff0cc'], 0, 0.34);                                          // งา
matter(['#1a0508', '#1a0c0c', '#ffe9b8', '#fff6e6'], 0, 0.1);                                // ลูกตา
matter(['#1b1216'], 0, 0.42, 2);                                                            // ผม
matter(['#c98a5e', '#f0b79a'], 0, 0.58);                                                     // ผิวคน
const DEFAULT_MATTER = [0, 0.8, 0];

function charUniforms() {
  return {
    uFlash: _num(0), uFlashCol: _col(1, 1, 1), uRim: _num(0.3), uRimCol: _col(1, 0.86, 0.6), uGlow: _num(1),
    uNT: _num(null), uNP: { value: new THREE.Vector4(0.5, 0.6, 0, 0) }, // normal map ผิวหลัก: ความถี่, ความแรง, ช่อง (0=RG 1=BA), ความแรงของส่วนที่ไม่ใช่ผิวหลัก
    uNT2: _num(null), uSfF: { value: new THREE.Vector4(5, 6, 9, 5) }, uSfK: { value: new THREE.Vector4(0.9, 0.7, 0.5, 0.4) },   // ผิวตามตารางวัสดุ: ความถี่และความแรงของผิว 1-4
    uPat: _num(0), uPatCol: _col(0, 0, 0), uSway: _num(0),
  };
}
const TRI_GLSL = `
vec3 triW(vec3 n){ vec3 w = pow(abs(n), vec3(4.0)); return w / (w.x + w.y + w.z); }
vec3 triN(vec2 a, vec2 b, vec2 c, vec3 w){ return vec3(0.0, a.y, a.x) * w.x + vec3(b.x, 0.0, b.y) * w.y + vec3(c.x, c.y, 0.0) * w.z; }`;
function pbrPatch(shader) {
  Object.assign(shader.uniforms, ENV, this.userData.u);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>
attribute float aGlow, aSf; attribute vec2 aMR; varying vec4 vG, vBind;
#if defined(NMAP) || defined(NMAP2)
varying vec3 vBN; varying mat3 vTB;
#endif
#ifdef SWAY
uniform float uT, uSway;
#endif`)
    // aGlow > 1.5 หมายถึง "ผิวหลักที่มีลวดลาย" ไม่ใช่ส่วนเรืองแสง
    .replace('#include <begin_vertex>', `#include <begin_vertex>
float isPat = step(1.5, aGlow); vG = vec4(aGlow * (1.0 - isPat), isPat, aMR); vBind = vec4(position, aSf);
#if defined(NMAP) || defined(NMAP2)
  // แกนของโมเดลใน view space หลังบิดกระดูก/วาง instance ใช้พา normal จากเทกซ์เจอร์ไปยังแสง
  vBN = normal;
  #if defined(USE_SKINNING)
    vTB = normalMatrix * mat3(skinMatrix);
  #elif defined(USE_INSTANCING)
    vTB = normalMatrix * mat3(instanceMatrix);
  #else
    vTB = normalMatrix;
  #endif
#endif
${SWAY_GLSL}`);
  shader.fragmentShader = pbrFrag(shader.fragmentShader)
    .replace('#include <common>', `#include <common>
varying vec4 vG, vBind; uniform float uFlash, uRim, uGlow, uPat; uniform vec3 uFlashCol, uRimCol, uPatCol;
#define vGlow vG.x
#define vPat vG.y
${SKYENV_GLSL}
#if defined(NMAP) || defined(NMAP2)
varying vec3 vBN; varying mat3 vTB; uniform sampler2D uNT, uNT2; uniform vec4 uNP, uSfF, uSfK;
vec2 nrmAt(vec2 p, float ba){ vec4 t = texture2D(uNT, p) * 2.0 - 1.0; return mix(t.rg, t.ba, ba); }
${TRI_GLSL}
#endif`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * vG.w;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * vG.z;')
    .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
#ifdef NMAP
      { // normal mapping แบบ triplanar ในพิกัดของโมเดล: ลายติดตัวแม้กระดูกขยับ ไม่ต้องมี UV
        vec3 w = triW(normalize(vBN)); float ba = uNP.w > 0.0 ? vPat : uNP.z, k = vPat > 0.5 ? uNP.y : uNP.w; vec3 q = vBind.xyz * uNP.x;
        if (k > 0.0) normal = normalize(normal + (vTB * triN(nrmAt(q.zy, ba), nrmAt(q.xz, ba), nrmAt(q.xy, ba), w)) / length(vTB[0]) * k);
      }
#endif
#ifdef NMAP2
      { // ผิวต่อชิ้นส่วนของชุดและอาวุธ: เกล็ด หนัง ผ้าทอ โลหะตี
        vec4 is = vec4(1.0 - step(0.5, abs(vBind.w - vec4(1.0, 2.0, 3.0, 4.0)))); vec3 w = triW(normalize(vBN)), q = vBind.xyz * dot(is, uSfF); float k = dot(is, uSfK), hi = is.z + is.w;
        vec4 a = mix(texture2D(uNT, q.zy), texture2D(uNT2, q.zy), hi), b = mix(texture2D(uNT, q.xz), texture2D(uNT2, q.xz), hi), c = mix(texture2D(uNT, q.xy), texture2D(uNT2, q.xy), hi);
        float ba = is.y + is.w; vec2 A = mix(a.rg, a.ba, ba) * 2.0 - 1.0, B = mix(b.rg, b.ba, ba) * 2.0 - 1.0, D = mix(c.rg, c.ba, ba) * 2.0 - 1.0;
        normal = normalize(normal + (vTB * triN(A, B, D, w)) / length(vTB[0]) * k);
      }
#endif`)
    .replace('#include <color_fragment>', `#include <color_fragment>
      float veins = 0.0;
      if (vPat > 0.5 && uPat > 0.5) {
        vec3 b = vBind.xyz;
        if (uPat < 1.5) {            // ลายดวงดอก
          vec2 q = vec2(b.z, b.y) * 1.7; q.x += 0.5 * mod(floor(q.y), 2.0);
          float r = length(fract(q) - 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, uPatCol, 0.5 * (smoothstep(0.2, 0.22, r) - smoothstep(0.31, 0.33, r) + 1.0 - smoothstep(0.08, 0.1, r)));
        } else if (uPat < 2.5) {     // เกล็ด / ขนซ้อน
          vec2 q = vec2(atan(b.x, b.y - 1.1) * 5.0, b.z * 2.6); q.x += 0.5 * mod(floor(q.y), 2.0);
          vec2 f = fract(q) - vec2(0.5, 0.0);
          float r = length(f * vec2(1.0, 0.95));
          diffuseColor.rgb = mix(diffuseColor.rgb, uPatCol, 0.55 * smoothstep(0.62, 0.75, r) + 0.2 * f.y);
        } else {                     // รอยแตกลาวา
          float n = sin(b.z * 1.7 + 1.5 * sin(b.y * 2.1 + b.x)) + sin(b.y * 2.3 + 1.6 * sin(b.z * 1.9 - b.x * 1.3)) + 0.35 * sin(b.z * 6.0 + b.y * 5.0);
          veins = 1.0 - smoothstep(0.05, 0.11, abs(n));
          diffuseColor.rgb = mix(diffuseColor.rgb, uPatCol, veins);
        }
      }`)
    .replace('#include <output_fragment>', `
      float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
      outgoingLight += uRimCol * smoothstep(0.25, 0.6, rim) * uRim * uAmb * (0.4 + 0.6 * diffuseColor.rgb);
      // ส่วนเรืองแสงให้ค่าเกิน 1 ได้ (HDR) เพื่อให้ฟุ้งในขั้นตอนหลังการเรนเดอร์
      float em = max(vGlow, veins * 0.9) * clamp(uGlow, 0.0, 1.0);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * (0.75 + uGlow * (0.45 + 0.45 * uNight)), em);
      outgoingLight = mix(outgoingLight, uFlashCol * 1.3, uFlash);
      #include <output_fragment>`);
}
// ใบไม้ไหวตามลม: ต้องใช้สูตรเดียวกันทั้งตัวต้นและเส้นขอบ
const SWAY_GLSL = `#if defined(SWAY) && defined(USE_INSTANCING)
{ vec2 o = instanceMatrix[3].xz; float y = max(transformed.y, 0.0), a = y * y * uSway;
  transformed.x += a * (sin(uT * 1.15 + o.x * 0.21 + o.y * 0.13) + 0.5 * sin(uT * 2.7 + o.x * 0.5 + position.z)); transformed.z += a * 0.8 * cos(uT * 0.95 + o.x * 0.17 + position.x * 0.8); }
#endif`;
// nmap: true = ผิวหลักแบบเดียว (อสูร หิน ต้นไม้), 2 = หลายผิวตามตารางวัสดุ (ชุด อาวุธ)
function pbrMat(u, nmap, sway) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  m.userData.u = u || charUniforms();
  if (nmap === 2) { m.defines.NMAP2 = ''; m.userData.u.uNT.value = normalTexture('scales', 'fur'); m.userData.u.uNT2.value = normalTexture('weave', 'hammer'); } else if (nmap) m.defines.NMAP = '';
  if (sway) m.defines.SWAY = '';
  m.onBeforeCompile = pbrPatch;
  return m;
}
