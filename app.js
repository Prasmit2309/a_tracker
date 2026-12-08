const RAD = Math.PI / 180;
const $ = id => document.getElementById(id);

// this part is gonna be mostly data
// a = orbit size, in AU, e = how stretched the orbit is, i = tilt, 
// node / peri / m = angles in degrees.

function body(name, a, e, i, node, peri, M, color, type) {
    return {name, a, e, i, node, peri, M, color, type};
}

const planets = [
    body("Mercury", 0.387, 0.206, 7.0, 48.33, 29.12, 174.8, "#b0b0b0", "Planet"),
    body("Venus", 0.723, 0.007, 3.4, 76.68, 54.88, 50.4, "#e8c98a", "Planet"),
    body("Earth", 1.000, 0.017, 0.0, 0, 102.94, 357.5, "#4da6ff", "Planet"),
    body("Mars", 1.524, 0.093, 1.9, 49.56, 286.5, 19.4, "#ff4d4d", "Planet"),
    body("Jupiter", 5.203, 0.049, 1.3, 100.56, 273.9, 20.0, "#d9b38c", "Planet"),
    body("Saturn", 9.537, 0.056, 2.5, 113.71, 339.4, 317.0, "#e8d9a0", "Planet"),
    body("Uranus", 19.191, 0.046, 0.8, 74.23, 96.99, 142.0, "#8fe3e8", "Planet"),
    body("Neptune", 30.068, 0.010, 1.8, 131.72, 272.85, 256.0, "#5a79ff", "Planet"),
];

const MAIN = "Main-Belt Asteroid", NEAR = "Near-Earth Asteroid";
const ASTEROIDS = [
    body("Ceres", 2.767, 0.076, 10.6, 80.3, 73.6, 95.9, "#9fb3d1", MAIN),
    body("Vesta", 2.361, 0.089, 7.1, 103.8, 150.6, 36.0, "#9fb3d1", MAIN),
    body("Pallas", 2.773, 0.231, 34.8, 173.1, 310.2, 38.0, "#9fb3d1", MAIN),
    body("Hygiea", 3.139, 0.119, 3.8, 283.7, 283.5, 90.0, "#9fb3d1", MAIN),
    body("Juno", 2.670, 0.255, 12.9, 169.9, 169.9, 0.0, "#9fb3d1", MAIN),
    body("Psyche", 2.922, 0.140, 3.1, 150.0, 150.0, 0.0, "#9fb3d1", MAIN),
    body("Eros", 1.458, 0.223, 10.8, 304.4, 178.7, 0.0, "#ff6b6b", NEAR),
    body("Apophis", 0.922, 0.191, 3.3, 204.4, 126.4, 0.0, "#ff6b6b", NEAR),
    body("Bennu", 1.126, 0.203, 6.0, 2.0, 66.2, 0.0, "#ff6b6b", NEAR),
    body("Ryugu", 1.189, 0.190, 5.9, 251.0, 71.0, 0.0, "#ff6b6b", NEAR),
    body("Itokawa", 1.324, 0.280, 1.6, 69.0, 162.0, 0.0, "#ff6b6b", NEAR),
    body("Icarus", 1.078, 0.827, 22.8, 31.0, 31.0, 0.0, "#ff6b6b", NEAR),
    body("Didymos", 1.644, 0.380, 3.2, 174.0, 174.0, 0.0, "#ff6b6b", NEAR),
];

const all = planets.concat(ASTEROIDS);
const earth = planets[2];
// Orbit math
// used help of ai here because i didnt know how to do this.

function orbitPoint(b,E) {
    const x = b.a * (Math.cos(E) - b.e);
    const y = b.a * Math.sqrt(1 - b.e * b.e) * Math.sin(E);
    
    const w = b.peri * RAD;
    const inc = b.i * RAD;
    const node = b.node * RAD;

    const x1 = x * Math.cos(w) - y * Math.sin(w);
    const y1 = x * Math.sin(w) + y * Math.cos(w);

    return [
    x1 * Math.cos(node) - y1 * Math.cos(inc) * Math.sin(node),
    x1 * Math.sin(node) + y1 * Math.cos(inc) * Math.cos(node),
    y1 * Math.sin(inc),
  ];
 
}

function getPosition(b, days) {
  const degreesPerDay = 360 / (365.25 * Math.pow(b.a, 1.5));
  const M = (b.M + degreesPerDay * days) * RAD;
  let E = M;

  for (let n = 0; n < 30; n++) {
    E = M + b.e * Math.sin(E);
  }

  return orbitPoint(b, E);
}

