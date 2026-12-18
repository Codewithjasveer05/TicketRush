import { useEffect, useRef, useState } from 'react';

const PRESETS = [
  { label: 'Calm day', tickets: 200, crowd: 300, capacity: 100, admitPerSec: 20 },
  { label: 'Busy', tickets: 200, crowd: 800, capacity: 100, admitPerSec: 20 },
  { label: 'Big rush', tickets: 200, crowd: 5000, capacity: 100, admitPerSec: 20 },
  { label: 'Huge rush', tickets: 1000, crowd: 20000, capacity: 200, admitPerSec: 50 },
];

const nf = (n) => Math.round(n).toLocaleString('en-US');

function Field({ label, hint, value, onChange }) {
  return (
    <label className="field">
      <span className="lab">{label}</span>
      <input
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^0-9]/g, ''))}
      />
      <span className="hint">{hint}</span>
    </label>
  );
}

function Panel({ title, kind, frame, settings, protectedSide }) {
  const f = frame;
  const crashAt = settings ? settings.crashAt : 1;
  const limit = settings ? settings.capacity : 1;
  const pct = f ? Math.min(100, (f.load / crashAt) * 100) : 0;
  const limitPct = (limit / crashAt) * 100;
  const status = f ? f.status : 'ready';
  const color = status === 'down' ? 'red' : status === 'overloaded' ? 'amber' : 'green';
  const badge = { ready: 'READY', ok: 'SERVER OK', overloaded: 'OVERLOADED', down: 'SERVER DOWN' }[status];

  return (
    <section className={'panel side ' + (status === 'down' ? 'isdown' : kind === 'good' ? 'isgood' : '')}>
      <div className="phead">
        <h2>{title}</h2>
        <span className={'badge ' + color}>{badge}</span>
      </div>

      <div className="lab">REQUESTS AT THE SERVER RIGHT NOW</div>
      <div className="bar">
        <div className={'barfill ' + color} style={{ width: pct + '%' }} />
        <div className="limitline" style={{ left: limitPct + '%' }} />
      </div>
      <div className="barnote">
        <span className="mono">{f ? nf(f.load) : 0}</span> now · line = server limit ({nf(limit)}) · right end = crash
      </div>

      <div className="rows">
        <div className="row"><span>Got a ticket</span><b className={'mono ' + (protectedSide ? 'green' : '')}>{f ? nf(f.got) : '-'}</b></div>
        {protectedSide ? (
          <div className="row"><span>Waiting calmly in line</span><b className="mono">{f ? nf(f.inLine) : '-'}</b></div>
        ) : (
          <>
            <div className="row"><span>Gave up (too slow)</span><b className="mono red">{f ? nf(f.gaveUp) : '-'}</b></div>
            <div className="row"><span>Got an error (server crashed)</span><b className="mono red">{f ? nf(f.errors) : '-'}</b></div>
          </>
        )}
        <div className="row"><span>Told "sold out"</span><b className="mono">{f ? nf(f.soldOut) : '-'}</b></div>
        <div className="row"><span>Slowest wait</span><b className={'mono ' + (!protectedSide && f && f.slowest > 3 ? 'red' : '')}>{f ? f.slowest.toFixed(1) + ' s' : '-'}</b></div>
      </div>
    </section>
  );
}

export default function App() {
  const [tickets, setTickets] = useState('200');
  const [crowd, setCrowd] = useState('5000');
  const [capacity, setCapacity] = useState('100');
  const [admit, setAdmit] = useState('20');

  const [result, setResult] = useState(null);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const raf = useRef(0);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function applyPreset(p) {
    setTickets(String(p.tickets));
    setCrowd(String(p.crowd));
    setCapacity(String(p.capacity));
    setAdmit(String(p.admitPerSec));
  }

  async function start() {
    setError('');
    cancelAnimationFrame(raf.current);
    try {
      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tickets: Number(tickets) || 1,
          crowd: Number(crowd) || 1,
          capacity: Number(capacity) || 1,
          admitPerSec: Number(admit) || 1,
        }),
      });
      if (!res.ok) throw new Error('Server said ' + res.status);
      const data = await res.json();
      setResult(data);
      play(data);
    } catch (e) {
      setError('Could not reach the server. Is the backend running? (' + e.message + ')');
    }
  }

  function play(data) {
    const total = data.without.length;
    // the animation always takes about 12 seconds, however long the real event is
    const fps = Math.max(4, total / 12);
    const t0 = performance.now();
    setPlaying(true);
    const tick = (now) => {
      const i = Math.min(total - 1, Math.floor(((now - t0) / 1000) * fps));
      setIdx(i);
      if (i < total - 1) raf.current = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    raf.current = requestAnimationFrame(tick);
  }

  const a = result ? result.without[idx] : null;
  const b = result ? result.with[idx] : null;
  const done = result && !playing && idx === result.without.length - 1;
  const s = result ? result.settings : null;

  let story = 'Choose your numbers (or a preset) and press the button.';
  if (playing && a) story = 'Clock: ' + a.t.toFixed(1) + ' seconds after the sale opened.';
  if (done) {
    const A = a, B = b;
    if (A.status === 'down') {
      story = 'Without backpressure the server crashed. ' + nf(A.got) + ' people got a ticket and ' + nf(A.errors + A.gaveUp) +
        ' got nothing. With backpressure ' + nf(B.got) + ' people got a ticket' + (B.got < s.tickets ? ' (the line was still moving).' : ' and the server stayed calm.');
    } else if (A.gaveUp > 0) {
      story = 'Without backpressure the server did not crash, but it got so slow that ' + nf(A.gaveUp) + ' people gave up waiting. With backpressure nobody gave up and ' + nf(B.got) + ' got a ticket.';
    } else {
      story = 'The crowd was small enough that both sides coped. Try a bigger crowd to see the difference.';
    }
  }

  return (
    <div className="page">
      <header>
        <h1>TicketRush Lab</h1>
        <p>Set the tickets and the crowd. Press start. See what backpressure does.</p>
      </header>

      <section className="panel controls">
        <div className="presets">
          <span className="lab">TRY A PRESET</span>
          {PRESETS.map((p) => (
            <button key={p.label} className="chip" onClick={() => applyPreset(p)} disabled={playing}>{p.label}</button>
          ))}
        </div>
        <div className="fields">
          <Field label="TICKETS FOR SALE" hint="how many seats exist" value={tickets} onChange={setTickets} />
          <Field label="PEOPLE IN THE CROWD" hint="all arrive in 1 second" value={crowd} onChange={setCrowd} />
          <Field label="SERVER CAN HANDLE" hint="requests at once" value={capacity} onChange={setCapacity} />
          <Field label="LET IN PER SECOND" hint="backpressure speed" value={admit} onChange={setAdmit} />
        </div>
        <button className="go" onClick={start} disabled={playing}>
          {playing ? 'Running...' : result ? 'Run again' : 'Start the rush'}
        </button>
        {error && <p className="err">{error}</p>}
      </section>

      <div className="story" role="status">{story}</div>

      <div className="sides">
        <Panel title="Without backpressure" kind="bad" frame={a} settings={s} protectedSide={false} />
        <Panel title="With backpressure" kind="good" frame={b} settings={s} protectedSide={true} />
      </div>
    </div>
  );
}