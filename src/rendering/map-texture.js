import { ImageLoader, Texture } from "three";

// Decode large maps off the render path. WebGL ignores UNPACK_FLIP_Y_WEBGL
// on ImageBitmaps, so orient them at decode time. Keep HTML images as a
// fallback for browsers that cannot decode a particular bitmap format.
export function mapTexture(url) {
  const texture = new Texture();
  function ready(image) {
    texture.image = image;
    texture.needsUpdate = true;
  }
  async function load() {
    const response = await fetch(url);
    if (!response.ok) throw new Error(response.status);
    const image = await createImageBitmap(await response.blob(), {
      imageOrientation: "flipY",
      colorSpaceConversion: "none",
    });
    ready(image);
  }
  const fallback = () => new ImageLoader().load(url, ready);
  if (typeof createImageBitmap === "function") load().catch(fallback);
  else fallback();
  return texture;
}
