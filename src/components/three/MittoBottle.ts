/**
 * MittoBottle — garrafa de vidro Mitto modelada por revolução (método do can.js do Monster,
 * refeito para vidro). Unidade: altura da garrafa = 1; origem no centro; frente do rótulo em +Z.
 *
 * Camadas separadas:
 *  · corpo (líquido visto através do vidro + rótulo opaco) — textura desenrolada da foto frontal,
 *    com materiais distintos para a faixa do rótulo e para o líquido;
 *  · gargalo de vidro vazio — transparência real (alfa desmultiplicado no preparo) + face interna;
 *  · menisco discreto no nível do líquido;
 *  · tampa metálica pintada, com textura desenrolada da própria foto e topo modelado;
 *  · casca de vidro externa: fresnel, softboxes de estúdio e reflexo de varredura (shader leve,
 *    sem transmissão: o fundo é DOM e a transmissão real só escureceria o vidro).
 * O verso não existe nas fotos: a textura recebe a cor de cada linha fora de ±70° e o palco
 * limita os giros a rotações frontais parciais.
 */
import * as THREE from 'three';
import type { BottleMeta } from '../../data/heroFlavors';

const TAU = Math.PI * 2;
const SEG = 128;

export interface BottleTextures {
  body: THREE.Texture;
  cap: THREE.Texture | null;
}

const GLASS_VERT = /* glsl */ `
  #include <common>
  #include <clipping_planes_pars_vertex>
  varying vec3 vN;
  varying vec3 vV;
  varying float vH;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mvPosition.xyz);
    vH = position.y + 0.5;
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }
`;

const GLASS_FRAG = /* glsl */ `
  #include <common>
  #include <clipping_planes_pars_fragment>
  uniform vec3 uEdge;
  uniform vec3 uRim;
  uniform float uSweep;
  uniform float uSweepAmt;
  uniform float uOpacity;
  uniform vec2 uLabel;
  varying vec3 vN;
  varying vec3 vV;
  varying float vH;
  void main() {
    #include <clipping_planes_fragment>
    vec3 n = normalize(vN);
    float ndv = clamp(abs(dot(n, normalize(vV))), 0.0, 1.0);
    float fres = pow(1.0 - ndv, 2.6);
    // softboxes verticais fixas no estúdio (espaço de visão): reflexos que não giram com a garrafa
    float key = smoothstep(0.16, 0.0, abs(n.x + 0.5)) * smoothstep(0.0, 0.25, 1.0 - abs(n.y));
    float fill = smoothstep(0.09, 0.0, abs(n.x - 0.68)) * 0.55;
    float top = smoothstep(0.55, 0.95, n.y) * 0.35;
    float sweep = smoothstep(0.12, 0.0, abs(n.x - uSweep)) * uSweepAmt;
    float onLabel = step(uLabel.x, vH) * step(vH, uLabel.y);
    float hl = (key * 0.42 + fill * 0.7 + top * 0.8) * mix(1.0, 0.36, onLabel) + sweep * 0.8;
    // borda: vidro grosso escurece e tinge a silhueta; rim colorido pela luz do sabor
    float edge = smoothstep(0.55, 1.0, fres);
    vec3 col = mix(uEdge, uRim, smoothstep(0.75, 1.0, fres) * 0.65);
    // reflexo em tom de estúdio quente, nunca branco puro nem estourado
    col = mix(col, vec3(0.94, 0.92, 0.88), clamp(hl * 1.25, 0.0, 1.0));
    float a = max(edge * 0.5, clamp(hl * 0.8, 0.0, 0.58));
    gl_FragColor = vec4(col, a * uOpacity);
    #include <colorspace_fragment>
  }
`;

export class MittoBottle {
  readonly group = new THREE.Group();
  readonly aspect: number;
  private meta: BottleMeta;
  private geos: THREE.BufferGeometry[] = [];
  private mats: THREE.Material[] = [];
  readonly glass: THREE.ShaderMaterial;
  private liquidColor: THREE.Color;

