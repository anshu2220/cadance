// 1. Date & Greeting

const dateEl = document.getElementById("current-date");
const greetingEl = document.getElementById("greeting");

const today = new Date();
dateEl.textContent = today.toDateString();

const startOfToday = new Date(
  today.getFullYear(),
  today.getMonth(),
  today.getDate()
);

function toTodayISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const todayISO = toTodayISO(startOfToday);

const hour = today.getHours();
if (hour < 12) {
  greetingEl.textContent = "Good morning, Guest";
} else if (hour < 18) {
  greetingEl.textContent = "Good afternoon, Guest";
} else {
  greetingEl.textContent = "Good evening, Guest";
}

// 2. Tasks & Streak (synced with tasks.html via localStorage)
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const prioritySelect = document.getElementById("priority-select");
const taskList = document.getElementById("task-list");

const statTasks = document.getElementById("stat-tasks");
const statCompleted = document.getElementById("stat-completed");
const statRate = document.getElementById("stat-rate");
const statStreak = document.getElementById("stat-streak");
const taskSummary = document.getElementById("task-summary");
const productivityRing = document.getElementById("productivity-ring");
const productivityText = document.getElementById("productivity-text");

const TASKS_KEY = "cadance_tasks";
const FOCUS_KEY = "cadance_focus_mins";

let streak = 0;
let missedDays = 0;
let countedToday = false;

