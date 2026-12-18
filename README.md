# TicketRush

An interactive simulator that shows what **backpressure** does during a ticket sale.

You choose how many tickets exist and how many people rush to buy them. The page runs the same crowd against the same server twice:

- **Without backpressure:** everyone hits the server at once. It gets overloaded and crashes.
- **With backpressure:** a waiting room lets people in at a steady speed. The server stays healthy and the tickets sell.

**Live demo:** :- https://ticketrush-lab.onrender.com

## The problem

In a flash sale, thousands of people click "Buy" in the same second. If the server tries to answer everyone at once, it slows down and then crashes. Even the people who could have gotten a ticket get nothing.

**Backpressure** fixes this. The system holds the crowd in a waiting room and lets people in at a speed the server can handle.

## Example result

200 tickets, 5,000 people, server limit of 100 requests at once, waiting room lets in 20 per second:

| | Without backpressure | With backpressure |
|---|---|---|
| Server | Crashes | Stays healthy |
| Got a ticket | 7 | 200 |
| Got an error | 4,993 | 0 |

## Features

- Set tickets, crowd size, server limit and waiting-room speed
- Four presets: Calm day, Busy, Big rush, Huge rush
- Side-by-side comparison with a live "requests at the server" bar
- Plain-language summary after each run
- Responsive layout for phones and desktops

## How it works

The backend runs a small step-by-step simulation (one step is 0.25 seconds):

- Everyone arrives within the first second.
- **Without backpressure:** all requests go straight to the server. When too many are waiting, the server gets slower. If more than **limit × 20** requests are waiting, the server crashes. People who wait longer than 5 seconds give up.
- **With backpressure:** people wait in a line and are let in at a fixed rate, never more than the server can handle. Once the tickets are gone, everyone left is told "sold out".

> This is a simulation. The numbers come from simple maths that copies how a real server behaves, so anyone can try any crowd size safely.

## Tech stack

- **Frontend:** React 18, Vite
- **Backend:** Node.js, Express
- **No database needed**

## Getting started

You need Node.js 18 or newer.

```bash
git clone https://github.com/Codewithjasveer05/TicketRush.git
cd TicketRush
npm run install:all
npm run dev
```

Open http://localhost:5173

- Frontend runs on port `5173`
- Backend runs on port `4000`

## Production build

```bash
npm run build
npm start
```

The Express server serves the built website and the API together on one port (default `4000`).

## API

**`GET /api/health`** returns `{ "ok": true }`

**`POST /api/simulate`**

```json
{ "tickets": 200, "crowd": 5000, "capacity": 100, "admitPerSec": 20 }
```

Returns the settings and the frame-by-frame results for both modes (`without` and `with`). Numbers are limited to safe ranges (up to 100,000 tickets and people).

## Project structure

```
TicketRush/
├── package.json          # one command runs both sides
├── backend/
│   └── src/
│       ├── server.js     # Express server and API
│       └── simulate.js   # the simulation
└── frontend/
    └── src/
        ├── App.jsx       # the page
        ├── main.jsx
        └── styles.css
```

## Deploy on Render

- **Build command:** `npm install --prefix backend && npm install --include=dev --prefix frontend && npm run build --prefix frontend`
- **Start command:** `npm start --prefix backend`
- No environment variables needed.

## Author

Jasveer Singh · [GitHub](https://github.com/Codewithjasveer05) 
 [LinkedIn](https://linkedin.com/in/jasveer-singh)