all.forEach(b => {
    b.path = [];
    for (let k = 0; k <= 120; k++) {
        b.path.push(orbitPoint(b, (k / 120)* 2 *Math.PI));
    }
});

// setup canvas 
const canvas = $("c");
const ctx = canvas.getContext("2d");

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

window.addEventListener("resize", resize);
resize();

const startOfTime = Date.UTC(2000,0,1,12);
function today() {
    return(Date.now() - startOfTime) / 86400000

}

let days = today();
let playing = true;
let compress = true
let follow = false
let selected = null
let hovered = null
let zoom = 1, yaw = 0.6, pitch = 1.0;
let offset = [0,0,0];
let screenSpots = [];


// 3d
function squash(p) {
    if(!compress) return p;

    const r = Math.hypot(p[0], p[1], p[2]) || 1;
    const k = Math.sqrt(r) / r;
    
    return [p[0] * k, p[1] * k, p[2] * k];


}

function project(point) {
    const p = squash(point);
    const x = p[0] - offset[0];
    const y = p[1] - offset[1];
    const z = p[2] - offset[2];

    const scale = (Math.min(canvas.width, canvas.height) / 12.4 ) * zoom;
    const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
    const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);

    return[
        canvas.width / 2 + x1* scale,
        canvas.height / 2 - (y1 * Math.sin(pitch) + z * Math.cos(pitch)) * scale,

    ];




    
}



// darwing orbit


function drawOrbit(b) {
    ctx.beginPath();


    b.path.forEach((p,k) => {
        const s = project(p);
        if (k === 0) ctx.moveTo(s[0], s[1]);
        else ctx.lineTo(s[0], s[1]);
    } );

    if (b === selected) {

        ctx.strokeStyle = "#4fd1c5";
        ctx.lineWidth = 2;

    } else {
        ctx.strokeStyle = b.type === "Planet"
        ? "rgba(120,150,200,0.3)"
      : "rgba(159,179,209,0.15)";
      ctx.lineWidth = 1;

    }


    ctx.stroke();
}

function drawSun() {
  const s = project ([0,0,0]);

  const glow = ctx.createRadialGradient ( s[0], s[1], 0, s[0], s[1], 30);

  glow.addColorStop(0, "#fff6c0");
  glow.addColorStop(0.3, "rgba(255,190,70,0.6)");
  glow.addColorStop(1, "rgba(255,160,0,0)");

  ctx.fillStyle = glow;
  ctx.fillRect(s[0] - 30, s[1] - 30, 60, 60);

  ctx.fillStyle = "#fff2a8";
  ctx.beginPath();
  ctx.arc(s[0], s[1], 5, 0, Math.PI * 2);
  ctx.fill();
 

}

function drawBody(b) {
    const s = project(b.pos);
    const isPlanet = b.type === "Planet";
    screenSpots.push({ b: b, x: s[0], y: s[1]});

    if (b === selected) {

        ctx.strokeStyle = "#4fd1c5";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s[0], s[1], 11, 0, Math.PI * 2);
        ctx.stroke();
        
    }
  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.arc(s[0], s[1], isPlanet ? 4.5 : 3, 0, Math.PI * 2);
  ctx.fill();

  if (isPlanet || b === selected || b === hovered || zoom > 2.2) {
        ctx.fillStyle = b === selected ? "#4fd1c5" : "rgba(230,234,255,0.85)";
            ctx.fillText(b.name, s[0] + 8, s[1] - 6);
  }
}

// animate
let lastTime = performance.now();

function frame(now) {
      if (playing) {
            days += ((now - lastTime) / 1000) * Number($("spd").value);
      }

        lastTime = now;

          // Clear canvas to reveal CSS space.jpg background
            ctx.clearRect(0, 0, canvas.width, canvas.height);

              all.forEach(b => b.pos = getPosition(b, days));

                offset = follow && selected    ? squash(selected.pos)
                    : [0, 0, 0];

                      all.forEach(drawOrbit);
                        drawSun();

                          screenSpots = [];
                            ctx.font = "11px system-ui";

                              all.forEach(drawBody);

                                $("date").textContent = new Date(
                                        startOfTime + days * 86400000
                                ).toISOString().slice(0, 10);

                                  if  (selected) showInfo();

                                    requestAnimationFrame(frame);
                            }