let tasks = JSON.parse(localStorage.getItem(TASKS_KEY));
if (!Array.isArray(tasks)) {
  tasks = [];
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

function saveTasks() {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

function isTodayTask(task) {
  return task.date === todayISO;
}

function updateStreak(completedCount, totalCount) {
  if (missedDays >= 2) {
    streak = 0;
    countedToday = false;
  }

  const allDone = totalCount > 0 && completedCount === totalCount;

  if (allDone && !countedToday) {
    streak++;
    countedToday = true;
    missedDays = 0;
  } else if (!allDone && countedToday) {
    streak = Math.max(0, streak - 1);
    countedToday = false;
  }

  statStreak.textContent = streak + (streak === 1 ? " day" : " days");
}

function updateStats(todayTasksList) {
  let total = todayTasksList.length;
  let completed = 0;

  for (let i = 0; i < todayTasksList.length; i++) {
    if (todayTasksList[i].done) {
      completed++;
    }
  }

  let percent = 0;
  if (total > 0) {
    percent = Math.round((completed / total) * 100);
  }

  statTasks.textContent = total;
  statCompleted.textContent = completed;
  statRate.textContent = percent + "% done";
  taskSummary.textContent = completed + " / " + total + " done";

  productivityRing.style.setProperty("--value", percent + "%");
  productivityText.textContent = percent + "%";

  updateStreak(completed, total);
}

function renderTasks() {
  taskList.innerHTML = "";
  const todayTasksList = [];

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    if (!isTodayTask(task)) continue;

    todayTasksList.push(task);

    const li = document.createElement("li");

    if (task.done) {
      li.className = "task-row done";
    } else {
      li.className = "task-row";
    }

    const badgeClass = (task.priority || "Medium").toLowerCase();

    li.innerHTML = `
      <label class="task-left">
        <input type="checkbox" class="task-check" ${task.done ? "checked" : ""} />
        <span>${task.text}</span>
      </label>
      <div class="task-right">
        <span class="badge ${badgeClass}">${task.priority || "Medium"}</span>
        <button type="button" class="mini-btn edit-btn">Edit</button>
        <button type="button" class="mini-btn delete-btn">Delete</button>
      </div>
    `;

    li.querySelector(".task-check").addEventListener("change", function () {
      tasks[i].done = !tasks[i].done;
      saveTasks();
      renderTasks();
    });

    li.querySelector(".edit-btn").addEventListener("click", function () {
      const newText = prompt("Edit task:", tasks[i].text);
      if (newText && newText.trim() !== "") {
        tasks[i].text = newText.trim();
        saveTasks();
        renderTasks();
      }
    });

    li.querySelector(".delete-btn").addEventListener("click", function () {
      tasks.splice(i, 1);
      saveTasks();
      renderTasks();
    });

    taskList.appendChild(li);
  }

  updateStats(todayTasksList);
}

taskForm.addEventListener("submit", function (e) {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;

  tasks.push({
    text: text,
    category: "General",
    date: todayISO,
    priority: prioritySelect.value,
    done: false
  });

  taskInput.value = "";
  saveTasks();
  renderTasks();
});

renderTasks();

// 3. 25-Minute Pomodoro Timer
const startTime = 25 * 60;
const ringLength = 427.26;

let timeLeft = startTime;
let intervalId = null;
let focusMins = Number(localStorage.getItem(FOCUS_KEY)) || 75;

const timerDisplay = document.getElementById("timer-display");
const timerSub = document.getElementById("timer-sub");
const timerRing = document.getElementById("timer-ring");
const statFocus = document.getElementById("stat-focus");

function showFocusTime() {
  const hrs = Math.floor(focusMins / 60);
  const mins = focusMins % 60;
  if (hrs > 0) {
    statFocus.textContent = hrs + "h " + mins + "m";
  } else {
    statFocus.textContent = mins + "m";
  }
}

function showTimer() {
  let mins = Math.floor(timeLeft / 60);
  let secs = timeLeft % 60;

  if (mins < 10) mins = "0" + mins;
  if (secs < 10) secs = "0" + secs;

  timerDisplay.textContent = mins + ":" + secs;

  const doneRatio = 1 - timeLeft / startTime;
  timerRing.style.strokeDashoffset = ringLength * doneRatio;
}

document.getElementById("start-btn").addEventListener("click", function () {
  if (intervalId) return;
  timerSub.textContent = "Focusing...";

  intervalId = setInterval(function () {
    timeLeft--;
    showTimer();

    if (timeLeft <= 0) {
      clearInterval(intervalId);
      intervalId = null;
      timeLeft = startTime;
      focusMins += 25;
      localStorage.setItem(FOCUS_KEY, String(focusMins));
      timerSub.textContent = "Done";
      showFocusTime();
      showTimer();
    }
  }, 1000);
});

document.getElementById("pause-btn").addEventListener("click", function () {
  clearInterval(intervalId);
  intervalId = null;
  timerSub.textContent = "Paused";
});

document.getElementById("reset-btn").addEventListener("click", function () {
  clearInterval(intervalId);
  intervalId = null;
  timeLeft = startTime;
  timerSub.textContent = "Focus";
  showTimer();
});

showFocusTime();
showTimer();

// 4. Navigate to Calendar & Tasks Pages
const calendarBtn = document.querySelector('[data-nav="calendar"]');
if (calendarBtn) {
  calendarBtn.addEventListener("click", function () {
    window.location.href = "calendar.html";
  });
}

document.querySelectorAll('[data-nav="tasks"]').forEach(function (btn) {
  btn.addEventListener("click", function () {
    window.location.href = "tasks.html";
  });
});

// 5. Nearest 2 Upcoming Reminders in Top Area
function renderUpcomingReminders() {
  const upcomingList = document.getElementById("upcoming-list");
  if (!upcomingList) return;

  const saved = JSON.parse(localStorage.getItem("cadance_reminders")) || {};
  const startOfTodayMs = startOfToday.getTime();
  const shortMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const items = [];

  Object.keys(saved).forEach(function (key) {
    const parts = key.split("-");
    const y = Number(parts[0]);
    const m = Number(parts[1]) - 1;
    const d = Number(parts[2]);
    const dateObj = new Date(y, m, d);

    if (dateObj.getTime() >= startOfTodayMs && Array.isArray(saved[key])) {
      saved[key].forEach(function (workText) {
        items.push({
          timestamp: dateObj.getTime(),
          label: shortMonths[m] + " " + d,
          work: workText
        });
      });
    }
  });

  items.sort(function (a, b) {
    return a.timestamp - b.timestamp;
  });

  const nearestTwo = items.slice(0, 2);
  upcomingList.innerHTML = "";

  if (nearestTwo.length === 0) {
    upcomingList.innerHTML = '<li class="upcoming-empty">No upcoming reminders yet.</li>';
    return;
  }

  nearestTwo.forEach(function (entry) {
    const li = document.createElement("li");
    li.className = "upcoming-item";
    li.innerHTML = `
      <span>${entry.work}</span>
      <span class="upcoming-date">${entry.label}</span>
    `;
    upcomingList.appendChild(li);
  });
}

renderUpcomingReminders();