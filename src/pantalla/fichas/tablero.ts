import * as THREE from 'three';
import { crearEscenario, granito } from './escenario';
import { acomoda, ALTO, crearFichas, crearMoneda, GRUESO, PASO, type Pieza } from './fichas';

export interface Ficha {
  cae: boolean;
  /** Debía caer y el banco la dejó en pie. */
  mal: boolean;
  /** Qué parte de la cuota se queda el banco, de 0 a 1. */
  banco: number;
}

export interface Vista {
  fichas: Ficha[];
  /** Muestra la moneda que empuja. */
  paga: boolean;
  /** La ficha que tiembla para invitar a empujarla. */
  invita: number | null;
}

interface Opciones {
  lienzo: HTMLCanvasElement;
  hueco: HTMLElement;
  meses: (number | null)[];
  /** `arrastra` es true mientras el dedo pasa por encima de las fichas. */
  alTocar?: ((ficha: number, arrastra: boolean) => void) | undefined;
  /** Dónde está la ficha que invita, en píxeles del lienzo. */
  alInvitar?: ((x: number, y: number) => void) | undefined;
}

const ALCANCE = 70;
const angosto = () => innerWidth < 900;

/** El tablero de fichas. Se empujan con el dedo y caen en cadena hasta la última. */
export function crearTablero({ lienzo, hueco, meses, alTocar, alInvitar }: Opciones) {
  const n = meses.length;
  const piezas: Pieza[] = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), giro: 0, ang: 0, vel: 0, meta: 0, espera: 0, rojez: 0, mal: false, banda: 0, bandaMeta: 0 }));
  let era = angosto();
  acomoda(piezas, era);
  const reposo = Math.PI / 2 - Math.asin(GRUESO / PASO);
  const grano = granito();
  const { mallas, cuerpos, pinta } = crearFichas(n, meses, grano);
  const moneda = crearMoneda();
  const vuelo = { t: 1, de: new THREE.Vector3(), a: new THREE.Vector3() };
  let vista: Vista = { fichas: [], paga: false, invita: null };
  let reloj = 0;

  const e = crearEscenario({
    lienzo,
    hueco,
    puntos: () => piezas.flatMap((f) => [-0.6, 0.6].flatMap((d) => [0, ALTO].map((y) => new THREE.Vector3(f.p.x + d, y, f.p.z + d)))),
    desde: () => (angosto() ? new THREE.Vector3(0.05, 0.98, 1) : new THREE.Vector3(0.35, 0.95, 1)),
    dibuja,
    alEncuadrar: avisa,
  });
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0c7480', roughness: 0.95, roughnessMap: grano, bumpMap: grano, bumpScale: 0.6 }));
  tela.receiveShadow = true;
  const largo = Math.max(7, ...piezas.map((f) => Math.hypot(f.p.x, f.p.z) + 2));
  const sol = new THREE.DirectionalLight('#fff0d2', 1.5);
  sol.position.set(-6, 9, 3.5).multiplyScalar(largo / 7);
  sol.castShadow = true;
  sol.shadow.mapSize.setScalar(angosto() ? 1024 : 2048);
  sol.shadow.radius = 5;
  sol.shadow.normalBias = 0.02;
  Object.assign(sol.shadow.camera, { left: -largo, right: largo, top: largo, bottom: -largo, near: 0.5, far: largo * 5 });
  const foco = new THREE.SpotLight('#fff3da', 420 * (largo / 7) ** 2, 0, 0.42, 1);
  foco.position.set(-5, 12, 5).multiplyScalar(largo / 7);
  const fria = new THREE.DirectionalLight('#86c8ff', 0.5);
  fria.position.set(7, 4, -5);
  e.escena.add(tela, ...mallas, moneda, sol, foco, fria);

  function avisa() {
    if (era !== angosto()) {
      era = angosto();
      acomoda(piezas, era);
      apunta(false);
    }
    const f = vista.invita === null ? null : piezas[vista.invita];
    if (f) alInvitar?.(...enPantalla(f, ALTO * 1.05));
  }
  function enPantalla(f: Pieza, alto: number): [number, number] {
    const v = new THREE.Vector3(f.p.x, f.p.y + alto, f.p.z).project(e.camara);
    return [((v.x + 1) / 2) * lienzo.clientWidth, ((1 - v.y) / 2) * lienzo.clientHeight];
  }

  function mueve(f: Pieza, dt: number): boolean {
    if (dt > 1) {
      Object.assign(f, { ang: f.meta, vel: 0, espera: 0, rojez: Number(f.mal), banda: f.bandaMeta });
      return false;
    }
    f.rojez += (Number(f.mal) - f.rojez) * Math.min(1, dt * 6);
    f.banda += (f.bandaMeta - f.banda) * Math.min(1, dt * 5);
    const cambiaColor = Math.abs(Number(f.mal) - f.rojez) > 0.004 || Math.abs(f.bandaMeta - f.banda) > 0.002;
    if (f.espera > 0) {
      f.espera -= dt;
      return true;
    }
    for (let k = 0; k < 3; k++) {
      const h = dt / 3;
      const cayendo = f.meta > f.ang;
      f.vel += (cayendo ? 2.2 + Math.sin(f.ang) * 21 : (f.meta - f.ang) * 90 - f.vel * 15) * h;
      f.ang += f.vel * h;
      if (cayendo && f.ang > f.meta) {
        f.ang = f.meta;
        f.vel = f.vel > 0.9 ? -f.vel * 0.16 : 0;
      }
    }
    return cambiaColor || Math.abs(f.vel) > 0.004 || Math.abs(f.meta - f.ang) > 0.001;
  }

  function dibuja(dt: number): boolean {
    reloj += Math.min(dt, 1);
    let vivo = false;
    for (const f of piezas) vivo = mueve(f, dt) || vivo;
    const invitada = vista.invita === null || dt > 1 ? undefined : piezas[vista.invita];
    if (invitada && !invitada.meta) {
      const pulso = reloj % 2.2;
      invitada.ang = pulso < 0.7 ? Math.max(0, Math.sin(pulso * 13.5)) * 0.13 * (1 - pulso / 0.7) : 0;
      invitada.vel = 0;
      vivo = true;
    }
    pinta(piezas);
    if (vuelo.t < 1) {
      vuelo.t = Math.min(1, vuelo.t + dt / 0.75);
      vivo = true;
    }
    const { t } = vuelo;
    moneda.visible = vista.paga;
    moneda.position.lerpVectors(vuelo.de, vuelo.a, t);
    moneda.position.y = 0.07 + (t < 0.55 ? (1 - (t / 0.55) ** 2) * 5 : Math.sin(((t - 0.55) / 0.45) * Math.PI) * 0.45);
    moneda.rotation.set((1 - t) * 7, -0.2, (1 - t) * 2.4);
    return vivo;
  }

  function apunta(conMoneda: boolean) {
    const antes = piezas.map((f) => f.meta > 0);
    let [caen, suben] = [0, 0];
    piezas.forEach((f, i) => {
      const { cae, mal, banco } = vista.fichas[i]!;
      f.mal = mal;
      f.bandaMeta = mal ? 0 : banco;
      f.meta = !cae ? 0 : i === n - 1 ? Math.PI / 2 : i === n - 2 ? (reposo + Math.PI / 2) / 2 : reposo;
      if (cae !== antes[i]) f.espera = cae ? (conMoneda ? 0.28 : 0) + caen++ * 0.05 : suben++ * 0.035;
    });
    const primera = vista.fichas.findIndex((f) => f.cae || f.mal);
    const borde = piezas[primera];
    if (borde && vista.paga) {
      const lado = new THREE.Vector3(Math.cos(borde.giro), 0, -Math.sin(borde.giro)).multiplyScalar(borde.p.x > 0 ? -1.25 : 1.25);
      vuelo.de.copy(borde.p);
      vuelo.a.copy(borde.p).add(lado);
      vuelo.t = conMoneda ? 0 : 1;
    }
  }

  const rayo = new THREE.Raycaster();
  function cual(ev: PointerEvent): number | null {
    const c = lienzo.getBoundingClientRect();
    const [x, y] = [ev.clientX - c.left, ev.clientY - c.top];
    cuerpos.computeBoundingSphere();
    rayo.setFromCamera(new THREE.Vector2((x / c.width) * 2 - 1, 1 - (y / c.height) * 2), e.camara);
    const golpe = rayo.intersectObject(cuerpos)[0]?.instanceId;
    if (golpe !== undefined) return golpe;
    const cerca = piezas.map((f, i) => ({ i, d: Math.hypot(...enPantalla(f, f.meta ? 0.2 : ALTO / 2).map((v, k) => v - [x, y][k]!)) })).sort((a, b) => a.d - b.d)[0]!;
    return cerca.d < ALCANCE ? cerca.i : null;
  }
  let toque: { x: number; ficha: number | null; arrastra: boolean } | null = null;
  const fin = new AbortController();
  const oye = { signal: fin.signal };
  if (alTocar) {
    lienzo.addEventListener('pointerdown', (ev) => { toque = { x: ev.clientX, ficha: cual(ev), arrastra: false }; }, oye);
    lienzo.addEventListener('pointermove', (ev) => {
      if (!toque) {
        lienzo.style.cursor = ev.pointerType === 'mouse' && cual(ev) !== null ? 'pointer' : '';
        return;
      }
      if (Math.abs(ev.clientX - toque.x) > 10) toque.arrastra = true;
      const ficha = toque.arrastra ? cual(ev) : null;
      if (ficha !== null && ficha !== toque.ficha) {
        toque.ficha = ficha;
        alTocar(ficha, true);
      }
    }, oye);
    lienzo.addEventListener('pointerup', () => {
      if (toque && !toque.arrastra && toque.ficha !== null) alTocar(toque.ficha, false);
      toque = null;
    }, oye);
    for (const t of ['pointercancel', 'pointerleave']) lienzo.addEventListener(t, () => { toque = null; }, oye);
  }

  return {
    pon(nueva: Vista) {
      const antes = vista;
      vista = nueva;
      const cambio = (v: Vista) => v.fichas.findIndex((f) => f.cae);
      apunta(nueva.paga && !toque?.arrastra && !nueva.fichas.some((f) => f.mal) && !antes.fichas.some((f) => f.mal) && cambio(antes) !== cambio(nueva));
      avisa();
      e.despierta();
    },
    quita() {
      fin.abort();
      grano.dispose();
      e.quita();
    },
  };
}
