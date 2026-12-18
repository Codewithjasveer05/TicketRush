// The simulation. No database, no Redis: just plain maths that behaves like a real server.
// Time moves in small steps of 0.25 seconds.

const DT = 0.25;            // one step = 0.25 seconds
const WORK = 0.5;           // seconds one request needs when the server is calm
const PATIENCE = 5;         // seconds a person waits before giving up
const CRASH_FACTOR = 20;    // server dies if it holds more than (limit x 20) requests
const ARRIVE_STEPS = 4;     // the whole crowd arrives within the first second
const MAX_STEPS = 480;      // never simulate more than 120 seconds

// how many people arrive in this step
function arrivals(step, crowd) {
  if (step >= ARRIVE_STEPS) return 0;
  return (
    Math.floor((crowd * (step + 1)) / ARRIVE_STEPS) -
    Math.floor((crowd * step) / ARRIVE_STEPS)
  );
}

// ---------- WITHOUT backpressure: everybody hits the server at once ----------
function withoutBackpressure({ tickets, crowd, capacity }) {
  const queue = []; // groups of people: { at: arrival time, n: how many }
  let backlog = 0;  // people currently at the server
  let got = 0, gaveUp = 0, errors = 0, soldOut = 0;
  let slowest = 0, peak = 0, carry = 0, down = false;
  const frames = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    const t = step * DT;

    const a = arrivals(step, crowd);
    if (a > 0) {
      if (down) errors += a;
      else { queue.push({ at: t, n: a }); backlog += a; }
    }
    peak = Math.max(peak, backlog);

    // too many people at once -> the server crashes
    if (!down && backlog > capacity * CRASH_FACTOR) {
      down = true;
      errors += backlog;
      queue.length = 0;
      backlog = 0;
    }

    if (!down && backlog > 0) {
      // overloaded servers get slower, not faster
      const slow = backlog > capacity ? Math.max(0.15, capacity / backlog) : 1;
      carry += (capacity / WORK) * DT * slow;
      let n = Math.floor(carry);
      carry -= n;
      while (n > 0 && queue.length) {
        const g = queue[0];
        const take = Math.min(n, g.n);
        const sold = Math.min(take, tickets - got);
        got += sold;
        soldOut += take - sold;
        slowest = Math.max(slowest, t - g.at + WORK);
        g.n -= take; backlog -= take; n -= take;
        if (g.n === 0) queue.shift();
      }
      // people who waited too long give up
      while (queue.length && t - queue[0].at > PATIENCE) {
        gaveUp += queue[0].n;
        backlog -= queue[0].n;
        slowest = Math.max(slowest, PATIENCE);
        queue.shift();
      }
    }

    frames.push({
      t,
      load: down ? peak : backlog,
      inLine: 0,
      got, gaveUp, errors, soldOut,
      slowest: Math.round(slowest * 10) / 10,
      status: down ? 'down' : backlog > capacity ? 'overloaded' : 'ok',
    });

    if (step >= ARRIVE_STEPS && backlog === 0) break;
  }
  return frames;
}

// ---------- WITH backpressure: a waiting room lets people in slowly ----------
function withBackpressure({ tickets, crowd, capacity, admitPerSec }) {
  // the waiting room never lets in more than the server can handle
  const rate = Math.min(admitPerSec, capacity / WORK);
  const line = [];
  let inLine = 0, got = 0, soldOut = 0, slowest = 0, carry = 0, peakLoad = 0;
  const frames = [];

  for (let step = 0; step < MAX_STEPS; step++) {
    const t = step * DT;

    const a = arrivals(step, crowd);
    if (a > 0) { line.push({ at: t, n: a }); inLine += a; }

    let load = 0;
    if (got < tickets && inLine > 0) {
      carry += rate * DT;
      let n = Math.floor(carry);
      carry -= n;
      while (n > 0 && line.length && got < tickets) {
        const g = line[0];
        const take = Math.min(n, g.n, tickets - got);
        got += take;
        load += take;
        slowest = Math.max(slowest, t - g.at + WORK);
        g.n -= take; inLine -= take; n -= take;
        if (g.n === 0) line.shift();
      }
    }
    // tickets finished: everybody still in line is told "sold out" politely
    if (got >= tickets && inLine > 0) {
      soldOut += inLine;
      inLine = 0;
      line.length = 0;
    }
    // people inside the server right now = admitted per second x work time
    const inside = Math.round((load / DT) * WORK);
    peakLoad = Math.max(peakLoad, inside);

    frames.push({
      t,
      load: inside,
      inLine,
      got, gaveUp: 0, errors: 0, soldOut,
      slowest: Math.round(slowest * 10) / 10,
      status: 'ok',
    });

    if (step >= ARRIVE_STEPS && inLine === 0) break;
  }
  frames[frames.length - 1].load = 0; // everybody is done, server is idle
  return frames;
}

// make both lists the same length so the screen can play them together
function pad(frames, length) {
  const out = frames.slice();
  const last = frames[frames.length - 1];
  while (out.length < length) {
    out.push({ ...last, t: out.length * DT, load: last.status === 'down' ? last.load : 0 });
  }
  return out;
}

export function simulate(input) {
  const a = withoutBackpressure(input);
  const b = withBackpressure(input);
  const len = Math.max(a.length, b.length);
  return {
    settings: { ...input, crashAt: input.capacity * CRASH_FACTOR, patience: PATIENCE },
    without: pad(a, len),
    with: pad(b, len),
  };
}