// INFO PANEL 
function showInfo() {
 const b = selected;

    const sunDist = Math.hypot(b.pos[0], b.pos[1], b.pos[2]);

     const earthDist = Math.hypot(
     b.pos[0] - earth.pos[0],
     b.pos[1] - earth.pos[1],
    b.pos[2] - earth.pos[2] );
    
     const rows = [
    ["Type", b.type],
    ["Distance from Sun", sunDist.toFixed(3) + " AU"],
  ];

  if (b !== earth) {
    rows.push([
      "Distance from Earth",
      earthDist.toFixed(3) + " AU (" +
      Math.round(earthDist * 149.6) + " M km)"
    ]);
  }

  rows.push(["Orbit period", Math.pow(b.a, 1.5).toFixed(2) + " yr"]);
  rows.push(["Closest to Sun", (b.a* (1 - b.e)).toFixed(3) + " AU"]);
  rows.push(["Farthest from Sun", (b.a * (1 + b.e)).toFixed(3) + " AU"]);
  rows.push(["Eccentricity", b.e]);
  rows.push(["Inclination", b.i + "°"]);

  let html = "<h3>" + b.name + "</h3>";

  rows.forEach(r => {
    html += "<div><span>" + r[0] + "</span><b>" + r[1] + "</b></div>";
  });

  html += '<div class="hint" style="border:0">Positions are approximate (educational).</div>';

  $("info").innerHTML = html;
}

// ---------- SEARCH ----------
function select(b) {
  selected = b;

  if (!b) $("info").innerHTML = "";

  showResults();
}

function showResults() {
  const text = $("q").value.trim().toLowerCase();

  const matches = all    
    .filter(b => b.name.toLowerCase().includes(text))
    .slice(0, text ? 10 : 30);

  $("res").innerHTML = "";

  matches.forEach(b => {
    const btn = document.createElement("button");
    btn.textContent = b.name;

    if (b === selected) btn.className = "on";

    btn.onclick = () => {
      select(b);
      if (zoom < 2) zoom = 2;
    };

    $("res").appendChild(btn);
  });

  if (matches.length === 0) {
    $("res").textContent = "No match in this catalog.";
  }
}

$("q").addEventListener("input", showResults);

$("q").addEventListener("keydown", e => {
  if (e.key !== "Enter") return;

  const text = $("q").value.trim().toLowerCase();
  const found = all.find(b => b.name.toLowerCase().includes(text));

  if (found) {
    select(found);
    if (zoom < 2) zoom = 2;
  }
});

// ---------- MOUSE ----------
function bodyAt(x, y, range) {
  let best = null;

  screenSpots.forEach(s => {
    const d = Math.hypot(s.x - x, s.y - y);

    if (d < range) {
      range = d;
      best = s.b;
    }
  });

  return best;
}

let dragging = false;
let moved = false;

canvas.addEventListener("pointerdown", e => {
  dragging = true;
  moved = false;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener("pointermove", e => {
  if (dragging) {
    moved = true;
    yaw += e.movementX * 0.006;

    pitch = Math.max(
      0.05,
      Math.min(Math.PI / 2, pitch + e.movementY * 0.006)
    );
  } else {
    hovered = bodyAt(e.clientX, e.clientY, 14);
  }
});

canvas.addEventListener("pointerup", e => {
  dragging = false;
  if (!moved) select(bodyAt(e.clientX, e.clientY, 16));
});

canvas.addEventListener("wheel", e => {
  e.preventDefault();
  zoom *= e.deltaY < 0 ? 1.12 : 0.89;
  zoom = Math.max(0.3, Math.min(60, zoom));
}, { passive: false });

// ---------- BUTTONS ----------
$("zi").onclick = () => zoom = Math.min(60, zoom * 1.4);
$("zo").onclick = () => zoom = Math.max(0.3, zoom / 1.4);
$("today").onclick = () => days = today();

$("play").onclick = e => {
  playing = !playing;
  e.target.textContent = playing ? "⏸" : "▶";
  e.target.classList.toggle("on", playing);
};

$("comp").onclick = e => {
  compress = !compress;
  e.target.classList.toggle("on", compress);
};

$("follow").onclick = e => {
  follow = !follow;
  e.target.classList.toggle("on", follow);
};

showResults();
requestAnimationFrame(frame); 
 


                                      
                                
      

  