  constructor(meta: BottleMeta, tex: BottleTextures, rim: string, anisotropy: number) {
    this.meta = meta;
    this.aspect = meta.aspect;
    this.group.name = 'MittoBottle';
    this.liquidColor = new THREE.Color(meta.liquid);

    tex.body.colorSpace = THREE.SRGBColorSpace;
    tex.body.anisotropy = Math.min(8, anisotropy);
    tex.body.wrapS = THREE.RepeatWrapping;
    if (tex.cap) {
      tex.cap.colorSpace = THREE.SRGBColorSpace;
      tex.cap.anisotropy = Math.min(4, anisotropy);
      tex.cap.wrapS = THREE.RepeatWrapping;
    }

    const { cap, labelTop, labelBottom } = meta;
    // gargalo: do líquido até a tampa; se a detecção colar no ombro, usa um mínimo plausível
    const fill = Math.min(meta.fill, cap - 0.02);

    const liquidMat = new THREE.MeshPhysicalMaterial({
      map: tex.body, color: 0xd2cdc6, roughness: 0.24, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.22,
      envMapIntensity: 0.38, transparent: true, alphaTest: 0.02,
    });
    const labelMat = new THREE.MeshPhysicalMaterial({
      map: tex.body, roughness: 0.46, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3,
      envMapIntensity: 0.32, sheen: 0.15,
    });
    const neckMat = new THREE.MeshPhysicalMaterial({
      map: tex.body, roughness: 0.1, metalness: 0, transparent: true, depthWrite: false,
      envMapIntensity: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.08,
    });
    const neckBackMat = neckMat.clone();
    neckBackMat.side = THREE.BackSide;
    neckBackMat.opacity = 0.55;
    const capMat = new THREE.MeshPhysicalMaterial({
      map: tex.cap, color: tex.cap ? 0xffffff : new THREE.Color(meta.label), roughness: 0.34, metalness: 0.35,
      clearcoat: 0.6, clearcoatRoughness: 0.18, envMapIntensity: 0.7,
    });
    const capTopMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(meta.label).multiplyScalar(0.85), roughness: 0.3, metalness: 0.45, clearcoat: 0.7, clearcoatRoughness: 0.15,
    });
    const meniscusMat = new THREE.MeshPhysicalMaterial({
      color: this.liquidColor.clone().lerp(new THREE.Color('#ffffff'), 0.18), roughness: 0.12, transparent: true, opacity: 0.92,
    });
    this.glass = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERT,
      fragmentShader: GLASS_FRAG,
      transparent: true,
      depthWrite: false,
      clipping: true,
      uniforms: {
        uEdge: { value: this.liquidColor.clone().multiplyScalar(0.32) },
        uRim: { value: new THREE.Color(rim) },
        uSweep: { value: -2 },
        uSweepAmt: { value: 0 },
        uOpacity: { value: 1 },
        uLabel: { value: new THREE.Vector2(labelBottom, labelTop) },
      },
    });
    this.mats.push(liquidMat, labelMat, neckMat, neckBackMat, capMat, capTopMat, meniscusMat, this.glass);

    // corpo: v da textura = f / cap (a textura vai da base até a tampa)
    const bodyV = (f: number) => f / cap;
    const lower = this.lathe(0.004, labelBottom, liquidMat, bodyV, 1);
    const label = this.lathe(labelBottom, labelTop, labelMat, bodyV, 1.004);
    const upper = this.lathe(labelTop, fill, liquidMat, bodyV, 1);
    const neck = this.lathe(fill, cap, neckMat, bodyV, 1);
    const neckBack = this.lathe(fill, cap, neckBackMat, bodyV, 0.985);
    neck.renderOrder = 3;
    neckBack.renderOrder = 2;
    lower.name = 'liquid-lower'; upper.name = 'liquid-upper'; label.name = 'label';

    // fundo: disco levemente côncavo
    const bottomPts = [new THREE.Vector2(0, -0.5 + 0.012), new THREE.Vector2(this.r(0.004) * 0.8, -0.5 + 0.004), new THREE.Vector2(this.r(0.004), -0.5 + 0.004)];
    this.addLathe(bottomPts, liquidMat, null);

    // menisco: disco do nível do líquido, visível pelo vidro do gargalo
    const mR = this.r(fill) * 0.95;
    const mGeo = new THREE.CircleGeometry(mR, 48);
    mGeo.rotateX(-Math.PI / 2);
    const men = new THREE.Mesh(mGeo, meniscusMat);
    men.position.y = fill - 0.5;
    men.renderOrder = 1;
    this.group.add(men);
    this.geos.push(mGeo);

    // tampa: textura desenrolada da própria foto + topo
    const capV = (f: number) => (f - cap) / (1 - cap);
    this.lathe(cap, 0.996, capMat, capV, 1.004);
    const topR = this.r(0.996) * 1.004;
    const topPts = [new THREE.Vector2(topR, 0.496), new THREE.Vector2(topR * 0.96, 0.5), new THREE.Vector2(0, 0.501)];
    this.addLathe(topPts, capTopMat, null);

    // casca de vidro (externa) sobre o corpo e o gargalo
    const shell = this.lathe(0.006, cap, this.glass, null, 1.012);
    shell.renderOrder = 5;
  }

  /** raio relativo (unidade = altura) na fração f da altura */
  r(f: number) {
    const p = this.meta.profile, n = p.length - 1;
    const x = Math.min(n, Math.max(0, f * n)), i = Math.floor(x), t = x - i;
    return i >= n ? p[n] : p[i] * (1 - t) + p[i + 1] * t;
  }

  private lathe(f0: number, f1: number, mat: THREE.Material, v: ((f: number) => number) | null, scale: number) {
    const pts: THREE.Vector2[] = [];
    const steps = Math.max(4, Math.ceil((f1 - f0) / 0.006));
    for (let k = 0; k <= steps; k++) {
      const f = f0 + ((f1 - f0) * k) / steps;
      pts.push(new THREE.Vector2(this.r(f) * scale, f - 0.5));
    }
    return this.addLathe(pts, mat, v);
  }

  private addLathe(pts: THREE.Vector2[], mat: THREE.Material, v: ((f: number) => number) | null) {
    const g = new THREE.LatheGeometry(pts, SEG, -Math.PI, TAU);
    if (v) {
      const uv = g.attributes.uv, pos = g.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setY(i, v(pos.getY(i) + 0.5));
      uv.needsUpdate = true;
    }
    const m = new THREE.Mesh(g, mat);
    this.group.add(m);
    this.geos.push(g);
    return m;
  }

  setClip(planes: THREE.Plane[]) {
    for (const m of this.mats) m.clippingPlanes = planes;
  }

  setRim(color: THREE.Color) {
    (this.glass.uniforms.uRim.value as THREE.Color).copy(color);
  }

  setSweep(x: number, amt: number) {
    this.glass.uniforms.uSweep.value = x;
    this.glass.uniforms.uSweepAmt.value = amt;
  }

  setOpacity(o: number) {
    for (const m of this.mats) {
      if (m === this.glass) { this.glass.uniforms.uOpacity.value = o; continue; }
      const mm = m as THREE.MeshPhysicalMaterial;
      const base = (mm.userData.baseOpacity ??= mm.opacity);
      const wasT = (mm.userData.baseTransparent ??= mm.transparent);
      mm.opacity = base * o;
      const tr = wasT || o < 0.999;
      if (mm.transparent !== tr) { mm.transparent = tr; mm.needsUpdate = true; }
    }
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
  }
}

/** Sombra de contato: textura radial gerada uma vez. */
let shadowTex: THREE.Texture | null = null;
export function getShadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(10,8,30,.75)');
  grd.addColorStop(0.45, 'rgba(10,8,30,.32)');
  grd.addColorStop(1, 'rgba(10,8,30,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}
