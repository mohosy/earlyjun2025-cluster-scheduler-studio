const DEFAULT_JOBS = [
  { id: "J1", arrival: 0, duration: 5, priority: 2 },
  { id: "J2", arrival: 1, duration: 3, priority: 5 },
  { id: "J3", arrival: 2, duration: 8, priority: 1 },
  { id: "J4", arrival: 4, duration: 4, priority: 4 },
  { id: "J5", arrival: 6, duration: 2, priority: 3 },
  { id: "J6", arrival: 7, duration: 6, priority: 2 }
];

const ALGORITHMS = ["FCFS", "SJF", "PRIORITY"];

const jobBody = document.getElementById("jobBody");
const randomBtn = document.getElementById("randomBtn");
const simulateBtn = document.getElementById("simulateBtn");
const resetBtn = document.getElementById("resetBtn");
const metricsList = document.getElementById("metricsList");

const canvas = document.getElementById("timelineCanvas");
const ctx = canvas.getContext("2d");

function cloneJobs(jobs) {
  return jobs.map((job) => ({ ...job }));
}

function renderTable(jobs) {
  jobBody.innerHTML = "";

  jobs.forEach((job, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input data-field="id" data-idx="${i}" value="${job.id}"></td>
      <td><input data-field="arrival" data-idx="${i}" type="number" min="0" step="1" value="${job.arrival}"></td>
      <td><input data-field="duration" data-idx="${i}" type="number" min="1" step="1" value="${job.duration}"></td>
      <td><input data-field="priority" data-idx="${i}" type="number" min="1" max="9" step="1" value="${job.priority}"></td>
    `;
    jobBody.appendChild(tr);
  });
}

function getJobsFromTable() {
  const rows = [...jobBody.querySelectorAll("tr")];
  return rows.map((_, idx) => {
    const id = jobBody.querySelector(`input[data-field='id'][data-idx='${idx}']`).value.trim() || `J${idx + 1}`;
    const arrival = Math.max(0, Number(jobBody.querySelector(`input[data-field='arrival'][data-idx='${idx}']`).value) || 0);
    const duration = Math.max(1, Number(jobBody.querySelector(`input[data-field='duration'][data-idx='${idx}']`).value) || 1);
    const priority = Math.max(1, Math.min(9, Number(jobBody.querySelector(`input[data-field='priority'][data-idx='${idx}']`).value) || 1));

    return { id, arrival, duration, priority };
  });
}

function pickJob(ready, algorithm) {
  if (algorithm === "FCFS") {
    ready.sort((a, b) => a.arrival - b.arrival || a.order - b.order);
  } else if (algorithm === "SJF") {
    ready.sort((a, b) => a.duration - b.duration || a.arrival - b.arrival || a.order - b.order);
  } else if (algorithm === "PRIORITY") {
    ready.sort((a, b) => b.priority - a.priority || a.arrival - b.arrival || a.order - b.order);
  }
  return ready.shift();
}

function simulate(jobs, algorithm) {
  const pending = jobs
    .map((job, order) => ({ ...job, order }))
    .sort((a, b) => a.arrival - b.arrival || a.order - b.order);

  const ready = [];
  const timeline = [];

  let time = 0;
  let next = 0;

  while (timeline.length < jobs.length) {
    while (next < pending.length && pending[next].arrival <= time) {
      ready.push(pending[next]);
      next += 1;
    }

    if (!ready.length) {
      time = pending[next].arrival;
      continue;
    }

    const job = pickJob(ready, algorithm);
    const start = time;
    const end = start + job.duration;

    timeline.push({
      id: job.id,
      start,
      end,
      arrival: job.arrival,
      duration: job.duration,
      priority: job.priority,
      wait: start - job.arrival,
      turnaround: end - job.arrival
    });

    time = end;
  }

  const avgWait = timeline.reduce((sum, j) => sum + j.wait, 0) / timeline.length;
  const avgTurnaround = timeline.reduce((sum, j) => sum + j.turnaround, 0) / timeline.length;
  const makespan = Math.max(...timeline.map((j) => j.end));

  return {
    algorithm,
    timeline,
    avgWait,
    avgTurnaround,
    makespan
  };
}

function renderMetrics(results) {
  metricsList.innerHTML = "";

  results.forEach((res) => {
    const card = document.createElement("article");
    card.className = "metric-card";

    card.innerHTML = `
      <strong>${res.algorithm}</strong>
      <div class="metric-row"><span>avg wait</span><span>${res.avgWait.toFixed(2)}</span></div>
      <div class="metric-row"><span>avg turnaround</span><span>${res.avgTurnaround.toFixed(2)}</span></div>
      <div class="metric-row"><span>makespan</span><span>${res.makespan.toFixed(2)}</span></div>
    `;

    metricsList.appendChild(card);
  });
}

function hashColor(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return `hsl(${hue}, 65%, 56%)`;
}

function drawTimeline(results) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#101708";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const margin = { top: 36, left: 88, right: 24, bottom: 34 };
  const innerW = canvas.width - margin.left - margin.right;
  const laneH = 105;

  const globalMax = Math.max(...results.map((r) => r.makespan), 1);
  const timeToX = (t) => margin.left + (t / globalMax) * innerW;

  ctx.font = "12px Consolas, Monaco, monospace";
  ctx.fillStyle = "#cfe0b6";

  for (let i = 0; i <= 8; i += 1) {
    const t = (globalMax / 8) * i;
    const x = timeToX(t);
    ctx.strokeStyle = "rgba(170, 197, 91, 0.18)";
    ctx.beginPath();
    ctx.moveTo(x, margin.top - 8);
    ctx.lineTo(x, canvas.height - margin.bottom);
    ctx.stroke();

    ctx.fillText(t.toFixed(1), x - 10, canvas.height - margin.bottom + 18);
  }

  results.forEach((res, idx) => {
    const y = margin.top + idx * laneH;
    ctx.fillStyle = "#dce9c4";
    ctx.fillText(res.algorithm, 18, y + 34);

    res.timeline.forEach((job) => {
      const x1 = timeToX(job.start);
      const x2 = timeToX(job.end);
      const w = Math.max(6, x2 - x1);

      ctx.fillStyle = hashColor(job.id);
      ctx.fillRect(x1, y + 12, w, 34);

      ctx.strokeStyle = "rgba(6, 8, 2, 0.65)";
      ctx.strokeRect(x1, y + 12, w, 34);

      ctx.fillStyle = "#051006";
      ctx.fillText(job.id, x1 + 4, y + 33);
    });
  });
}

function runSimulation() {
  const jobs = getJobsFromTable();
  const results = ALGORITHMS.map((algo) => simulate(cloneJobs(jobs), algo));
  renderMetrics(results);
  drawTimeline(results);
}

function randomJobs() {
  const jobs = Array.from({ length: 7 }, (_, i) => ({
    id: `J${i + 1}`,
    arrival: Math.floor(Math.random() * 8),
    duration: 1 + Math.floor(Math.random() * 9),
    priority: 1 + Math.floor(Math.random() * 9)
  }));

  renderTable(jobs);
  runSimulation();
}

simulateBtn.addEventListener("click", runSimulation);
randomBtn.addEventListener("click", randomJobs);
resetBtn.addEventListener("click", () => {
  renderTable(DEFAULT_JOBS);
  runSimulation();
});

renderTable(DEFAULT_JOBS);
runSimulation();
