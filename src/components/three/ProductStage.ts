/**
 * ProductStage — a única cena WebGL da landing (arquitetura do PULSE + núcleo do Monster).
 *
 *  · Um canvas fixo, um renderer, um relógio (gsap.ticker) — sincronizado com as timelines.
 *  · Cinco rigs de garrafa (os protagonistas), montados sob demanda; texturas em cache.
 *  · Hero: pose em coordenadas de tela, deriva e assentamento da FlavorTransition, recorte por
 *    planos que passam pela câmera e pela borda do wipe (garrafa antiga e nova nunca se sobrepõem).
 *  · Scroll: a garrafa ativa sai da hero, passa atrás da faixa de benefícios, atravessa os quatro
 *    atos do storytelling (poses derivadas do progresso: reversível) e aterrissa no card do catálogo.
 *  · Renderização sob demanda, DPR adaptativo, pausa em aba oculta, perda de contexto tratada.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { HERO_FLAVORS, type HeroFlavor } from '../../data/heroFlavors';
import { journey } from '../../lib/journey';
import { clamp, easeInOut, smooth, lerp } from '../../lib/motion';
import { asset } from '../../lib/assets';
import { MittoBottle, getShadowTexture } from './MittoBottle';

const FOV = 20;
const CAM_Z = 14;
const rad = THREE.MathUtils.degToRad;

export const CHOREO = {
  exitTurn: 22, exitShift: 46, exitDuration: 0.62,
  enterTurn: 26, enterDelay: 0.3, enterDuration: 1.02,
  settleScale: 1.035, sweepDelay: 0.52, sweepDuration: 1.0,
  idleSway: 2, pointerYaw: 5, pointerPitch: 2,
};

interface Pose { x: number; y: number; h: number; rx: number; ry: number; rz: number; opacity: number }
const blank = (): Pose => ({ x: 0, y: 0, h: 0, rx: 0, ry: 0, rz: 0, opacity: 1 });
function mixPose(a: Pose, b: Pose, t: number, out: Pose) {
  out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.h = lerp(a.h, b.h, t);
  out.rx = lerp(a.rx, b.rx, t); out.ry = lerp(a.ry, b.ry, t); out.rz = lerp(a.rz, b.rz, t);
  out.opacity = lerp(a.opacity, b.opacity, t);
  return out;
}

/** Choreography state per rig, animated by GSAP (FlavorTransition). Units: px / rad. */
export interface RigMotion { yaw: number; shift: number; scale: number; lean: number; par: number; sweep: number; sweepAmt: number }

interface Rig {
  flavor: HeroFlavor;
  index: number;
  root: THREE.Group;
  pivot: THREE.Group;
  bottle: MittoBottle | null;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  plane: THREE.Plane;
  cm: RigMotion;
  pose: Pose;
  ready: Promise<void> | null;
  loaded: boolean;
}

/** Poses do storytelling em função do progresso (chaves interpoladas por smoothstep). */
interface Look { p: number; xo: number; yo: number; s: number; ry: number; rx: number; rz: number }
const LOOKS: Look[] = [
  { p: 0.0, xo: 0.2, yo: 0.0, s: 1.0, ry: -0.16, rx: 0.04, rz: -0.03 },
  { p: 0.17, xo: 0.2, yo: 0.0, s: 1.0, ry: -0.1, rx: 0.04, rz: -0.02 },
  { p: 0.3, xo: 0.14, yo: 0.12, s: 1.5, ry: -0.4, rx: 0.02, rz: 0 },
  { p: 0.44, xo: 0.15, yo: 0.1, s: 1.42, ry: 0.36, rx: 0.03, rz: 0.01 },
  { p: 0.58, xo: 0.2, yo: 0.0, s: 0.92, ry: 0.12, rx: 0.05, rz: 0.03 },
  { p: 0.76, xo: 0.2, yo: 0.0, s: 0.96, ry: -0.1, rx: 0.04, rz: -0.02 },
  { p: 0.9, xo: 0.2, yo: 0.0, s: 1.0, ry: 0, rx: 0.02, rz: 0 },
  { p: 1.0, xo: 0.2, yo: 0.0, s: 1.0, ry: 0, rx: 0.02, rz: 0 },
];
function lookAt(p: number): Look {
  let i = 1;
  while (i < LOOKS.length - 1 && p > LOOKS[i].p) i++;
  const a = LOOKS[i - 1], b = LOOKS[i];
  const t = smooth(a.p, b.p, p);
  return { p, xo: lerp(a.xo, b.xo, t), yo: lerp(a.yo, b.yo, t), s: lerp(a.s, b.s, t), ry: lerp(a.ry, b.ry, t), rx: lerp(a.rx, b.rx, t), rz: lerp(a.rz, b.rz, t) };
}

