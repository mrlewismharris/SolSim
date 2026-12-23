import * as T from "three";

const smooth = T.MathUtils.smoothstep;
const white = [1, .96, .87], cool = [.72, .86, 1], amber = [1, .53, .16];
const red = [1, .055, .018];

// Draw the lamp cores and their optical halos together. Depth testing keeps
// lamps on the far side of a tower or the vehicle behind the structure.
function lamps(parent, rows, uniforms) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(rows.flatMap(r => r.slice(0, 3)), 3));
  geometry.setAttribute("lamp", new T.Float32BufferAttribute(rows.flatMap(r => [...r[3], r[4]]), 4));
  geometry.setAttribute("phase", new T.Float32BufferAttribute(rows.map(r => r[5] ?? -1), 1));
  const points = new T.Points(geometry, new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec4 lamp;
      attribute float phase;
      uniform float seconds, height, power;
      varying vec3 tint;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        float size = height * projectionMatrix[1][1] * lamp.w / max(.01, gl_Position.w);
        float pulse = phase < 0. ? 1. :
          .17 + .83 * smoothstep(.25, .99, cos(3.141593 * seconds + phase));
        tint = lamp.rgb * power * pulse * smoothstep(.15, 4., size);
        gl_PointSize = clamp(size, 11., 96.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main() {
        vec2 p = gl_PointCoord * 2. - 1.;
        float r = length(p);
        float glow = 1.8 * exp(-160. * r*r) + .62 * exp(-4.8 * r);
        glow += .16 * exp(-abs(p.y)*50. - abs(p.x)*3.);
        gl_FragColor = vec4(tint * glow * (1. - smoothstep(.68, 1., r)), 1.);
      }`,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }));
  parent.add(points);
  return points;
}

// Local spill from the small work lamps on the flat apron. One draw for
// all pools instead of a separate dynamic light for every service bay.
function spill(parent, pools, uniforms) {
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 p;
      varying vec3 tint;
      void main(){
        p = position.xy;
        tint = instanceColor;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float power;
      varying vec2 p;
      varying vec3 tint;
      void main(){
        float d = dot(p,p);
        float falloff = (1. - smoothstep(.35, 1., d)) / (1. + 6. * d);
        gl_FragColor = vec4(tint * power * .26 * falloff, 1.);
      }`,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  }), pools.length);
  const plane = new T.Object3D();
  plane.rotation.x = -Math.PI / 2;
  pools.forEach(([x, y, z, w, d, color], i) => {
    plane.position.set(x, y, z);
    plane.scale.set(w, d, 1);
    plane.updateMatrix();
    mesh.setMatrixAt(i, plane.matrix);
    mesh.setColorAt(i, new T.Color(...color));
  });
  parent.add(mesh);
}

