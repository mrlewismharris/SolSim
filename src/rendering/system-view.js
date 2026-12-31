import * as T from "three";
import { frameCapture } from "../camera/photo.js";
import { renderStars, updateStarFrame } from "./stars.js";
import { texture } from "./solar.js";
import { ecliptic, systemOrientation, systemPosition } from "./system-frame.mjs";
import { MakeTime, PlanetOrbitalPeriod } from "astronomy-engine";

const bodies = [
  ["Sun", 22], ["Mercury", 5], ["Venus", 8], ["Earth", 9], ["Mars", 7],
  ["Jupiter", 18], ["Saturn", 14], ["Uranus", 11], ["Neptune", 11], ["Pluto", 5],
];
export const systemBodies = new Set(bodies.map(([name]) => name));
export const systemFov = 49;
const day = 86400000;

function halo() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(128,128,0,128,128,128);
  for (const [stop, color] of [[0,"#fffce5"],[.22,"#ffd776dd"],[.3,"#ff982555"],[.55,"#ff8a1515"],[1,"#ff640000"]])
    gradient.addColorStop(stop, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,256,256);
  return new T.Sprite(new T.SpriteMaterial({
    map: new T.CanvasTexture(canvas), blending: T.AdditiveBlending, depthWrite: false,
  }));
}

export function createSystemView(dayMap) {
  const scene = new T.Scene();
  const sky = new T.PerspectiveCamera(systemFov,1,.1,100);
  const camera = new T.OrthographicCamera(-1,1,1,-1,.01,20);
  const sphere = new T.SphereGeometry(1,64,40);
  const light = new T.PointLight(0xfff8ee,3.1,0,0);
  const glow = halo();
  scene.add(light, glow, new T.AmbientLight(0xdce7ff,1.15));
  const labels = document.getElementById("systemLabels");
  const paths = new T.Group();
  scene.add(paths);
  const items = bodies.map(([name,size], i) => {
    const map = name === "Earth" ? dayMap :
      texture("/planets/" + name.toLowerCase() + ".webp");
    const material = i ? new T.MeshLambertMaterial({ map }) :
      new T.MeshBasicMaterial({ map, color: new T.Color(2,1.8,1.35) });
    const mesh = new T.Mesh(sphere,material);
    if (name === "Saturn") {
      const ring = new T.RingGeometry(1.14,2.28,96);
      const vertex = new T.Vector3();
      for (let k=0;k<ring.attributes.position.count;k++)
        ring.attributes.uv.setXY(k, vertex.fromBufferAttribute(ring.attributes.position,k).length() < 1.5 ? 0 : 1, .5);
      const band = new T.Mesh(ring,new T.MeshBasicMaterial({
        map: texture("/planets/ring.png"), transparent:true, side:T.DoubleSide,
      }));
      band.rotation.x = Math.PI / 2;
      mesh.add(band);
    }
    scene.add(mesh);
    const label = document.createElement("button");
    label.textContent = name;
    label.dataset.body = name;
    label.setAttribute("aria-label","Visit " + name);
    labels.append(label);
    if (!i) return {name,size,mesh,label};
    const period = PlanetOrbitalPeriod(name);
    // Use a constant multiplier per orbit. This preserves eccentricity,
    // inclination and heliocentric direction while separating the inner worlds.
    const scale = (i * .108 + .035) / (period / 365.256) ** (2/3);
    const line = new T.LineLoop(new T.BufferGeometry(), new T.LineBasicMaterial({
      color: 0x91cfff, transparent:true, opacity:.34, depthWrite:false,
    }));
    paths.add(line);
    return {name,size,mesh,label,line,period,scale};
  });

  return function draw(renderer, date, state, showLines, profile, shift, lift, view, viewport) {
    const w = viewport?.width ?? innerWidth, h = viewport?.height ?? innerHeight;
    const available = w - 2 * shift, height = h - 2 * Math.abs(lift);
    const portrait = height > available * 1.15;
    const unit = (portrait ? Math.min((available-65)*.63, height*.30) :
      Math.min((available - Math.min(160,available*.25))/2.42, height*.61)) * state.zoom;
    camera.left = -w/2/unit;
    camera.right = -camera.left;
    camera.top = h/2/unit;
    camera.bottom = -camera.top;
    camera.position.setFromSphericalCoords(5, Math.PI/2-state.pitch, state.yaw);
    camera.lookAt(0,0,0);
    if (portrait) camera.rotateZ(Math.PI/2);
    camera.zoom = 1;
    camera.setViewOffset(w,h,-state.x - shift + (portrait ? 25 : 0),-state.y + lift,w,h);
    frameCapture(camera, view);
    camera.updateMatrixWorld();
    paths.visible = showLines;
    const magnification = Math.min(2.5, Math.sqrt(state.zoom)) * Math.min(1, Math.max(.5, w/920));
    const occupied = [];
    const time = MakeTime(date);
    for (const item of items) {
      const {mesh,label,size,period,line} = item;
      const focus = state.focus === item.name;
      if (item.focus !== focus) {
        item.focus = focus;
        label.classList.toggle("lessonFocus", focus);
        if (line) {
          line.material.color.setHex(focus ? 0xffca68 : 0x91cfff);
          line.material.opacity = focus ? .95 : .34;
        }
      }
      systemPosition(item, time, mesh.position);
      systemOrientation(item.name, time, mesh.quaternion);
      const r = size*magnification;
      mesh.scale.setScalar(r/unit);
      if (showLines && period && (!item.epoch || Math.abs(+date-item.epoch) > period*day/10)) {
        item.epoch = +date;
        line.geometry.setFromPoints(Array.from({length:240},(_,i) =>
          systemPosition(item,new Date(+date + (i/240-.5)*period*day))));
        line.geometry.computeBoundingSphere();
      }
      const p = mesh.position.clone().project(camera);
      const x = (p.x+1)*w/2, y = (1-p.y)*h/2;
      item.screen = {x,y,r};
      occupied.push({x,y,w:r+2,h:r+2});
    }
    profile?.phase("System labels");
    // Place each name next to its own disc without obscuring a neighbour.
    for (const {name, label, screen: {x,y,r}} of items) {
      const half = name.length * 3.5 + 5;
      const dy = r+14, dx = r+half+5;
      const options = [[0,dy],[0,-dy],[dx,0],[-dx,0],[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy]];
      const [u,v] = options.find(([a,b]) =>
        x+a>half && x+a<w-half && y+b>10 && y+b<h-10 &&
        !occupied.some(box => Math.abs(box.x-x-a)<half+box.w && Math.abs(box.y-y-b)<9+box.h)
      ) ?? [0,dy];
      occupied.push({x:x+u,y:y+v,w:half,h:9});
      label.style.transform = "translate("+(x+u)+"px,"+(y+v)+"px) translate(-50%,-50%)";
    }
    glow.scale.setScalar(180*magnification/unit);
    sky.fov = systemFov;
    sky.quaternion.copy(camera.quaternion);
    sky.setViewOffset(w,h,0,0,w,h);
    frameCapture(sky, view);
    sky.updateMatrixWorld();
    updateStarFrame(date,ecliptic,0);
    profile?.phase("Clear", true);
    renderer.clear();
    profile?.phase("Stars", true);
    renderStars(renderer,sky,1,w);
    profile?.phase("Solar system", true);
    renderer.render(scene,camera);
    state.targets = items.map(({name,screen}) => ({name,...screen}));
    return camera;
  };
}
