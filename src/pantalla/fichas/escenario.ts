import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface Opciones {
  lienzo: HTMLCanvasElement;
  /** Zona del lienzo donde tiene que caber todo. */
  hueco: HTMLElement;
  puntos: () => THREE.Vector3[];
  desde: () => THREE.Vector3;
  /** Recibe los segundos que pasaron y devuelve true mientras algo se mueva. */
  dibuja: (dt: number) => boolean;
  alEncuadrar: () => void;
}

const SALTO = 99;

/** Cámara, luz y bucle. Solo dibuja mientras algo se mueve, y baja la resolución si el equipo va lento. */
export function crearEscenario(o: Opciones) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const r = new THREE.WebGLRenderer({ canvas: o.lienzo, antialias: true, alpha: true, powerPreference: 'low-power' });
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(26, 1, 0.1, 400);
  const pm = new THREE.PMREMGenerator(r);
  escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.34;
  pm.dispose();
  let [id, previo, lentos, tope, viva] = [0, 0, 0, Math.min(devicePixelRatio || 1, 2), true];

  function encuadra() {
    const [w, h] = [o.lienzo.clientWidth, o.lienzo.clientHeight];
    if (!w || !h) return;
    const [c, z] = [o.lienzo.getBoundingClientRect(), o.hueco.getBoundingClientRect()];
    r.setPixelRatio(tope);
    r.setSize(w, h, false);
    camara.aspect = w / h;
    camara.clearViewOffset();
    const puntos = o.puntos();
    const mira = new THREE.Box3().setFromPoints(puntos).getCenter(new THREE.Vector3());
    const [cx, cy] = [((z.left + z.width / 2 - c.left) / w) * 2 - 1, 1 - ((z.top + z.height / 2 - c.top) / h) * 2];
    const medir = (distancia: number) => {
      camara.position.copy(mira).addScaledVector(o.desde().normalize(), distancia);
      camara.lookAt(mira);
      camara.updateMatrixWorld();
      camara.updateProjectionMatrix();
      const ps = puntos.map((p) => p.clone().project(camara));
      const [xs, ys] = [ps.map((p) => p.x), ps.map((p) => p.y)];
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      return { cabe: ps.every((p) => p.z < 1) && (x1 - x0) / 2 <= z.width / w && (y1 - y0) / 2 <= z.height / h, mx: (x0 + x1) / 2, my: (y0 + y1) / 2 };
    };
    let [cerca, lejos] = [0.5, 300];
    for (let k = 0; k < 26; k++) {
      const medio = (cerca + lejos) / 2;
      if (medir(medio).cabe) lejos = medio;
      else cerca = medio;
    }
    const { mx, my } = medir(lejos);
    camara.setViewOffset(w, h, ((mx - cx) / 2) * w, ((cy - my) / 2) * h, w, h);
    camara.updateProjectionMatrix();
    o.alEncuadrar();
  }

  const cuadro = (ahora: number) => {
    id = 0;
    const ms = previo ? ahora - previo : 16;
    previo = ahora;
    const sigue = o.dibuja(quieto.matches ? SALTO : Math.min(ms, 50) / 1000);
    r.render(escena, camara);
    lentos = ms > 40 && ms < 400 ? lentos + 1 : Math.max(0, lentos - 1);
    if (lentos > 10 && tope > 1) {
      tope = Math.max(1, tope * 0.75);
      lentos = 0;
      encuadra();
    }
    if (sigue && !quieto.matches) despierta();
    else previo = 0;
  };
  const despierta = () => {
    if (!id && viva && !document.hidden) id = requestAnimationFrame(cuadro);
  };
  const talla = () => {
    encuadra();
    despierta();
  };
  const vuelve = () => {
    previo = 0;
    despierta();
  };
  document.addEventListener('visibilitychange', vuelve);
  const ojo = new ResizeObserver(talla);
  ojo.observe(o.lienzo);
  ojo.observe(o.hueco);
  return {
    escena,
    camara,
    despierta,
    quita() {
      viva = false;
      cancelAnimationFrame(id);
      ojo.disconnect();
      document.removeEventListener('visibilitychange', vuelve);
      escena.traverse((cosa) => {
        if (cosa instanceof THREE.Mesh) {
          cosa.geometry.dispose();
          for (const m of [cosa.material].flat()) m.dispose();
        }
      });
      r.dispose();
    },
  };
}

/** Grano fino para que nada parezca plástico nuevo. */
export function granito(): THREE.CanvasTexture {
  const lado = 256;
  const c = document.createElement('canvas');
  c.width = c.height = lado;
  const x = c.getContext('2d')!;
  const im = x.createImageData(lado, lado);
  for (let i = 0; i < im.data.length; i += 4) {
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 185 + Math.random() * 30;
    im.data[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  const g = new THREE.CanvasTexture(c);
  g.wrapS = g.wrapT = THREE.RepeatWrapping;
  g.repeat.set(60, 60);
  return g;
}
