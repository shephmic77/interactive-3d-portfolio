/* Phone gestures for the reef camera (round 5, 2026-12-24).
 *
 * OrbitControls already orbits with one finger and zooms a pinch toward its centre (zoomToCursor). On top of that:
 *  - Tap slop: a finger has to travel TOUCH_SLOP px before it starts orbiting, so a tap on an animal never nudges the
 *    view (main.ts uses the same distance to tell a tap from a drag).
 *  - Two fingers: pinch zooms; a two-finger drag orbits / tilts (pan stays off by design). Each two-finger gesture
 *    commits to one of the two once the fingers have clearly done one or the other, so a pinch does not wobble the
 *    view and a two-finger tilt does not creep the zoom.
 *  - Lifting one finger of a pinch hands over to one-finger orbit without a jump (the slop applies again).
 * This patches three handlers on the controls instance; OrbitControls itself is untouched.
 */
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/** Distance (CSS px) a touch may travel and still count as a tap. */
export const TOUCH_SLOP = 10;
/** Change (CSS px) in finger spread or midpoint after which a two-finger gesture commits to pinch or orbit. */
const COMMIT = 12;

type Point = { x: number; y: number };
type TouchEventLike = { pointerId: number; pageX: number; pageY: number };
type Internals = {
  _pointers: number[];
  _rotateStart: { set(x: number, y: number): void };
  _dollyStart: { set(x: number, y: number): void };
  _getSecondPointerPosition(event: TouchEventLike): Point;
  _handleTouchStartRotate(event: TouchEventLike): void;
  _handleTouchMoveRotate(event: TouchEventLike): void;
  _handleTouchMoveDolly(event: TouchEventLike): void;
};

export function tuneTouchGestures(controls: OrbitControls, TOUCH: { ROTATE: number; DOLLY_ROTATE: number }) {
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_ROTATE } as OrbitControls['touches'];
  const c = controls as unknown as Internals;
  const startRotate = c._handleTouchStartRotate.bind(c);
  const moveRotate = c._handleTouchMoveRotate.bind(c);
  const moveDolly = c._handleTouchMoveDolly.bind(c);
  let one: (Point & { live: boolean }) | null = null;
  let two: { mid: Point; spread: number; mode: 'open' | 'pinch' | 'orbit' } | null = null;
  const pair = (event: TouchEventLike) => {
    const other = c._getSecondPointerPosition(event);
    return { mid: { x: (event.pageX + other.x) / 2, y: (event.pageY + other.y) / 2 }, spread: Math.hypot(event.pageX - other.x, event.pageY - other.y) };
  };
  // A rotate start runs for one finger, and (with DOLLY_ROTATE) for two.
  c._handleTouchStartRotate = event => {
    startRotate(event);
    if (c._pointers.length === 1) { one = { x: event.pageX, y: event.pageY, live: false }; two = null; }
    else { const p = pair(event); two = { ...p, mode: 'open' }; one = null; }
  };
  // Dolly runs before rotate in a two-finger move: decide the gesture here.
  c._handleTouchMoveDolly = event => {
    if (!two) return moveDolly(event);
    const p = pair(event);
    if (two.mode === 'open') {
      const spread = Math.abs(p.spread - two.spread), travel = Math.hypot(p.mid.x - two.mid.x, p.mid.y - two.mid.y);
      if (spread > COMMIT && spread >= travel * .8) two.mode = 'pinch';
      else if (travel > COMMIT * 1.5 && travel > spread * 1.25) two.mode = 'orbit';
    }
    if (two.mode === 'pinch') return moveDolly(event);
    c._dollyStart.set(0, p.spread); // not zooming (yet): keep the reference current so a later pinch starts smoothly
  };
  c._handleTouchMoveRotate = event => {
    if (c._pointers.length === 1) {
      if (one && !one.live) {
        if (Math.hypot(event.pageX - one.x, event.pageY - one.y) < TOUCH_SLOP) return;
        one.live = true; c._rotateStart.set(event.pageX, event.pageY); return; // start orbiting from here, without a jump
      }
      return moveRotate(event);
    }
    if (two?.mode === 'orbit') return moveRotate(event);
    const p = pair(event);
    c._rotateStart.set(p.mid.x, p.mid.y);
  };
}
