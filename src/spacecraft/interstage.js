import * as T from "three";
import { bake, part, rod, v } from "./griffin-hardware.js";

// The profile runs from the lip down to the recessed dome. Scale the
// stiffeners and dome separately from the measured shell dimensions.
export function interstageInterior(stage, lip, radius, base, baseRadius, scale = 1) {
  const parts = new T.Group();
  const lining = new T.MeshStandardMaterial({ color: 0x373d44, roughness: 0.85 });
  const frame = new T.MeshStandardMaterial({ color: 0x60666a, roughness: 0.62, metalness: 0.32 });
  const domeRadius = baseRadius - 0.22 * scale;
  const seat = base - 0.6 * scale;
  const profile = [
    [radius + 0.16 * scale, lip], [radius, lip], [baseRadius, base],
    [baseRadius, seat], [domeRadius, seat],
  ];
  for (let i = 0; i <= 12; i++) {
    const angle = i * Math.PI / 24;
    profile.push([domeRadius * Math.cos(angle), base + scale * (1.2 * Math.sin(angle) - 0.5)]);
  }
  part(parts, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 64), lining);
  for (const [r, y] of [[radius, lip - 0.04 * scale], [baseRadius, base]]) {
    part(parts, new T.TorusGeometry(r, 0.065 * scale, 6, 64).rotateX(Math.PI / 2), frame, 0, y, 0);
  }
  for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16;
    const edge = (r, y) => v(r * Math.sin(a), y, r * Math.cos(a));
    rod(parts, edge(radius, lip), edge(baseRadius, base), 0.045 * scale, frame, 0.045 * scale, 6);
  }
  parts.name = "Interstage interior";
  stage.add(bake(parts));
}
