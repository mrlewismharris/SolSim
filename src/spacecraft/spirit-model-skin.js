// Painted fabric and engine-turned sheet, in original silver finish.
// Dates and configuration references are in docs/spirit-aircraft.md.
import * as T from "three";
import { texture } from "./griffin-hardware.js";

function paint(w, h, draw) {
  if (typeof document === "undefined") return null;
  const map = texture(w, h, draw);
  map.anisotropy = 8;
  return map;
}

// Rows of overlapping abrasive-tool impressions. Encode the circular
// brushing in a normal map so the pattern changes with the light.
function turning() {
  const n = 512, data = new Uint8Array(4*n*n);
  for (let i = 0; i < n*n; i++) {
    const row = Math.floor(i/n/64);
    let y = Math.floor(i/n)%64 - 15;
    let x = (i + (row%2)*32)%64 - 32;
    if (x*x + y*y > 49*49) {
      x = (x+64)%64 - 32;
      y -= 64;
    }
    const r = Math.hypot(x,y);
    const scale = (23 + 6*Math.sin(r*2.8) + 3*Math.sin(r*42))/Math.max(r,1);
    data.set([128+x*scale,128+y*scale,252,255],4*i);
  }
  const map = new T.DataTexture(data,n,n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(3,6);
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}

const ink = "#101217";
function lettering(context, text, x, y, w, h, font = "bold 100px sans-serif") {
  context.save();
  context.font = font;
  context.fillStyle = ink;
  const metrics = context.measureText(text);
  context.translate(x-w/2,y+h/2);
  context.scale(w/metrics.width,h/metrics.actualBoundingBoxAscent);
  context.fillText(text,0,0);
  context.restore();
}

function wing(c) {
  c.fillStyle = "#e0dfd9";
  c.fillRect(0,0,4096,640);
  for (let i = -22; i <= 22; i++) {
    const x = 2048 + i*92;
    const rib = c.createLinearGradient(x-8,0,x+8,0);
    rib.addColorStop(0, "#00000000");
    rib.addColorStop(.23,"#0e142716");
    rib.addColorStop(.54,"#ffffffaa");
    rib.addColorStop(.8,"#16121410");
    rib.addColorStop(1,"#00000000");
    c.fillStyle = rib;
    c.fillRect(x-8,12,16,628);
    c.fillStyle = "#171c1f30";
    for (let j = 70; j < 620; j+=15) c.fillRect(x-2,j,4,1.5);
  }
  for (const x of [209,3380]) {
    c.strokeStyle = "#48494e";
    c.lineWidth = 3;
    c.strokeRect(x,504,507,145);
    c.fillStyle = "#84838a";
    for (let k = 0; k < 4; k++) c.fillRect(x+25+148*k,497,15,15);
  }
  // The registration is on the upper starboard and lower port panels.
  // The underside reverses the span coordinate in the wing mesh.
  lettering(c,"N-X-211",3320,325,1280,447);
}

function fin(c) {
  c.fillStyle = "#dfddd7";
  c.fillRect(0,0,768,1024);
  c.fillStyle = "#79786e";
  for (const y of [303,557,786]) c.fillRect(0,y,768,2);
  lettering(c,"N-X-211",384,222,390,107);
  lettering(c,"RYAN",384,536,366,161,"100px sans-serif");
  lettering(c,"NYP",405,754,259,155,"100px sans-serif");
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ink;
    c.fillRect(305+i*18,350+i*9,160-36*i,7);
  }
  c.beginPath();
  c.arc(384,375,32,0,2*Math.PI);
  c.fill();
  c.fillStyle = "#decf9f";
  c.font = "bold 42px serif";
  c.fillText("R",369,390);
}

function nose(c) {
  c.fillStyle = "#e4e4e4";
  c.fillRect(0,0,1024,1024);
  c.strokeStyle = "#595859";
  c.lineWidth = 2;
  c.strokeRect(42,297,940,391);
  c.fillStyle = "#474747";
  for (const x of [56,967]) for (let y=311; y<690; y+=60) {
    c.beginPath();
    c.arc(x,y,3,0,2*Math.PI);
    c.fill();
  }
  lettering(c,"Spirit",512,377,644,98,"bold 100px Georgia,serif");
  lettering(c,"of",651,484,142,57,"bold 100px Georgia,serif");
  lettering(c,"St. Louis",513,598,828,104);
}

export function spiritFinishes() {
  const metal = (color, metalness, roughness, options) =>
    new T.MeshStandardMaterial({color,metalness,roughness,...options});
  const frost = metal(0xc9f0fc,.03,.22,{
    emissive:0x47778c, emissiveIntensity:.24, transparent:true, depthWrite:false,
    flatShading:true, side:T.DoubleSide,
  });
  return {
    cloth:metal(0xdad9d4,.29,.59),
    wing:metal(0xffffff,.27,.55,{map:paint(4096,640,wing)}),
    fin:metal(0xffffff,.25,.57,{map:paint(768,1024,fin)}),
    name:metal(0xffffff,.71,.31,{map:paint(1024,1024,nose),normalMap:turning()}),
    swirl:metal(0xe4e4e4,.86,.28,{normalMap:turning()}),
    aluminium:metal(0xd5d8db,.68,.35),
    steel:metal(0x777a7f,.76,.35),
    dark:metal(0x242229,.71,.43),
    bronze:metal(0xb28759,.79,.34),
    exhaust:metal(0x534039,.72,.49),
    leather:metal(0x51342b,.07,.63),
    rubber:metal(0x25252a,.05,.85),
    frost,
  };
}
