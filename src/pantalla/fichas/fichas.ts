import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const [ANCHO, ALTO, GRUESO, PASO] = [0.78, 1.5, 0.2, 0.62] as const;
const [MARFIL, ROJO, TINTA] = [new THREE.Color('#fff3d6'), new THREE.Color('#d3261c'), new THREE.Color('#17231f')];
const PUNTOS: [number, number][][] = [
  [],
  [[0, 0]],
  [[-1, 1], [1, -1]],
  [[-1, 1], [0, 0], [1, -1]],
  [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]],
  [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]],
];

export interface Pieza {
  p: THREE.Vector3;
  giro: number;
  ang: number;
  vel: number;
  meta: number;
  espera: number;
  rojez: number;
  mal: boolean;
  banda: number;
  bandaMeta: number;
}

/** Las pone una detrás de otra en un camino con curvas. La primera cuota queda adelante. */
export function acomoda(piezas: Pieza[], angosto: boolean): void {
  const n = piezas.length;
  const vueltas = (angosto ? 2.15 : 2.5) * Math.min(1, Math.max(0.3, n / 24));
  const [a, b, fase] = angosto ? [3.5, 6.6, -1.25] : [2.9, 9.5, 0.3];
  const camino = Array.from({ length: 401 }, (_, k) => new THREE.Vector3(Math.sin((k / 400) * Math.PI * vueltas + fase) * a, 0, b * (0.5 - k / 400)));
  const escala = (n * PASO) / new THREE.CatmullRomCurve3(camino).getLength();
  const curva = new THREE.CatmullRomCurve3(camino.map((p) => p.multiplyScalar(escala)));
  piezas.forEach((f, i) => {
    const u = (i + 0.5) / n;
    curva.getPointAt(u, f.p);
    const t = curva.getTangentAt(u);
    f.giro = Math.atan2(t.x, t.z);
  });
}

/** Dibuja todas las fichas de una vez. Los puntos de cada una suman el mes en que vence. */
export function crearFichas(n: number, meses: (number | null)[], grano: THREE.Texture) {
  const forma = new RoundedBoxGeometry(ANCHO, ALTO, GRUESO, 4, 0.06).translate(0, ALTO / 2, -GRUESO / 2);
  const banda = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  forma.setAttribute('banda', banda);
  const pasta = new THREE.MeshPhysicalMaterial({ roughness: 0.34, roughnessMap: grano, clearcoat: 0.35, clearcoatRoughness: 0.4 });
  pasta.onBeforeCompile = (s) => {
    s.uniforms.rojo = { value: ROJO };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float banda;\nvarying float vBanda;\nvarying float vSube;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBanda = banda;\nvSube = position.y;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rojo;\nvarying float vBanda;\nvarying float vSube;')
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat corte = ${ALTO.toFixed(2)} * (1.0 - vBanda);\ndiffuseColor.rgb = mix(diffuseColor.rgb, rojo, vBanda > 0.004 ? smoothstep(corte - 0.012, corte + 0.012, vSube) : 0.0);`);
  };
  const cuerpos = new THREE.InstancedMesh(forma, pasta, n);
  const oscuro = new THREE.MeshStandardMaterial({ color: TINTA, roughness: 0.6 });
  const rayas = new THREE.InstancedMesh(new THREE.BoxGeometry(ANCHO * 0.74, 0.025, 0.012).translate(0, ALTO / 2, 0), oscuro, n);
  const sitios = meses.flatMap((mes, i) =>
    mes === null
      ? []
      : ([[Math.min(6, mes), 0.74], [Math.max(0, mes - 6), 0.26]] as const).flatMap(([cuantos, alto]) => PUNTOS[cuantos]!.map(([a, b]) => ({ i, x: a * 0.2, y: ALTO * alto + b * 0.2 }))),
  );
  const puntos = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.068, 0.068, 0.012, 20).rotateX(Math.PI / 2), oscuro, Math.max(1, sitios.length));
  puntos.count = sitios.length;
  for (const m of [cuerpos, rayas, puntos]) {
    m.frustumCulled = false;
    m.receiveShadow = true;
  }
  cuerpos.castShadow = true;
  const [m4, q, eje, uno, corre, color] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, 'YXZ'), new THREE.Vector3(1, 1, 1), new THREE.Matrix4(), new THREE.Color()];
  return {
    cuerpos,
    mallas: [cuerpos, rayas, puntos],
    pinta(piezas: Pieza[]) {
      piezas.forEach((f, i) => {
        m4.compose(f.p, q.setFromEuler(eje.set(f.ang, f.giro, 0)), uno);
        cuerpos.setMatrixAt(i, m4);
        cuerpos.setColorAt(i, color.lerpColors(MARFIL, ROJO, f.rojez));
        banda.setX(i, f.banda);
        rayas.setMatrixAt(i, m4.multiply(corre.makeTranslation(0, 0, -GRUESO - 0.003)));
      });
      sitios.forEach((s, k) => {
        cuerpos.getMatrixAt(s.i, m4);
        puntos.setMatrixAt(k, m4.multiply(corre.makeTranslation(s.x, s.y, -GRUESO - 0.003)));
      });
      for (const m of [cuerpos, rayas, puntos]) m.instanceMatrix.needsUpdate = true;
      cuerpos.instanceColor!.needsUpdate = true;
      banda.needsUpdate = true;
    },
  };
}

export function crearMoneda(): THREE.Group {
  const lado = 256;
  const c = document.createElement('canvas');
  c.width = c.height = lado;
  const x = c.getContext('2d')!;
  x.fillStyle = '#808080';
  x.fillRect(0, 0, lado, lado);
  x.lineWidth = 10;
  x.strokeStyle = x.fillStyle = '#fff';
  x.beginPath();
  x.arc(128, 128, 108, 0, 7);
  x.stroke();
  x.font = '800 104px Gabarito, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('S/', 128, 134);
  const aro = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.13, 56), new THREE.MeshStandardMaterial({ color: '#e0b04a', metalness: 0.9, roughness: 0.32 }));
  const cara = new THREE.Mesh(new THREE.CircleGeometry(0.62, 56).rotateX(-Math.PI / 2).translate(0, 0.067, 0), new THREE.MeshStandardMaterial({ color: '#edc25e', metalness: 0.85, roughness: 0.36, bumpMap: new THREE.CanvasTexture(c), bumpScale: 6 }));
  const moneda = new THREE.Group().add(aro, cara);
  for (const m of [aro, cara]) m.castShadow = m.receiveShadow = true;
  return moneda;
}