export interface StageOptions {
  reduced: boolean;
  onReady?: () => void;
  onLost?: () => void;
}

const texCache = new Map<string, Promise<THREE.Texture | null>>();
function loadTex(url: string) {
  const hit = texCache.get(url);
  if (hit) return hit;
  const p = new THREE.TextureLoader().loadAsync(asset(url)).catch(() => null);
  texCache.set(url, p);
  return p;
}

export class ProductStage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 60);
  private rigs: Rig[] = [];
  private key: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private rimColor = new THREE.Color();
  private opts: StageOptions;
  private vp = { w: 1, h: 1, mobile: false };
  private upp = 0.01;
  private disposed = false;
  private running = false;
  private lost = false;
  private pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  private tmpA = blank();
  private tmpB = blank();
  private tmpC = blank();
  private lastSig = '';
  private force = 2;
  private heroEl: HTMLElement | null = null;
  private heroTopDoc = 0;
  private heroH = 1;
  private cardImgs = new Map<string, HTMLElement>();
  private lastCardImg: HTMLElement | null = null;
  private dprCap = 2;
  private dpr = 2;
  private frameAvg = 16;
  private slow = 0;
  private fast = 0;
  private clipV = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  /** sabor exibido pela hero (fora de transições) */
  current = 0;
  /** transição em curso: dois rigs visíveis e recortados */
  wipe: { from: number; to: number; dir: number; c: number } | null = null;
  heroExit = 0;

  constructor(canvas: HTMLCanvasElement, opts: StageOptions) {
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: (window.devicePixelRatio || 1) < 1.6, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.localClippingEnabled = true;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // luz de estúdio neutra (não contamina o rótulo): ambiente + key frontal + rim colorido discreto
    this.scene.add(new THREE.AmbientLight(0xfffaf2, 1.78));
    this.key = new THREE.DirectionalLight(0xfff8ee, 1.2);
    this.key.position.set(-2.5, 3, 9);
    this.rimLight = new THREE.DirectionalLight(0xffffff, 0.7);
    this.rimLight.position.set(6, 2, -4);
    const fill = new THREE.DirectionalLight(0xfff6ea, 0.35);
    fill.position.set(5, -1, 6);
    this.scene.add(this.key, this.rimLight, fill);

    canvas.addEventListener('webglcontextlost', this.onLost);
    canvas.addEventListener('webglcontextrestored', this.onRestored);

    HERO_FLAVORS.forEach((flavor, index) => {
      const root = new THREE.Group();
      const pivot = new THREE.Group();
      root.add(pivot);
      root.visible = false;
      const shadowMat = new THREE.MeshBasicMaterial({ map: getShadowTexture(), transparent: true, depthWrite: false, opacity: 0 });
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat);
      shadow.renderOrder = -1;
      shadow.visible = false;
      this.scene.add(shadow, root);
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 0), 1);
      shadowMat.clippingPlanes = [plane];
      this.rigs.push({ flavor, index, root, pivot, bottle: null, shadow, shadowMat, plane, cm: { yaw: 0, shift: 0, scale: 1, lean: 0, par: 0, sweep: -2, sweepAmt: 0 }, pose: blank(), ready: null, loaded: false });
    });
    this.resize();
  }

  /* ---------------------------------------------------------------- carga */

  /** Monta o rig i (idempotente). */
  ensure(i: number) {
    const rig = this.rigs[i];
    if (rig.ready) return rig.ready;
    rig.ready = (async () => {
      const b = rig.flavor.bottle;
      const [body, cap] = await Promise.all([loadTex(b.body), loadTex(b.cap)]);
      if (this.disposed || !body) return;
      const bottle = new MittoBottle(b.meta, { body, cap }, rig.flavor.colors.rim, this.renderer.capabilities.getMaxAnisotropy());
      bottle.setClip([rig.plane]);
      rig.pivot.add(bottle.group);
      rig.bottle = bottle;
      // envia texturas e compila agora, não no primeiro quadro em que o sabor aparece
      this.renderer.initTexture(body);
      if (cap) this.renderer.initTexture(cap);
      const was = rig.root.visible;
      rig.root.visible = true;
      try { await this.renderer.compileAsync(this.scene, this.camera); } catch { this.renderer.compile(this.scene, this.camera); }
      rig.root.visible = was;
      rig.loaded = true;
      this.force = 3;
    })();
    return rig.ready;
  }

  isLoaded(i: number) { return this.rigs[i]?.loaded ?? false; }

  async load(first: number) {
    await this.ensure(first);
    if (this.disposed) return;
    this.setRim(first, true);
    this.measure();
    this.opts.onReady?.();
    // vizinhos primeiro, depois o restante, sem disputar a abertura
    const order = [1, -1, 2, -2].map((d) => (first + d + HERO_FLAVORS.length) % HERO_FLAVORS.length);
    const idle = (fn: () => void) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 400));
    idle(async () => { for (const i of order) { if (this.disposed) return; await this.ensure(i); } });
  }

  /* --------------------------------------------------------------- layout */

  measure() {
    this.heroEl = document.getElementById('hero');
    if (this.heroEl) {
      const r = this.heroEl.getBoundingClientRect();
      this.heroTopDoc = r.top + window.scrollY;
      this.heroH = r.height || this.vp.h;
    }
    this.cardImgs.clear();
    document.querySelectorAll<HTMLElement>('[data-card-slot]').forEach((slot) => {
      const img = slot.querySelector<HTMLElement>('img');
      if (img) this.cardImgs.set(slot.dataset.cardSlot!, img);
    });
    this.force = 2;
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    const mobile = w < 760;
    this.vp = { w, h, mobile };
    this.dprCap = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2);
    this.dpr = Math.max(1, Math.min(this.dpr, this.dprCap) || this.dprCap);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.position.set(0, 0, CAM_Z);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.upp = (2 * CAM_Z * Math.tan(rad(FOV / 2))) / h;
    this.measure();
  }

  /** altura da garrafa na hero (px) */
  heroBottleH() {
    const { w, h, mobile } = this.vp;
    if (mobile) return Math.min(h * 0.5, w * 1.28);
    return Math.min(h * 0.7, 790);
  }
  heroCenterFrac() { return this.vp.mobile ? 0.5 : 0.53; }

  /* ------------------------------------------------------------ hero state */

  rigMotion(i: number) { return this.rigs[i].cm; }

  setCurrent(i: number) {
    this.current = i;
    this.wipe = null;
    this.rigs.forEach((r) => {
      this.resetRig(r);
    });
    this.setRim(i, true);
    this.force = 2;
  }

  private resetRig(r: Rig) {
    Object.assign(r.cm, { yaw: 0, shift: 0, scale: 1, lean: 0, par: 0, sweep: -2, sweepAmt: 0 });
    r.plane.normal.set(0, 0, 0);
    r.plane.constant = 1;
  }

  beginWipe(from: number, to: number, dir: number) {
    this.wipe = { from, to, dir, c: 0 };
    const B = this.rigs[to].cm;
    Object.assign(B, { yaw: dir * rad(CHOREO.enterTurn), shift: 0, scale: CHOREO.settleScale, lean: dir * rad(2.5), sweep: -2, sweepAmt: 0 });
    this.setRim(to, false);
  }

  /** c = cobertura 0..1 da varredura; posiciona os planos de corte */
  setWipe(c: number) {
    if (!this.wipe) return;
    this.wipe.c = c;
    const { from, to, dir } = this.wipe;
    const ndc = dir > 0 ? 1 - 2 * c : 2 * c - 1;
    this.clip(this.rigs[from].plane, dir > 0 ? 'left' : 'right', ndc);
    this.clip(this.rigs[to].plane, dir > 0 ? 'right' : 'left', ndc);
    this.force = 1;
  }

  endWipe(to: number) {
    const w = this.wipe;
    if (w) this.resetRig(this.rigs[w.from]);
    const B = this.rigs[to].cm;
    B.par = 0;
    this.rigs[to].plane.normal.set(0, 0, 0);
    this.rigs[to].plane.constant = 1;
    this.current = to;
    this.wipe = null;
    this.force = 2;
  }

  private clip(pl: THREE.Plane, keep: 'left' | 'right', ndcX: number) {
    const cam = this.camera, v = this.clipV;
    v[0].set(ndcX, -1, 0.5).unproject(cam);
    v[1].set(ndcX, 1, 0.5).unproject(cam);
    pl.setFromCoplanarPoints(cam.position, v[0], v[1]);
    v[2].set(ndcX - 0.3, 0, 0.5).unproject(cam);
    if ((keep === 'left') !== pl.distanceToPoint(v[2]) > 0) pl.negate();
  }

  private rimTween: gsap.core.Tween | null = null;
  private setRim(i: number, instant: boolean) {
    const target = new THREE.Color(HERO_FLAVORS[i].colors.rim);
    this.rimTween?.kill();
    if (instant) { this.rimColor.copy(target); return; }
    const c = { r: this.rimColor.r, g: this.rimColor.g, b: this.rimColor.b };
    this.rimTween = gsap.to(c, { r: target.r, g: target.g, b: target.b, duration: 0.7, ease: 'power2.out', delay: 0.25, onUpdate: () => { this.rimColor.setRGB(c.r, c.g, c.b); this.force = 1; } });
  }

  setPointer(nx: number, ny: number) { this.pointer.x = nx; this.pointer.y = ny; }

  /** Clique na hero acertou a garrafa? */
  pick(clientX: number, clientY: number) {
    const rig = this.rigs[this.current];
    if (!rig.bottle || !rig.root.visible) return false;
    this.ndc.set((clientX / this.vp.w) * 2 - 1, -(clientY / this.vp.h) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.camera);
    return this.raycaster.intersectObject(rig.root, true).length > 0;
  }

  /* ----------------------------------------------------------------- loop */

  start() {
    if (this.running || this.disposed) return;
    this.running = true;
    this.force = 2;
    gsap.ticker.add(this.tick);
  }
  stop() {
    this.running = false;
    gsap.ticker.remove(this.tick);
  }

  private onLost = (e: Event) => { e.preventDefault(); this.lost = true; this.opts.onLost?.(); };
  private onRestored = () => { this.lost = false; this.force = 3; };

  private cardTarget(productId: string, aspect: number, out: Pose): HTMLElement | null {
    let img = this.cardImgs.get(productId) ?? null;
    if (!img || !img.isConnected) {
      this.measure();
      img = this.cardImgs.get(productId) ?? null;
      if (!img) return null;
    }
    const r = img.getBoundingClientRect();
    if (!r.width) return null;
    // packshot 4:5 com o produto ocupando ~90% da altura
    const h = Math.min(r.height * 0.86, (r.width * 0.86) / aspect);
    out.x = r.left + r.width / 2 - this.vp.w / 2;
    out.y = r.top + r.height * 0.51 - this.vp.h / 2;
    out.h = h;
    out.rx = 0; out.ry = 0; out.rz = 0; out.opacity = 1;
    return img;
  }

  private tick = (time: number, deltaMs: number) => {
    if (this.lost || this.disposed) return;
    this.frame(time, deltaMs);
  };

  private frame(t: number, deltaMs: number) {
    const vp = this.vp;
    const reduced = this.opts.reduced;
    const sy = window.scrollY;
    const heroTop = this.heroTopDoc - sy;
    const e = clamp(-heroTop / this.heroH);
    this.heroExit = e;

    const p = journey.story;
    const storyStart = journey.storyReady ? Math.max(1, journey.storyStart) : this.heroH * 1.4;
    // mistura hero → storytelling, ao rolar até o início do pin
    const m = reduced ? 0 : easeInOut(clamp(sy / storyStart));

    // aterrissagem no card do catálogo
    const active = this.rigs[this.current];
    let c = 0;
    let fadeOut = 0;
    let cardImg: HTMLElement | null = null;
    const nearCatalog = journey.storyReady && sy > journey.storyEnd - vp.h * 0.2;
    if (!reduced && nearCatalog) {
      cardImg = this.cardTarget(active.flavor.productId, active.flavor.bottle.meta.aspect, this.tmpC);
      if (cardImg) {
        const land = this.tmpC.y + sy;
        const start = journey.storyEnd;
        c = land > start ? clamp((sy - start) / (land - start)) : sy >= start ? 1 : 0;
      } else {
        // filtro excluiu o sabor ativo: saída elegante em vez de saltar para outro card
        fadeOut = smooth(0, vp.h * 0.45, sy - journey.storyEnd);
      }
    }
    if (this.lastCardImg && this.lastCardImg !== cardImg) { this.lastCardImg.style.opacity = ''; this.lastCardImg = null; }
    if (cardImg) {
      const op = smooth(0.9, 0.995, c);
      const val = op >= 0.999 ? '' : op.toFixed(3);
      if (cardImg.style.opacity !== val) cardImg.style.opacity = val;
      this.lastCardImg = cardImg;
    }

    const canvas = this.renderer.domElement;
    const reducedGone = reduced && e >= 0.98;
    const gone = reducedGone || c >= 0.999 || fadeOut >= 0.999;
    if (gone) {
      if (canvas.style.visibility !== 'hidden') canvas.style.visibility = 'hidden';
      return;
    }
    if (canvas.style.visibility === 'hidden') { canvas.style.visibility = ''; this.force = 2; }

    const dt = Math.min(0.05, deltaMs / 1000);
    const pk = 1 - Math.pow(0.003, dt);
    this.pointer.sx += (this.pointer.x - this.pointer.sx) * pk;
    this.pointer.sy += (this.pointer.y - this.pointer.sy) * pk;

    const heroVisible = e < 1;
    const idle = !reduced && heroVisible && m < 0.02;
    const sig = `${sy}|${p.toFixed(4)}|${this.pointer.sx.toFixed(3)}|${this.pointer.sy.toFixed(3)}|${this.current}|${vp.w}x${vp.h}|${this.rimColor.getHexString()}`;
    if (!idle && !this.wipe && this.force <= 0 && sig === this.lastSig) return;
    this.lastSig = sig;
    if (this.force > 0) this.force--;

    const baseH = this.heroBottleH();
    const cy = this.heroH * this.heroCenterFrac() - vp.h / 2;
    const look = lookAt(p);
    const story = this.tmpB;
    story.x = vp.mobile ? 0 : vp.w * look.xo;
    story.y = vp.mobile ? -vp.h * 0.12 + vp.h * look.yo * 0.6 : vp.h * look.yo;
    story.h = (vp.mobile ? Math.min(vp.h * 0.44, vp.w * 1.1) : Math.min(vp.h * 0.72, 820)) * look.s;
    story.rx = look.rx; story.ry = look.ry; story.rz = look.rz; story.opacity = 1;
    // passagem atrás da faixa de benefícios: arco discreto e meia-volta frontal limitada
    const arc = Math.sin(Math.PI * m);

    for (const rig of this.rigs) {
      const isActive = rig.index === this.current;
      const inWipe = !!this.wipe && (rig.index === this.wipe.from || rig.index === this.wipe.to);
      const show = rig.loaded && (isActive || (inWipe && e < 1));
      if (!show) {
        if (rig.root.visible) { rig.root.visible = false; rig.shadow.visible = false; }
        continue;
      }
      const cm = rig.cm;
      const scale = rig.flavor.bottle.scale;
      const hero = this.tmpA;
      hero.x = cm.par + cm.shift;
      hero.y = cy;
      hero.h = baseH * scale * cm.scale;
      hero.rx = 0.045;
      hero.ry = cm.yaw;
      hero.rz = cm.lean;
      hero.opacity = 1;
      if (!reduced) {
        const k = 1 - m;
        hero.ry += (rad(CHOREO.idleSway) * Math.sin(t * 0.9) + rad(CHOREO.pointerYaw) * this.pointer.sx) * k;
        hero.rx += rad(CHOREO.pointerPitch) * -this.pointer.sy * k;
        hero.y += Math.sin(t * 1.1) * hero.h * 0.006 * k;
      }

      let out: Pose;
      if (isActive && !this.wipe) {
        if (c > 0) {
          mixPose(story, this.tmpC, easeInOut(c), rig.pose);
        } else if (m > 0) {
          if (p > 0) Object.assign(rig.pose, story);
          else {
            mixPose(hero, story, m, rig.pose);
            rig.pose.ry += arc * 0.32;
            rig.pose.h *= 1 - arc * 0.12;
          }
        } else Object.assign(rig.pose, hero);
        if (reduced) rig.pose.opacity = 1 - smooth(0, 0.6, e);
        rig.pose.opacity *= 1 - fadeOut;
        out = rig.pose;
      } else {
        out = Object.assign(rig.pose, hero);
      }
      // limite frontal: nunca mostrar a área sem fotografia
      out.ry = clamp(out.ry, -rad(32), rad(32));
      this.applyPose(rig, out);
    }

    this.rimLight.color.copy(this.rimColor);
    const t0 = performance.now();
    this.renderer.render(this.scene, this.camera);
    this.adapt(deltaMs > 0 && deltaMs < 200 ? deltaMs : performance.now() - t0);
  }

  private applyPose(rig: Rig, p: Pose) {
    const u = this.upp;
    const visible = p.opacity > 0.01 && p.h > 2;
    rig.root.visible = visible;
    rig.shadow.visible = visible;
    if (!visible || !rig.bottle) return;
    const s = p.h * u;
    rig.root.position.set(p.x * u, -p.y * u, 0);
    rig.root.scale.setScalar(s);
    rig.pivot.rotation.set(p.rx, p.ry, p.rz, 'YXZ');
    rig.bottle.setOpacity(p.opacity);
    rig.bottle.setRim(this.rimColor);
    rig.bottle.setSweep(rig.cm.sweep, rig.cm.sweepAmt);
    const w = s * rig.bottle.aspect;
    rig.shadow.position.set(p.x * u + w * 0.08, -p.y * u - s * 0.5, -s * 0.4);
    rig.shadow.scale.set(w * 1.9, s * 0.11, 1);
    rig.shadowMat.opacity = 0.42 * p.opacity;
  }

  private adapt(ms: number) {
    this.frameAvg = this.frameAvg * 0.92 + ms * 0.08;
    if (this.frameAvg > 24) { this.slow++; this.fast = 0; } else if (this.frameAvg < 14) { this.fast++; this.slow = 0; } else { this.slow = 0; this.fast = 0; }
    if (this.slow > 45 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.vp.w, this.vp.h, false);
      this.slow = 0;
    } else if (this.fast > 300 && this.dpr < this.dprCap) {
      this.dpr = Math.min(this.dprCap, this.dpr + 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.renderer.setSize(this.vp.w, this.vp.h, false);
      this.fast = 0;
    }
  }

  /** DEV: um quadro síncrono para inspeção */
  frameNow() { this.force = 2; this.frame(performance.now() / 1000, 16); }

  dispose() {
    this.disposed = true;
    this.stop();
    this.rimTween?.kill();
    if (this.lastCardImg) this.lastCardImg.style.opacity = '';
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.onLost);
    canvas.removeEventListener('webglcontextrestored', this.onRestored);
    for (const r of this.rigs) {
      r.bottle?.dispose();
      r.shadow.geometry.dispose();
      r.shadowMat.dispose();
    }
    texCache.forEach((p) => p.then((t) => t?.dispose()));
    texCache.clear();
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
