import { bayEdge, bayLength } from "./course.js";

export const fareSpeed = 80;
export const fareReward = 0.35;

export function upcomingFare(r) {
  for (const stop of r.stops)
    if (!stop.taken && stop.d >= r.d && stop.d - r.d <= 95) return stop;
}

export function serveFare(r, dt) {
  r.fareFlash = Math.max(0, r.fareFlash - dt);
  const stop = upcomingFare(r);
  if (!stop || stop.d - r.d > bayLength || r.x * stop.side < bayEdge) return;
  // Use the same rounding as the speedometer at the threshold.
  if (Math.round(r.speed * 3.6) > fareSpeed) return;
  stop.taken = true;
  r.fares++;
  r.fareFlash = 1.35;
  r.fareGain = Math.round(Math.min(1 - r.charge, fareReward) * 100);
  r.charge = Math.min(1, r.charge + fareReward);
  r.glow = 0.5;
  r.events.push("charge");
}