// All coordinates are metres in the respective launcher's local frame.
// The banks stay aimed at the parked stack as the rocket clears the pad.
export function padLights(pad, vehicle, mast, saturn = false, site = null) {
  const rig = new T.Group();
  rig.name = "Launch pad lighting";
  pad.add(rig);
  const uniforms = { seconds: { value: 0 }, height: { value: 0 }, power: { value: 0 } };
  const viewport = new T.Vector2();
  const lights = [], bulbs = site?.bulbs ?? [], pools = site?.pools ?? [], service = [], connections = [];
  const steel = new T.MeshStandardMaterial({ color: 0x5d6773, roughness: .7 });
  const post = new T.CylinderGeometry(.15, .28, saturn ? 30 : 13, 8);
  const housing = new T.BoxGeometry(3.4, 1.65, .46);
  const floor = saturn ? -14.3 : (site?.floor ?? 0) + .12;
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      const high = s === j;
      const x = s * (saturn ? 41 : 32), z = j * (saturn ? 46 : 37);
      const h = floor + (saturn ? 30 : 13);
      const pole = new T.Mesh(post, steel);
      pole.position.set(x, (h + floor) / 2, z);
      const bank = new T.Mesh(housing, steel);
      bank.position.set(x, h, z);
      const aim = (high ? 58 : 17) * (saturn ? 1.55 : 1) + (site?.floor ?? 0);
      bank.lookAt(0, aim, 0);
      const spot = new T.SpotLight(high ? 0xf3f8ff : 0xffecd1, 0,
        saturn ? 195 : 136, high ? .61 : .64, .82);
      spot.position.copy(bank.position);
      spot.target.position.set(0, aim, 0);
      rig.add(pole, bank, spot, spot.target);
      lights.push([spot, (high ? 17400 : 8700) * (saturn ? 1.75 : 1)]);
      for (const u of [-1.2, -.4, .4, 1.2]) for (const v of [-.4, .4]) {
        const p = new T.Vector3(u, v, .31).applyQuaternion(bank.quaternion).add(bank.position);
        bulbs.push([p.x, p.y, p.z, high ? cool : white, 2.25]);
      }
      pools.push([x - s, floor + .03, z - j, saturn ? 8 : 13, 12, white]);
      if (saturn) {
        bulbs.push([-15.6 + s * 5.5, 116.2, j * 5.5, red, 4, 0]);
        bulbs.push([-5.5 + s * 24.6, .55, j * 20.6, amber, 2]);
      } else if (!site) {
        bulbs.push([46 * s, 77.25, 52 * j, red, 4.6, s * j * .32]);
        for (const y of [32.8, 65.3])
          bulbs.push([44.7 * s, y, 50.7 * j, y > 60 ? white : amber, 2.3]);
        for (let k = -2; k <= 2; k++) {
          const bay = 57 * s + k * 11;
          bulbs.push([bay, 8.7, j * 75.85, amber, 2.7]);
          pools.push([bay, .15, j * 73.5, 10, 13, amber]);
        }
      }
    }
    if (saturn) {
      for (let level = 60; level <= 360; level += 20)
        service.push([-10.1, level * .3048 + .8, s * 5, level % 60 ? white : amber, 1.8]);
      connections.push([-4.6, 41.5, s * 2.2, amber, 1.7]);
    } else {
      for (let level = 1; level <= 10; level++)
        service.push([1.43, level * 5.8 + .22, s * 1.4, level % 3 ? white : amber, 1.65]);
      service.push([0, 58.5, s * 1.2, red, 3.2, 0]);
      if (!site) {
        for (const z of [-38, -21, -4, 13, 30]) {
          bulbs.push([81 * s, 7.3, z, white, 2.2]);
          pools.push([80 * s, .15, z, 13, 14, cool]);
        }
        for (let z = -70; z <= 70; z += 14)
          bulbs.push([s * 7.1, .45, z, amber, 1.15]);
        bulbs.push([s * 10, 7.2, 5, white, 2.5], [s * 10, 7.2, -5, white, 2.5]);
        pools.push([s * 14, .15, 0, 11, 16, white]);
      }
      connections.push([-1.47, -.32, s * 1.18, amber, 1.6], [-1.47, 13.8, s * 1.26, white, 1.7]);
      connections.push([s * 1.92, -1, 0, amber, 2, 0]);
    }
  }
  if (saturn) bulbs.push([-15.6, 135.25, 0, red, 5, 0]);
  lamps(rig, bulbs, uniforms);
  spill(rig, pools, uniforms);
  const gantry = lamps(mast, service, uniforms);
  const ports = lamps(vehicle, connections, uniforms);
  ports.name = "Umbilical indicators";
  // Beacon phase follows replay time, including pause, reverse and seeks.
  // Keep the pad lit after the stack has climbed out of the beams.
  return (renderer, t, incidence, altitude) => {
    const night = pad.visible ? 1 - smooth(incidence, -.1, .055) : 0;
    const power = night * (1 - smooth(altitude, 1.5, 4));
    rig.visible = gantry.visible = power > 0;
    ports.visible = rig.visible && t < 0;
    if (rig.visible) {
      uniforms.height.value = renderer.getDrawingBufferSize(viewport).y;
      uniforms.seconds.value = t % 2;
      uniforms.power.value = power;
      for (const [spot, intensity] of lights) spot.intensity = intensity * power;
    }
    return night * (1 - smooth(altitude, .05, .7));
  };
}
