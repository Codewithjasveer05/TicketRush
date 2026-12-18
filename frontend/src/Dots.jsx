// import { useEffect, useRef } from 'react';

// // Every dot is one person (or a group of people when the crowd is big).
// const W = 560;
// const H = 220;
// const MAX_DOTS = 240;

// // a fixed "random" number for each dot, so dots do not jump around
// function rnd(i, k) {
//   const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
//   return x - Math.floor(x);
// }
// function grid(idx, cols, x0, y0, sx, sy) {
//   return [x0 + (idx % cols) * sx, y0 + Math.floor(idx / cols) * sy];
// }

// export default function Dots({ frame, settings, protectedSide }) {
//   const canvasRef = useRef(null);
//   const live = useRef({ frame: null, settings: null });
//   live.current = { frame, settings };

//   useEffect(() => {
//     const canvas = canvasRef.current;
//     const ctx = canvas.getContext('2d');
//     ctx.scale(2, 2);
//     let raf = 0;
//     let key = null;
//     let dots = [];
//     // colours come from styles.css, so changing the theme changes the dots too
//     let COL = {}, PANEL = '#000', MUTED = '#888', DOOR = '#fff';
//     function readColors() {
//       const cs = getComputedStyle(canvas);
//       const v = (n) => cs.getPropertyValue(n).trim();
//       COL = { wait: v('--muted'), blue: v('--accent'), green: v('--good'), amber: v('--warn'), red: v('--bad'), dim: v('--dim') };
//       PANEL = v('--panel'); MUTED = v('--muted'); DOOR = v('--text');
//     }

//     function box(x, y, w, h, color, label) {
//       ctx.fillStyle = PANEL;
//       ctx.strokeStyle = color;
//       ctx.lineWidth = 2;
//       ctx.beginPath();
//       ctx.roundRect(x, y, w, h, 10);
//       ctx.fill();
//       ctx.stroke();
//       ctx.fillStyle = color;
//       ctx.font = '700 12px Inter, Segoe UI, sans-serif';
//       ctx.textAlign = 'center';
//       ctx.fillText(label, x + w / 2, y + 16);
//     }
//     function label(text, x, y) {
//       ctx.fillStyle = MUTED;
//       ctx.font = '600 11px Inter, Segoe UI, sans-serif';
//       ctx.textAlign = 'left';
//       ctx.fillText(text, x, y);
//     }

//     function loop(now) {
//       const { frame: f, settings: s } = live.current;
//       readColors();
//       ctx.clearRect(0, 0, W, H);

//       const status = f ? f.status : 'ready';
//       const sColor = status === 'down' ? COL.red : status === 'overloaded' ? COL.amber : COL.green;

//       // ---- background scene ----
//       label('CROWD', 14, 18);
//       label('GOT A TICKET', 380, 18);
//       if (protectedSide) {
//         ctx.fillStyle = DOOR;
//         ctx.fillRect(230, 36, 4, 150);                 // the door
//         label('DOOR', 222, 202);
//         box(258, 84, 90, 52, sColor, 'SERVER OK');
//       } else {
//         box(200, 62, 100, 96, sColor, status === 'down' ? 'SERVER DOWN' : status === 'overloaded' ? 'OVERLOADED' : 'SERVER');
//         if (status === 'down') {
//           ctx.strokeStyle = COL.red;
//           ctx.lineWidth = 4;
//           ctx.beginPath();
//           ctx.moveTo(228, 100); ctx.lineTo(272, 142);
//           ctx.moveTo(272, 100); ctx.lineTo(228, 142);
//           ctx.stroke();
//         }
//       }

