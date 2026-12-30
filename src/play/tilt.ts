import { Euler, Quaternion, Vector3 } from 'three';

/**
 * Looking around by turning your phone.
 *
 * Only the change since the last moment counts, never where the phone points. So it works sitting, standing or lying down,
 * it cannot drift away from where you look, and dragging with a finger still works next to it.
 */
const KEY = 'blind-bids-tilt';
const RAD = Math.PI / 180;
type Asks = { requestPermission?: () => Promise<string> };
const sensor = () => (typeof DeviceOrientationEvent === 'undefined' ? null : (DeviceOrientationEvent as unknown as Asks));

/** Phones and tablets. A laptop may say that it has a sensor too, but nobody turns a laptop. */
export const isPhone = () => sensor() !== null && matchMedia('(pointer: coarse)').matches;
/** iPhones and iPads show a question first, and only after a tap. */
export const mustAsk = () => typeof sensor()?.requestPermission === 'function';

export function tiltWanted() { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } }
export function wantTilt(on: boolean) { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* A private window. */ } }

let answer: Promise<boolean> = Promise.resolve(true);
/** Call this from a tap. Says whether the phone lets the game know how it is turned. */
export function askTilt(): Promise<boolean> {
  const s = sensor();
  if (!s) return Promise.resolve(false);
  if (s.requestPermission) answer = s.requestPermission().then((a) => a === 'granted', () => false);
  return answer;
}
/** The answer to the question that was asked last. */
export const tiltAnswer = () => answer;

/** How the phone lies in the room: x is east, y is north, z is up. The three numbers are the browser's, in degrees. */
export const pose = (alpha: number, beta: number, gamma: number) => new Quaternion().setFromEuler(new Euler(beta * RAD, gamma * RAD, alpha * RAD, 'ZXY'));

/** How far someone turned to the right and upwards between two poses, in radians. `screen` is how the picture is rotated on the phone, in degrees. */
export function turned(from: Quaternion, to: Quaternion, screen: number) {
  const d = to.clone().multiply(from.clone().invert()), side = d.w < 0 ? -2 : 2, by = new Vector3(d.x, d.y, d.z).multiplyScalar(side);
  const right = new Vector3(Math.cos(screen * RAD), -Math.sin(screen * RAD), 0).applyQuaternion(to);
  return { right: -by.z, up: by.dot(right) };
}

export class Tilt {
  /** The phone really sends something. Some say they can and never do. */
  heard = false;
  private last: { pose: Quaternion; screen: number } | null = null;
  constructor(private move: (right: number, up: number) => void) {}

  start() { this.stop(); addEventListener('deviceorientation', this.hear); document.addEventListener('visibilitychange', this.pause); }
  stop() { removeEventListener('deviceorientation', this.hear); document.removeEventListener('visibilitychange', this.pause); this.last = null; this.heard = false; }
  /** Coming back from another app, the phone lies differently, and that is not looking around. */
  private pause = () => { this.last = null; };

  private hear = (e: DeviceOrientationEvent) => {
    if (e.alpha === null || e.beta === null || e.gamma === null) return;
    this.heard = true;
    const now = { pose: pose(e.alpha, e.beta, e.gamma), screen: screen.orientation?.angle ?? Number(window.orientation ?? 0) }, last = this.last;
    this.last = now;
    // When the picture flips to its other side, start again from here.
    if (!last || last.screen !== now.screen) return;
    const t = turned(last.pose, now.pose, now.screen);
    if (Math.hypot(t.right, t.up) < 1.2) this.move(t.right, t.up);
  };
}
