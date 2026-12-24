import { Box3, Matrix4, Vector3 } from "three";

// The spacecraft passes are mutually exclusive. Reuse the PCF render target
// between them so visiting every mission costs only one high-res shadow map.
const owners = new WeakMap();
const bounds = new Box3(),
  part = new Box3(),
  region = new Box3();
const toLight = new Matrix4();
const centre = new Vector3(),
  size = new Vector3();

function coverage(width) {
  // Keep a small guard band and quantise changes in scale so edges stay
  // stable as the object rotates slowly relative to the Sun.
  return 2 ** (Math.ceil(Math.log2(Math.max(0.5, width) * 1.04) * 32) / 32);
}

export function updateModelShadow(renderer, light, root, span, time = 0) {
  // Changing the shadow light count also invalidates cached shader variants.
  light.castShadow = renderer.shadowMap.enabled;
  if (!light.castShadow) return;
  const shadow = light.shadow;
  const previous = owners.get(renderer);
  if (previous?.shadow !== shadow) {
    if (previous?.shadow.map) {
      shadow.map = previous.shadow.map;
      previous.shadow.map = null;
    }
    const constrained =
      navigator.deviceMemory <= 4 || matchMedia("(pointer: coarse)").matches;
    const resolution = Math.min(
      renderer.capabilities.maxTextureSize,
      constrained ? 2048 : 3072,
    );
    shadow.mapSize.set(resolution, resolution);
    shadow.autoUpdate = false;
    shadow.needsUpdate = true;
    owners.set(renderer, { shadow, time });
  } else if (previous.time !== time) {
    previous.time = time;
    shadow.needsUpdate = true;
  }
  if (!shadow.needsUpdate && shadow.map) return;

  // Fit receivers in the Sun's frame, independent of the viewing camera.
  // Keep off-screen casters, but don't let the receding pad, detached
  // stages or kilometres of lunar terrain stretch the local projection.
  root.updateWorldMatrix(true, true);
  light.updateWorldMatrix(true, false);
  shadow.updateMatrices(light);
  const camera = shadow.camera;
  const distance = camera.position.length();
  // Low-angle lunar sunlight can carry the lander's shadow well into a
  // rover close-up. Keep that depth even when fitting a very small area.
  const depth = Math.max(60, span + 10);
  region.min.set(-span, -span, -distance - depth);
  region.max.set(span, span, -distance + depth);
  bounds.makeEmpty();
  root.traverseVisible((mesh) => {
    if (!mesh.isMesh || !(mesh.receiveShadow || mesh.castShadow)) return;
    const source = mesh.isInstancedMesh ? mesh : mesh.geometry;
    if (!source.boundingBox) source.computeBoundingBox();
    part.copy(source.boundingBox);
    const cut = mesh.userData.stageBounds;
    if (cut) {
      part.min.y = Math.max(part.min.y, cut[0]);
      part.max.y = Math.min(part.max.y, cut[1]);
    }
    toLight.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld);
    part.applyMatrix4(toLight).intersect(region);
    bounds.union(part);
  });
  if (bounds.isEmpty()) bounds.copy(region);
  bounds.getCenter(centre);
  bounds.getSize(size);
  const width = coverage(size.x),
    height = coverage(size.y);
  const dx = width / shadow.mapSize.x,
    dy = height / shadow.mapSize.y;
  const x = Math.round(centre.x / dx) * dx,
    y = Math.round(centre.y / dy) * dy;
  camera.left = x - width / 2;
  camera.right = x + width / 2;
  camera.bottom = y - height / 2;
  camera.top = y + height / 2;
  camera.near = Math.max(0.05, distance - depth);
  camera.far = distance + depth;
  camera.updateProjectionMatrix();

  // Normal bias is in metres; depth bias is in normalised depth units.
  // Tie both to the size of a texel rather than the vehicle's dimensions.
  const texel = Math.max(dx, dy);
  shadow.normalBias = texel * 0.48;
  shadow.bias = (-0.09 * texel) / (camera.far - camera.near);
  shadow.radius = 1.25;
}
