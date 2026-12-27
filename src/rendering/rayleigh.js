import { Vector3 } from "three";

// Illustrative optical columns relative to Earth, measured above the
// observation site (the cloud tops for gas giants). Airless sites default to zero.
export const airColumns = {
  Earth: 1, Venus: 1.3, Mars: .36, Titan: 1.15,
  Jupiter: .9, Saturn: .8, Uranus: .7, Neptune: .75,
  Pluto: .025, Triton: .01,
};

// Use the real parent-centred positions in km, before observer parallax or
// scene depth compression. The shader works in units of the moon's radius.
export class MoonShadow {
  offset = new Vector3();
  umbra = 0;
  penumbra = 0;
  air = 0;

  update(toMoon, toSun, moonRadius, parentRadius, parent) {
    this.penumbra = 0;
    const distance = toSun.length();
    const behind = -toMoon.dot(toSun) / distance;
    if (behind <= 0) return;
    const scale = behind / distance;
    const limb = parentRadius * (1 + scale);
    const spread = 695700 * scale;
    this.offset.copy(toMoon).addScaledVector(toSun, scale);
    if (this.offset.length() >= limb + spread + moonRadius) return;
    this.offset.divideScalar(moonRadius);
    this.umbra = (limb - spread) / moonRadius;
    this.penumbra = (limb + spread) / moonRadius;
    this.air = airColumns[parent] ?? 0;
  }
}
