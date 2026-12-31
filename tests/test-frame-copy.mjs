import assert from "node:assert/strict";
import { DepthTexture, Group, PerspectiveCamera, Vector2, Vector3 } from "three";
import { createJets } from "../src/spacecraft/engine-jets.js";
import { captureFrame, frameCopy, setFrameDepth } from "../src/rendering/frame-copy.js";

const size = new Vector2(1920, 1080);
const copies = [];
let target = null;
let expectDepth = false;
const gl = {
  READ_FRAMEBUFFER: 0x8ca8, COLOR_BUFFER_BIT: 0x4000, DEPTH_BUFFER_BIT: 0x100, NEAREST: 0x2600,
  bindFramebuffer(binding, source) {
    assert.equal(binding, this.READ_FRAMEBUFFER);
    assert.equal(source, null);
  },
  blitFramebuffer(...args) {
    assert.equal(target.texture, frameCopy.value);
    assert.deepEqual([target.width, target.height], size.toArray());
    assert.deepEqual(args.slice(0, 4), args.slice(4, 8));
    const mask = expectDepth ? this.COLOR_BUFFER_BIT | this.DEPTH_BUFFER_BIT : this.COLOR_BUFFER_BIT;
    assert.deepEqual(args.slice(8), [mask, this.NEAREST]);
    copies.push(args.slice(0, 4));
  },
};
const renderer = {
  info: { render: { frame: 0 } },
  getDrawingBufferSize: v => v.copy(size),
  getContext: () => gl,
  setRenderTarget: next => { target = next; },
};
const camera = new PerspectiveCamera(50, size.x / size.y, .1, 10000);
const root = new Group();
const jets = createJets({ value: null });
const cores = [-15, 0, 15].map(x => {
  const core = new Group();
  root.add(core);
  core.position.x = x;
  jets.heat(core, 0, 2)(1, 100);
  return core.children[0];
});
function draw(x, depth) {
  root.position.set(x, 0, -depth);
  root.updateMatrixWorld();
  renderer.info.render.frame++;
  copies.length = 0;
  for (const mesh of cores) if (mesh.visible) mesh.onBeforeRender(renderer, root, camera);
  assert.equal(target, null);
  assert.ok(copies.length <= 1, "all cores must share the first snapshot");
  return copies[0];
}

// Project the actual tessellated rims independently of the bounding boxes.
root.rotation.z = .35;
const [left, bottom, right, top] = draw(0, 150);
assert.ok((right - left) * (top - bottom) < size.x * size.y / 4);
for (const mesh of cores) {
  const { extent, spread, nozzle } = mesh.material.uniforms;
  for (const h of [0, extent.value]) {
    const r = 1.55 * nozzle.value + h * spread.value;
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16;
      const p = new Vector3(r * Math.cos(a), -h, r * Math.sin(a))
        .applyMatrix4(mesh.matrixWorld).project(camera);
      const x = (1 + p.x) * size.x / 2, y = (1 + p.y) * size.y / 2;
      assert.ok(x >= left + 2 && x <= right - 2 && y >= bottom + 2 && y <= top - 2);
    }
  }
}
assert.equal(draw(-130, 150)[0], 0, "clip at the canvas edge");
assert.equal(draw(500, 150), undefined, "offscreen");
assert.equal(draw(0, 3000), undefined, "no angular displacement");
assert.equal(draw(0, -150), undefined, "behind the eye");
assert.deepEqual(draw(0, 1), [0, 0, 1920, 1080], "camera intersects the heat volume");
size.set(803, 501);
draw(0, 150);
captureFrame(renderer);
assert.equal(target, null);
assert.deepEqual(copies[1], [0, 0, 803, 501], "full post-processing source after resize");

const depth = new DepthTexture(1, 1);
setFrameDepth(depth);
assert.equal(depth.renderTarget.texture, frameCopy.value);
captureFrame(renderer); // Bloom still resolves colour only.
expectDepth = true;
captureFrame(renderer, true);
assert.equal(target, null);
setFrameDepth(null);
assert.equal(depth.renderTarget, null);
expectDepth = false;
captureFrame(renderer);
