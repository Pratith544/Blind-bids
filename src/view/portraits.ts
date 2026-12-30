import * as THREE from 'three';
import { colourOf } from '../rules/cast';
import { Person } from './people';

const done = new Map<string, string>();
let tried = false;
/** Small pictures of the bodies you can choose. They are drawn once, and the drawing tools are thrown away again. */
export function portraits(looks: string[]): Map<string, string> {
  if (tried) return done;
  tried = true;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false }), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 10);
    r.setSize(144, 144); r.toneMapping = THREE.ACESFilmicToneMapping; cam.position.set(0, 1.36, 1.85); cam.lookAt(0, 1.29, 0);
    for (const look of looks) {
      const s = new THREE.Scene(), p = new Person(look), sun = new THREE.DirectionalLight('#fff2dc', 2.6);
      s.background = new THREE.Color(colourOf(look)); sun.position.set(1, 2, 2); p.group.rotation.y = -0.18; p.mouth(look === 'linda' || look === 'dev' ? 'laugh' : 'smile');
      s.add(p.group, sun, new THREE.HemisphereLight('#ffffff', '#8a6a9a', 1.7)); r.render(s, cam); done.set(look, r.domElement.toDataURL('image/jpeg', 0.85));
    }
    r.dispose(); r.forceContextLoss();
  } catch { /* Then there are names without faces. */ }
  return done;
}
