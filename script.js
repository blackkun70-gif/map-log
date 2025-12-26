/* ================= MAP INITIALIZATION ================= */

const map = L.map('map').setView([30.5, 69], 5);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

// IMPORTANT: Fix Leaflet rendering in flex layout
setTimeout(() => {
  map.invalidateSize();
}, 300);

/* ================= CITY DATA ================= */

const cities = {
  Islamabad: [33.6844, 73.0479],
  Lahore: [31.5204, 74.3587],
  Faisalabad: [31.4504, 73.1350],
  Multan: [30.1575, 71.5249],
  Karachi: [24.8607, 67.0011],
  Peshawar: [34.0151, 71.5249],
  Quetta: [30.1798, 66.9750]
};

/* ================= BIDIRECTIONAL GRAPH ================= */

// Create bidirectional connections for flexibility
const graph = {
  Islamabad: [{ n: "Lahore", c: 4 }, { n: "Peshawar", c: 3 }],
  Lahore: [{ n: "Islamabad", c: 4 }, { n: "Faisalabad", c: 2 }],
  Faisalabad: [{ n: "Lahore", c: 2 }, { n: "Multan", c: 3 }],
  Multan: [{ n: "Faisalabad", c: 3 }, { n: "Karachi", c: 6 }],
  Karachi: [{ n: "Multan", c: 6 }, { n: "Quetta", c: 7 }],
  Peshawar: [{ n: "Islamabad", c: 3 }, { n: "Quetta", c: 8 }],
  Quetta: [{ n: "Karachi", c: 7 }, { n: "Peshawar", c: 8 }]
};

/* ================= STATE ================= */

let startCity = null;
let endCity = null;
let drawnLines = [];

/* ================= MARKERS ================= */

for (let city in cities) {
  L.marker(cities[city])
    .addTo(map)
    .bindPopup(city)
    .on("click", () => selectCity(city));
}

function selectCity(city) {
  if (!startCity) {
    startCity = city;
    document.getElementById("output").innerText = "Start City: " + city;
  } else if (!endCity && city !== startCity) {
    endCity = city;
    document.getElementById("output").innerText =
      "Start City: " + startCity + "\nGoal City: " + city;
  }
}

/* ================= SEARCH ALGORITHMS ================= */

function bfs(start, goal) {
  let queue = [[start]];
  let visited = new Set();
  let steps = [];

  while (queue.length) {
    let path = queue.shift();
    let node = path[path.length - 1];

    if (node === goal) return { path, steps };

    if (!visited.has(node)) {
      visited.add(node);
      for (let edge of graph[node]) {
        steps.push([node, edge.n]);
        queue.push([...path, edge.n]);
      }
    }
  }
  return { path: [], steps };
}

function dfs(start, goal) {
  let visited = new Set();
  let steps = [];

  function recurse(node, path = []) {
    path.push(node);
    visited.add(node);

    if (node === goal) return { path, steps };

    for (let edge of graph[node]) {
      if (!visited.has(edge.n)) {
        steps.push([node, edge.n]);
        let result = recurse(edge.n, [...path]);
        if (result.path.length) return result;
      }
    }

    return { path: [], steps };
  }

  return recurse(start);
}

function ucs(start, goal) {
  let pq = [{ node: start, path: [start], cost: 0 }];
  let visited = new Set();
  let steps = [];

  while (pq.length) {
    pq.sort((a, b) => a.cost - b.cost);
    let current = pq.shift();

    if (current.node === goal)
      return { path: current.path, cost: current.cost, steps };

    if (!visited.has(current.node)) {
      visited.add(current.node);
      for (let edge of graph[current.node]) {
        steps.push([current.node, edge.n]);
        pq.push({
          node: edge.n,
          path: [...current.path, edge.n],
          cost: current.cost + edge.c
        });
      }
    }
  }

  return { path: [], steps };
}

/* ================= VISUALIZATION ================= */

function startSearch() {
  if (!startCity || !endCity) {
    alert("Please select start and goal cities.");
    return;
  }

  clearLines();

  const algo = document.getElementById("algo").value;
  let result;

  if (algo === "bfs") result = bfs(startCity, endCity);
  if (algo === "dfs") result = dfs(startCity, endCity);
  if (algo === "ucs") result = ucs(startCity, endCity);

  if (!result || !result.steps) {
    alert("No path found!");
    return;
  }

  animate(result, algo);
}

function animate(result, algo) {
  let i = 0;

  let timer = setInterval(() => {
    if (i >= result.steps.length) {
      clearInterval(timer);
      drawFinalPath(result.path);
      document.getElementById("output").innerText =
        "Algorithm: " + algo.toUpperCase() +
        "\nPath: " + (result.path.length ? result.path.join(" → ") : "No path found") +
        "\nCost: " + (result.cost ?? "N/A") +
        "\nSteps Expanded: " + result.steps.length;
      return;
    }

    drawLine(result.steps[i][0], result.steps[i][1], "#f59e0b");
    i++;
  }, 500);
}

function drawLine(a, b, color) {
  let line = L.polyline([cities[a], cities[b]], {
    color: color,
    weight: 6,
    opacity: 0.9
  }).addTo(map);

  drawnLines.push(line);
}

function drawFinalPath(path) {
  for (let i = 0; i < path.length - 1; i++) {
    drawLine(path[i], path[i + 1], "#16a34a");
  }
}

function clearLines() {
  drawnLines.forEach(line => map.removeLayer(line));
  drawnLines = [];
}

function resetAll() {
  startCity = null;
  endCity = null;
  clearLines();
  document.getElementById("output").innerText =
    "Click two cities on the map";
}
