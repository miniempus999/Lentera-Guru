import * as THREE from 'three';

export interface OccludableItem {
  object: THREE.Object3D;
  /** World-space anchor point on the board or wall. */
  pos: THREE.Vector3;
  /** Unit vector pointing OUTWARD (away from the court center). */
  outwardNormal: THREE.Vector3;
  /**
   * Hide the object when `(cameraPos - pos) · outwardNormal > margin`.
   * Negative margin hides slightly early so edges never clip the view.
   */
  margin?: number;
}

const _camDelta = new THREE.Vector3();

/**
 * Automatically hides any perimeter A-board or arena wall when the camera
 * orbits behind it, keeping a clear 360° sightline to the court while
 * preserving stadium framing from the front.
 */
export function updatePerimeterVisibility(
  items: readonly OccludableItem[],
  cameraPos: THREE.Vector3,
): void {
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    _camDelta.subVectors(cameraPos, item.pos);
    item.object.visible = _camDelta.dot(item.outwardNormal) < (item.margin ?? -0.5);
  }
}
