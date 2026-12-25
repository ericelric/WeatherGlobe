import { CameraControlsImpl } from "@react-three/drei";
import { MathUtils, Spherical, Vector3 } from "three";
import { type Point, turnView } from "@/lib/globeTurn";

const STRAIGHTEN_SPEED = 6;
const STRAIGHT = 0.001;

/** The usual controls always keep north at the top. This camera can also lean to the side. */
export class GlobeCamera extends CameraControlsImpl {
  /** How far the camera leans away from north, in radians. */
  private roll = 0;
  private straightening = false;

  /** Turns the globe by a way across its surface, in any direction and without a stop at the poles. */
  turn(way: Point, twist: number) {
    const direction = this.getPosition(new Vector3()).normalize();
    const view = turnView({ direction, roll: this.roll }, way, twist);
    const { theta, phi } = new Spherical().setFromVector3(view.direction);
    this.roll = view.roll;
    this.straightening = false;
    void this.rotateTo(theta, phi, false);
    this.dispatchEvent({ type: "update" });
  }

  /** Brings north back to the top, if the camera leans less than `limit`. */
  straighten(animate: boolean, limit = Infinity) {
    if (this.roll === 0 || Math.abs(this.roll) > limit) return;
    if (animate) this.straightening = true;
    else this.roll = 0;
    this.dispatchEvent({ type: "update" });
  }

  /** Also called for every drag, whose directions are those of the screen. */
  override rotate(azimuth: number, polar: number, animate?: boolean) {
    const [cos, sin] = [Math.cos(this.roll), Math.sin(this.roll)];
    return super.rotate(azimuth * cos + polar * sin, polar * cos - azimuth * sin, animate);
  }

  override update(delta: number) {
    const updated = super.update(delta);
    if (this.straightening) {
      this.roll = MathUtils.damp(this.roll, 0, STRAIGHTEN_SPEED, Math.min(delta, 0.05));
      if (Math.abs(this.roll) < STRAIGHT) {
        this.roll = 0;
        this.straightening = false;
      }
      this.dispatchEvent({ type: "update" });
    }
    if (this.roll !== 0) {
      // The controls have just pointed the camera north again.
      this.camera.rotateZ(this.roll);
      this.camera.updateMatrixWorld();
    }
    return updated;
  }
}
