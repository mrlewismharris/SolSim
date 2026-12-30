// The camera sees these buildings from tens to hundreds of metres away.
// Put the fine joints and battens in the mip chain. Individual strips
// narrower than a pixel would flicker even with perfect depth precision.
import * as T from "three";
import { part } from "./griffin-hardware.js";

export function campCladding(timber, siding, halfWidth, rise) {
  const { data, width, height } = timber.aged.map.image;
  const count = siding.length, band = 64;
  function finish(name, batten, roof = false) {
    const pixels = new Uint8ClampedArray(width * band * count * 4);
    for (let row = 0; row < band * count; row++) {
      const board = Math.floor(row / band);
      const edge = Math.min(row % band, band - 1 - row % band);
      const strip = edge < batten;
      const base = strip ? timber.aged : roof ? timber.tar : siding[board];
      // A light lip, the shadow below it and a slightly weathered face.
      const shade = edge === batten ? .52 : strip && edge === batten-1 ? 1.23 : 1;
      const y = (row + 73*board) % height;
      for (let x = 0; x < width; x++) {
        const i = 4*(width*y + (x + 97*board) % width);
        const j = 4*(width*row + x);
        const cap = roof && (x < 6 || x >= width-4);
        const color = cap ? timber.aged.color : base.color;
        const light = cap ? .88 : shade;
        pixels[j] = data[i]*color.r*light;
        pixels[j+1] = data[i+1]*color.g*light;
        pixels[j+2] = data[i+2]*color.b*light;
        pixels[j+3] = 255;
      }
    }
    const map = new T.DataTexture(new Uint8Array(pixels.buffer),width,band*count);
    map.wrapS = roof ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    map.wrapT = T.RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = T.LinearMipmapLinearFilter;
    map.magFilter = T.LinearFilter;
    map.anisotropy = 8;
    map.needsUpdate = true;
    return new T.MeshStandardMaterial({ name, map, roughness: .9 });
  }
  const boards = finish("Hangar boarding", 0);
  const upright = finish("Workshop board and batten", 5);
  const felt = finish("Battened roof", 2, true);

  // Local +Z faces out. Retain enough vertical vertices for the shade
  // beneath the eaves and the damp timber at ground level.
  function panel(parent, x, y, z, length, height, thickness, courses, vertical = false) {
    const geometry = new T.BoxGeometry(length,height,thickness,1,10,1);
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i)/length+.5, v = position.getY(i)/height+.5;
      uv.setXY(i, (vertical ? v*height : u*length)/3, (vertical ? u : v)*courses/count);
    }
    return part(parent, geometry, vertical ? upright : boards, x, y, z);
  }

  function roof(parent, eaves, end) {
    // A triangular end fits exactly under the pitch. Stacked square-ended
    // planks used to project through both slopes near every course end.
    const shape = new T.Shape();
    shape.moveTo(-halfWidth,0);
    shape.lineTo(0,rise);
    shape.lineTo(halfWidth,0);
    shape.closePath();
    for (const sign of [-1,1]) {
      const gable = new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false});
      const { position, uv } = gable.attributes;
      for (let i=0; i<position.count; i++)
        uv.setXY(i,position.getX(i)/3,position.getY(i)*7/(rise*count));
      part(parent,gable,boards,sign*end-.04,eaves,0).rotation.y = Math.PI/2;
    }

    // Bend one continuous deck along its centre subdivision. Split the
    // normals at the ridge, keeping the two slopes' vertices coincident.
    const span = halfWidth+.09;
    const deck = new T.BoxGeometry(2*end+.16,.105,2*span,1,1,2).toNonIndexed();
    const { position, uv, normal } = deck.attributes;
    for (let i=0; i<position.count; i++) {
      const x = position.getX(i), z = Math.abs(position.getZ(i));
      position.setY(i,position.getY(i) + rise*(1-z/halfWidth));
      uv.setXY(i,normal.getY(i) ? z/span : 1,(x/end+1)*12/count);
    }
    deck.computeVertexNormals();
    part(parent,deck,felt,0,eaves+.0525,0);
  }
  return { panel, roof };
}
