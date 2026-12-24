// Fractions of a lap place encounters. Distances within them are in metres.
export const edge = 6.8; // Limit for the centre of the taxi.
export const ramp = 30,
  gap = 36;
export const bridge = 2 * ramp + gap;
export const flyover = (length) => length * 0.47;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function smooth(fraction) {
  const t = clamp(fraction, 0, 1);
  return t * t * (3 - 2 * t);
}
export function height(d) {
  if (d < 0 || d > bridge) return 0;
  if (d < ramp) return d * 0.16;
  if (d < ramp + gap) {
    const t = (d - ramp) / gap;
    return 4.8 + 12 * t * (1 - t);
  }
  return (bridge - d) * 0.16;
}

// Civilian traffic takes the surface road to the left of the flyover.
export function bypass(d) {
  return smooth((d + 110) / 90) * smooth((bridge + 110 - d) / 90);
}
export const districts = [
  { from: 0, name: "Salt River" },
  { from: 0.13, name: "Woodstock" },
  { from: 0.36, name: "Foreshore" },
  { from: 0.57, name: "Harbour" },
  { from: 0.74, name: "Sea Point" },
  { from: 0.9, name: "Civic Centre" },
];
export function districtAt(fraction) {
  return (
    districts.findLast((district) => fraction >= district.from) ?? districts[0]
  );
}

export const works = [
  { at: 0.245, side: 1, inset: 5.4 },
  { at: 0.615, side: -1, inset: 6.5 },
  { at: 0.845, side: 1, inset: 5.8 },
];
export const taper = 38,
  straight = 26,
  release = 22;
export const workLength = taper + straight + release;
export function limit(d, side, length) {
  for (const work of works) {
    if (work.side !== side) continue;
    const local = d - work.at * length;
    if (local <= 0 || local >= workLength) continue;
    return (
      edge -
      work.inset * Math.min(local / taper, 1, (workLength - local) / release)
    );
  }
  return edge;
}

// Each pair is [thousandths of a lap, lateral position]. Short chains reward
// lining up before the bend. Keep the final straight free for an overtake.
const charges = [
  [21, 0],
  [56, -2],
  [92, 3.8],
  [126, 0],
  [162, 4.2],
  [180, 1.8],
  [213, -4],
  [250, -2.5],
  [275, -4.8],
  [315, 2],
  [349, 5],
  [386, -3.5],
  [410, -1.5],
  [439, 2],
  [459, 0],
  [536, -2.3],
  [572, 4],
  [605, 1.8],
  [635, 3.6],
  [665, 5],
  [710, -2.5],
  [748, -4],
  [789, 2],
  [822, 4],
  [853, -1.4],
  [873, -3.5],
  [915, 1.4],
  [943, 4.4],
  [971, 1],
];
// Allow at least 1.5 seconds between warnings even at 135 km/h.
const holes = [
  [43, 3.6],
  [79, -1.8],
  [111, -3],
  [139, -4.4],
  [167, -1.6],
  [196, 4.8],
  [228, 1.8],
  [293, -1],
  [327, -3.5],
  [363, 2.2],
  [403, 4.5],
  [432, -3.8],
  [557, 0.7],
  [592, -4],
  [668, -2],
  [699, 3.5],
  [731, 0],
  [760, 1.6],
  [793, -3.5],
  [830, -2.5],
  [893, 3.5],
  [921, -4.1],
  [953, -1.6],
];

// The commuter stands on the pavement at the far end of the marked bay.
export const bays = [
  { at: 0.127, side: 1 },
  { at: 0.35, side: -1 },
  { at: 0.781, side: 1 },
];
export const bayLength = 24,
  bayEdge = 4.3;
export const cargo = [
  { at: 0.06, side: 1 },
  { at: 0.187, side: -1 },
  { at: 0.382, side: 1 },
  { at: 0.574, side: -1 },
  { at: 0.716, side: 1 },
  { at: 0.943, side: -1 },
];
const roadside = [
  ...bays.map((bay) => ({ ...bay, before: bayLength })),
  ...cargo,
];

// Through traffic eases around the marked kerb space. The player and other
// taxis can still drive all the way to the kerb here.
export function keepClear(x, d, length) {
  if (Math.abs(x) <= 3) return x;
  for (const zone of roadside) {
    if (zone.side * x < 0) continue;
    const z = zone.at * length - d;
    const before = zone.before ?? 0;
    if (z < -40 || z > 40 + before) continue;
    const fraction = smooth((40 + z) / 34) * smooth((40 + before - z) / 34);
    return x + (zone.side * 3 - x) * fraction;
  }
  return x;
}

// Initial positions and cruising speeds. Only the two taxis count toward rank.
const traffic = [
  ["bike", 18, -4.7, 15],
  ["car", 49, 4.8, 17],
  ["bus", 89, 0, 12],
  ["bike", 112, -4.7, 16],
  ["bakkie", 143, 4.8, 14],
  ["car", 178, -4.8, 17],
  ["bike", 204, 4.7, 15],
  ["bus", 238, -4.8, 12],
  ["car", 260, 0, 16],
  ["bakkie", 311, 4.8, 14],
  ["car", 367, -4.8, 16],
  ["bike", 397, 4.7, 16],
  ["bus", 440, 4.8, 12],
  ["car", 461, 0, 16],
  ["bike", 496, -4.7, 15],
  ["car", 528, 4.8, 16],
  ["bakkie", 571, 0, 14],
  ["bus", 609, -4.8, 12],
  ["bike", 635, 4.7, 16],
  ["car", 689, -4.8, 17],
  ["bus", 738, 4.8, 12],
  ["bakkie", 758, -4.8, 14],
  ["car", 820, 0, 17],
  ["bike", 866, -4.7, 16],
  ["bus", 909, 4.8, 12],
  ["car", 975, -4.8, 17],
  ["car", 31, 0, 15],
  ["bike", 69, 4.7, 17],
  ["bike", 156, -4.7, 16],
  ["car", 222, 4.8, 16],
  ["bike", 284, -4.7, 15],
  ["car", 340, 0, 17],
  ["bike", 420, -4.7, 16],
  ["car", 548, -4.8, 16],
  ["bike", 664, 4.7, 17],
  ["car", 714, 0, 16],
  ["bike", 795, 4.7, 17],
  ["car", 890, -4.8, 15],
  ["bike", 942, 4.7, 16],
];
export function roadObjects(length) {
  const items = [];
  function add(type, position, x, v = 0) {
    items.push({
      type,
      d: (position * length) / 1000,
      x,
      base: x,
      v,
      cruise: v,
      cool: 0,
    });
  }
  for (const pair of charges) add("charge", ...pair);
  for (const pair of holes) add("hole", ...pair);
  for (const { at, side } of cargo) add("crate", at * 1000, side * 5.7);
  const counts = {};
  for (const row of traffic) {
    add(...row);
    const type = row[0];
    counts[type] ??= 0;
    items.at(-1).phase = counts[type]++ * 2.7;
  }
  return items;
}
