// NOAA GFS 1 degree analysis, ordered from low to high.
export const levels = [850, 600, 300];
const points = 360 * 181;
function check(ok) {
  if (!ok) throw Error("Unexpected GFS wind format");
}
function signed(v, bits) {
  const sign = 2 ** (bits - 1);
  return v >= sign ? sign - v : v;
}
// Restricted GRIB2 templates 5.3 and 7.3 (complex packing with spatial
// differencing). Accept only complete, north-to-south 360 x 181 grids.
function component(buffer, offset, category, parameter, surface, pressure) {
  const d = new DataView(buffer, offset);
  const u = (i) => d.getUint32(i),
    b = (i) => d.getUint8(i);
  check(u(0) === 0x47524942 && b(7) === 2 && u(8) === 0);
  const size = u(12);
  check(size <= d.byteLength && u(size - 4) === 0x37373737);
  const section = [];
  for (let i = 16; i < size - 4; i += u(i)) {
    check(u(i) >= 5 && i + u(i) <= size - 4);
    section[b(i + 4)] = i;
  }
  const [, , , grid, field, s, bitmap, data] = section;
  check(grid && field && s && bitmap && data && b(bitmap + 5) === 255);
  check(
    u(grid + 30) === 360 &&
      u(grid + 34) === 181 &&
      b(grid + 71) === 0 &&
      u(grid + 50) === 0,
  );
  check(
    b(field + 9) === category &&
      b(field + 10) === parameter &&
      b(field + 22) === surface &&
      (!pressure || u(field + 24) === pressure * 100),
  );
  check(u(s + 5) === points && d.getUint16(s + 9) === 3 && b(s + 22) === 0);
  const groups = u(s + 31),
    order = b(s + 47),
    bits = 8 * b(s + 48);
  check(
    groups > 0 && groups <= points && (order === 1 || order === 2) && bits > 0,
  );
  let pos = (data + 5) * 8;
  function read(n) {
    check(n <= 32 && pos + n <= (size - 4) * 8);
    let value = 0;
    while (n) {
      const take = Math.min(n, 8 - (pos % 8));
      value =
        value * 2 ** take +
        ((b(pos >> 3) >> (8 - (pos % 8) - take)) & ((1 << take) - 1));
      pos += take;
      n -= take;
    }
    return value;
  }
  const values = new Float64Array(points);
  for (let i = 0; i < order; i++) values[i] = read(bits);
  const min = signed(read(bits), bits);
  function table(n) {
    const a = Array.from({ length: groups }, () => read(n));
    pos = Math.ceil(pos / 8) * 8;
    return a;
  }
  const refs = table(b(s + 19)),
    widths = table(b(s + 36)),
    lengths = table(b(s + 46));
  let i = 0;
  for (let g = 0; g < groups; g++) {
    const length =
      g === groups - 1 ? u(s + 42) : u(s + 37) + lengths[g] * b(s + 41);
    check(i + length <= points);
    for (let j = 0; j < length; j++, i++) {
      const delta = min + refs[g] + read(widths[g] + b(s + 35));
      if (i >= order)
        values[i] =
          delta +
          values[i - 1] +
          (order === 2 ? values[i - 1] - values[i - 2] : 0);
    }
  }
  check(i === points);
  const ref = d.getFloat32(s + 11),
    scale = 2 ** signed(d.getUint16(s + 15), 16),
    decimal = 10 ** -signed(d.getUint16(s + 17), 16);
  for (let k = 0; k < points; k++) {
    values[k] = (ref + values[k] * scale) * decimal;
    check(Math.abs(values[k]) < 150);
  }
  return { values, size };
}

export async function fetchWind(time) {
  const stamp = new Date(time).toISOString();
  const base =
    "https://noaa-gfs-bdp-pds.s3.amazonaws.com/gfs." +
    stamp.slice(0, 10).replaceAll("-", "") +
    "/" +
    stamp.slice(11, 13) +
    "/atmos/gfs.t" +
    stamp.slice(11, 13) +
    "z.pgrb2.1p00.f000";
  const signal = AbortSignal.timeout(30000);
  const idx = await fetch(base + ".idx", { signal });
  check(idx.ok);
  const lines = (await idx.text()).split("\n");

  async function records(names, fields) {
    const i = lines.findIndex((line) => line.includes(":" + names[0] + ":"));
    check(
      i >= 0 &&
        names.every((name, j) => lines[i + j]?.includes(":" + name + ":")),
    );
    const start = Number(lines[i].split(":")[1]),
      end = Number(lines[i + names.length].split(":")[1]) - 1;
    check(end > start && end - start < 1000000);
    const res = await fetch(base, {
      signal,
      headers: { Range: "bytes=" + start + "-" + end },
    });
    check(res.status === 206);
    const buf = await res.arrayBuffer();
    let offset = 0;
    return fields.map((args) => {
      const { values, size } = component(buf, offset, ...args);
      offset += size;
      return values;
    });
  }
  const [cover, ...winds] = await Promise.all([
    records(
      [
        "LCDC:low cloud layer",
        "MCDC:middle cloud layer",
        "HCDC:high cloud layer",
      ],
      [
        [6, 3, 214],
        [6, 4, 224],
        [6, 5, 234],
      ],
    ),
    ...levels.map((level) =>
      records(
        ["UGRD:" + level + " mb", "VGRD:" + level + " mb"],
        [
          [2, 2, 100, level],
          [2, 3, 100, level],
        ],
      ),
    ),
  ]);
  return levels.map((pressure, i) => ({
    pressure,
    u: winds[i][0],
    v: winds[i][1],
    cover: cover[i],
  }));
}
