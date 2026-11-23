
const dateEl = document.getElementById("current-date");
const today = new Date();
if (dateEl) {
  dateEl.textContent = today.toDateString();
}

const currentYear = today.getFullYear();
const currentMonth = today.getMonth(); // 0-indexed
const currentDay = today.getDate();

function toISO(y, mZeroBased, d) {
  const mm = String(mZeroBased + 1).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return `${y}-${mm}-${dd}`;
}

const todayISO = toISO(currentYear, currentMonth, currentDay);

const dateInput = document.getElementById("task-date-input");
if (dateInput) {
  dateInput.value = todayISO;
}

const TASKS_KEY = "cadance_tasks";

// Start empty so you add all tasks yourself
let tasks = JSON.parse(localStorage.getItem(TASKS_KEY));
if (!Array.isArray(tasks)) {
  tasks = [];
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

function saveTasks() {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

function parseDateParts(isoStr) {
  if (!isoStr) return null;
  const parts = isoStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return {
    year: parts[0],
    month: parts[1] - 1,
    day: parts[2],
    time: new Date(parts[0], parts[1] - 1, parts[2]).getTime()
  };
}

// Current month or earlier -> main sorted Tasks list
// Future month (after currentYear / currentMonth) -> separate Monthly list
function isFutureMonthTask(task) {
  const p = parseDateParts(task.date);
  if (!p) return false;
  if (p.year > currentYear) return true;
  if (p.year === currentYear && p.month > currentMonth) return true;
  return false;
}

function isTodayTask(task) {
  return task.date === todayISO;
}

function renderBlocks(elementId, pct) {
  const container = document.getElementById(elementId);
  if (!container) return;

  const totalBlocks = 10;
  const activeBlocks = Math.round((pct / 100) * totalBlocks);
  container.innerHTML = "";

  for (let i = 0; i < totalBlocks; i++) {
    const sq = document.createElement("span");
    sq.className = i < activeBlocks ? "block-sq on" : "block-sq";
    container.appendChild(sq);
  }
}

function updateTracker(prefix, blocksId, list) {
  const total = list.length;
  const doneCount = list.filter((item) => item.done).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  const pctEl = document.getElementById(`${prefix}-pct`);
  const metaEl = document.getElementById(`${prefix}-meta`);

  if (pctEl) pctEl.textContent = `${pct}%`;
  if (metaEl) metaEl.textContent = `${doneCount} / ${total} completed`;

  renderBlocks(blocksId, pct);
}

function renderList(listEl, items, emptyMessage) {
  if (!listEl) return;
  listEl.innerHTML = "";

  if (items.length === 0) {
    listEl.innerHTML = `<li class="empty-note">${emptyMessage}</li>`;
    return;
  }

  items.forEach(({ task, originalIndex }) => {
    const li = document.createElement("li");
    li.className = task.done ? "task-item done" : "task-item";

    const todayTag = isTodayTask(task) ? `<span class="today-badge">Today</span>` : "";

    li.innerHTML = `
      <label class="task-item-left">
        <input type="checkbox" ${task.done ? "checked" : ""} />
        <span class="task-item-title">${task.text}</span>
      </label>
      <div class="task-item-right">
        ${todayTag}
        <span class="pill-tag">${task.category || "General"}</span>
        <span class="date-text">${task.date || todayISO}</span>
        <button type="button" class="mini-btn delete-btn">Delete</button>
      </div>
    `;

    li.querySelector('input[type="checkbox"]').addEventListener("change", function () {
      tasks[originalIndex].done = !tasks[originalIndex].done;
      saveTasks();
      renderPage();
    });

    li.querySelector(".delete-btn").addEventListener("click", function () {
      tasks.splice(originalIndex, 1);
      saveTasks();
      renderPage();
    });

    listEl.appendChild(li);
  });
}

function renderPage() {
  const sortedMain = [];
  const monthlyLater = [];

  tasks.forEach((task, originalIndex) => {
    if (isFutureMonthTask(task)) {
      monthlyLater.push({ task, originalIndex });
    } else {
      sortedMain.push({ task, originalIndex });
    }
  });

  // Sort main tasks by date (earliest first)
  sortedMain.sort((a, b) => {
    const pa = parseDateParts(a.task.date);
    const pb = parseDateParts(b.task.date);
    const ta = pa ? pa.time : 0;
    const tb = pb ? pb.time : 0;
    return ta - tb;
  });

  // Sort monthly tasks by date as well
  monthlyLater.sort((a, b) => {
    const pa = parseDateParts(a.task.date);
    const pb = parseDateParts(b.task.date);
    const ta = pa ? pa.time : 0;
    const tb = pb ? pb.time : 0;
    return ta - tb;
  });

  updateTracker("tasks", "tasks-blocks", sortedMain.map((x) => x.task));
  updateTracker("monthly", "monthly-blocks", monthlyLater.map((x) => x.task));

  const sortedCountEl = document.getElementById("sorted-tasks-count");
  const monthlyCountEl = document.getElementById("monthly-tasks-count");

  if (sortedCountEl) {
    sortedCountEl.textContent = `${sortedMain.length} ${sortedMain.length === 1 ? "task" : "tasks"}`;
  }
  if (monthlyCountEl) {
    monthlyCountEl.textContent = `${monthlyLater.length} ${monthlyLater.length === 1 ? "task" : "tasks"}`;
  }

  renderList(
    document.getElementById("sorted-tasks-list"),
    sortedMain,
    "No tasks added yet. Add one above."
  );
  renderList(
    document.getElementById("monthly-tasks-list"),
    monthlyLater,
    "No tasks scheduled for upcoming months."
  );
}

const form = document.getElementById("add-task-form");
if (form) {
  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const titleInput = document.getElementById("task-title-input");
    const catInput = document.getElementById("task-category-input");
    const dtInput = document.getElementById("task-date-input");

    const text = titleInput.value.trim();
    if (!text) return;

    const chosenDate = dtInput && dtInput.value ? dtInput.value : todayISO;

    tasks.push({
      text,
      category: catInput ? catInput.value : "Study",
      date: chosenDate,
      priority: "Medium",
      done: false
    });

    saveTasks();
    titleInput.value = "";
    if (dtInput) dtInput.value = todayISO;

    renderPage();
  });
}

renderPage();