//       if (s) {
//         const D = Math.min(MAX_DOTS, s.crowd);
//         if (key !== s) {
//           key = s;
//           dots = Array.from({ length: D }, (_, i) => ({ x: -20, y: 80 + rnd(i, 9) * 60, c: COL.wait, a: 1 }));
//         }
//         const scale = s.crowd / D;
//         let arrived = 0, done = 0, sold = 0, gave = 0, err = 0, inside = 0;
//         if (f) {
//           arrived = Math.min(D, Math.round((D * (f.t + 0.25)) / 1));
//           done = Math.round(f.got / scale);
//           sold = Math.round(f.soldOut / scale);
//           gave = Math.round(f.gaveUp / scale);
//           err = Math.round(f.errors / scale);
//           inside = protectedSide ? Math.max(f.load > 0 ? 1 : 0, Math.round(f.load / scale)) : 0;
//         }
//         // categories in order: done, sold out, gave up, error, inside, rest
//         let b = 0;
//         const b1 = Math.min(arrived, (b += done));
//         const b2 = Math.min(arrived, (b += sold));
//         const b3 = Math.min(arrived, (b += gave));
//         const b4 = Math.min(arrived, (b += err));
//         const b5 = Math.min(arrived, (b += inside));
//         const restCount = Math.max(0, arrived - b5);
//         const R = Math.min(88, 16 + Math.sqrt(restCount) * 5);
//         const wob = (i, k) => Math.sin(now / 260 + i * 1.7 + k) * 1.6;

//         dots.forEach((d, i) => {
//           let tx, ty, color = COL.wait, alpha = 1;
//           if (i >= arrived) {
//             tx = -20; ty = 80 + rnd(i, 9) * 60;
//           } else if (i < b1) {
//             [tx, ty] = grid(i, 16, 380, 30, 10, 11);
//             color = COL.green;
//           } else if (i < b2) {
//             [tx, ty] = grid(i, 16, 380, 30, 10, 11);
//             color = COL.dim;
//           } else if (i < b3) {
//             [tx, ty] = grid(i - b2, 18, 14, 150, 10, 10);
//             color = COL.red; alpha = 0.45;
//           } else if (i < b4) {
//             const ang = rnd(i, 1) * Math.PI * 2;
//             tx = 250 + Math.cos(ang) * (70 + rnd(i, 2) * 40);
//             ty = 110 + Math.sin(ang) * (50 + rnd(i, 3) * 40);
//             color = COL.red;
//           } else if (i < b5) {
//             tx = 303 + (rnd(i, 4) - 0.5) * 50 + wob(i, 0);
//             ty = 118 + (rnd(i, 5) - 0.5) * 16 + wob(i, 2);
//             color = COL.green;
//           } else if (protectedSide) {
//             const k = i - b5; // 0 = front of the line
//             const [gx, gy] = grid(k, 20, 0, 30, 10, 13);
//             tx = 218 - gx;
//             ty = gy;
//             color = COL.wait;
//           } else {
//             const ang = rnd(i, 1) * Math.PI * 2;
//             const r = Math.sqrt(rnd(i, 2)) * R;
//             tx = 250 + Math.cos(ang) * r + wob(i, 0);
//             ty = 110 + Math.sin(ang) * r * 0.9 + wob(i, 2);
//             color = status === 'down' ? COL.red : f && f.load > s.capacity ? COL.amber : COL.blue;
//           }
//           d.x += (tx - d.x) * 0.16;
//           d.y += (ty - d.y) * 0.16;
//           d.c = color; d.a = alpha;
//         });

//         dots.forEach((d) => {
//           if (d.x < -5) return;
//           ctx.globalAlpha = d.a;
//           ctx.fillStyle = d.c;
//           ctx.beginPath();
//           ctx.arc(d.x, d.y, 3.3, 0, Math.PI * 2);
//           ctx.fill();
//         });
//         ctx.globalAlpha = 1;

//         if (s.crowd > D) {
//           label('1 dot = ' + Math.round(scale).toLocaleString('en-US') + ' people', 14, 212);
//         }
//       } else {
//         ctx.fillStyle = MUTED;
//         ctx.font = '500 14px Inter, Segoe UI, sans-serif';
//         ctx.textAlign = 'center';
//         ctx.fillText('Press start: every dot is a person', 280, 205);
//       }
//       raf = requestAnimationFrame(loop);
//     }
//     raf = requestAnimationFrame(loop);
//     return () => cancelAnimationFrame(raf);
//   }, [protectedSide]);

//   return (
//     <canvas
//       ref={canvasRef}
//       width={W * 2}
//       height={H * 2}
//       className="dots"
//       role="img"
//       aria-label={protectedSide ? 'Dots waiting in a line and entering one by one' : 'Dots crowding the server'}
//     />
//   );
// }