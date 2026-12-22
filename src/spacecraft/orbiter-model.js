import * as T from "three";

// Representative spacecraft in unit-radius coordinates. The solar scene
// compresses depth, so each vehicle needs its own parallel Sun direction.
export function orbiterModel(name) {
  const craft = new T.Group();
  const sunlight = craft.userData.sunlight = new T.Vector3();
  function finish(color) {
    const material = new T.MeshLambertMaterial({ color });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.sunlight = { value: sunlight };
      shader.fragmentShader = "uniform vec3 sunlight;\n" +
        shader.fragmentShader.replace("#include <opaque_fragment>", `
          vec3 L = mat3(viewMatrix) * sunlight;
          float lit = max(0., dot(normal, L));
          float glint = pow(max(0., dot(normal, normalize(L + normalize(vViewPosition)))), 32.);
          outgoingLight += diffuseColor.rgb * (0.12 + lit) + vec3(0.4 * glint * lit);
          #include <opaque_fragment>`);
    };
    return material;
  }
  const metal = finish(0xbac3cd), foil = finish(0xdba541);
  const cells = finish(0x263f88), dark = finish(0x252935);
  function part(parent, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const box = (parent, material, x, y, z, w, h, d) =>
    part(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
  const cassini = name === "Cassini";
  const bus = new T.Group();
  craft.add(bus);
  bus.rotation.x = 0.45;
  if (cassini) bus.scale.setScalar(2.6);
  part(bus, new T.CylinderGeometry(.17, .17, .34, 8), foil, 0, 0, 0);
  for (const y of [-.17, .17])
    part(bus, new T.CylinderGeometry(.18, .18, .025, 8), metal, 0, y, 0);
  part(bus, new T.CylinderGeometry(.06, .09, .1, 24), dark, 0, -.23, 0);
  box(bus, dark, 0, 0, .17, .14, .12, .06);
  const dish = new T.LatheGeometry([new T.Vector2(0, 0), new T.Vector2(.1, .012),
    new T.Vector2(.18, .04), new T.Vector2(.24, .08), new T.Vector2(.24, .09),
    new T.Vector2(.18, .05), new T.Vector2(.1, .022), new T.Vector2(0, .01)], 48);
  part(bus, dish, metal, 0, .19, 0);
  part(bus, new T.CylinderGeometry(.009, .009, .13), dark, 0, .26, 0);
  part(bus, new T.SphereGeometry(.025), foil, 0, .33, 0);
  if (cassini) {
    for (const x of [-.2, .2])
      part(bus, new T.CylinderGeometry(.05, .05, .23, 12), dark, x, -.12, 0);
    box(bus, metal, 0, 0, -.25, .01, .01, .32);
    return craft;
  }
  const wings = name === "Juno" ? 3 : name === "Lunar Reconnaissance Orbiter" ? 1 : 2;
  for (let i = 0; i < wings; i++) {
    const arm = new T.Group();
    arm.rotation.z = i * 2 * Math.PI / wings;
    craft.add(arm);
    box(arm, metal, .22, 0, 0, .2, .025, .025);
    box(arm, metal, .63, 0, 0, .71, .216, .012);
    for (let j = 0; j < 10; j++)
      for (const y of [-.052, .052])
        box(arm, cells, .315 + j * .07, y, 0, .067, .1, .015);
  }
  return craft;
}
