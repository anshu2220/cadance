
const dateEl = document.getElementById("current-date");
const calMonthTitle = document.getElementById("cal-month-title");
const calGrid = document.getElementById("cal-grid");
const selectedDateLabel = document.getElementById("selected-date-label");
const reminderForm = document.getElementById("reminder-form");
const reminderInput = document.getElementById("reminder-input");
const reminderList = document.getElementById("reminder-list");
const allReminderList = document.getElementById("all-reminder-list");
const allRemindersCount = document.getElementById("all-reminders-count");

const today = new Date();
dateEl.textContent = today.toDateString();

const year = today.getFullYear();
const month = today.getMonth();
const todayDate = today.getDate();

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const shortMonths = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

calMonthTitle.textContent = monthNames[month] + " " + year;

const STORAGE_KEY = "cadance_reminders";

let selectedDay = todayDate;
let reminders = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};

function saveReminders() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
}

function getDateKey(day) {
  return year + "-" + (month + 1) + "-" + day;
}

function formatDateKey(key) {
  const parts = key.split("-");
  const y = Number(parts[0]);
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return key;
  return shortMonths[m] + " " + d + ", " + y;
}

function deleteReminder(key, index) {
  if (!reminders[key]) return;
  reminders[key].splice(index, 1);
  if (reminders[key].length === 0) {
    delete reminders[key];
  }
  saveReminders();
  renderCalendar();
  renderReminders();
  renderAllReminders();
}

function renderReminders() {
  const key = getDateKey(selectedDay);
  selectedDateLabel.textContent = monthNames[month] + " " + selectedDay + ", " + year;
  reminderList.innerHTML = "";

  const list = reminders[key] || [];

  if (list.length === 0) {
    reminderList.innerHTML = '<li class="reminder-empty">No reminders for this date yet.</li>';
    return;
  }

  for (let i = 0; i < list.length; i++) {
    const li = document.createElement("li");
    li.className = "reminder-item";
    li.innerHTML = `
      <span>${list[i]}</span>
      <button type="button" class="mini-btn">Delete</button>
    `;

    li.querySelector("button").addEventListener("click", function () {
      deleteReminder(key, i);
    });

    reminderList.appendChild(li);
  }
}

function renderAllReminders() {
  if (!allReminderList) return;
  allReminderList.innerHTML = "";

  const keys = Object.keys(reminders).sort(function (a, b) {
    const pa = a.split("-").map(Number);
    const pb = b.split("-").map(Number);
    return new Date(pa[0], pa[1] - 1, pa[2]) - new Date(pb[0], pb[1] - 1, pb[2]);
  });

  let totalCount = 0;

  keys.forEach(function (key) {
    const list = reminders[key] || [];
    list.forEach(function (text, idx) {
      totalCount++;
      const li = document.createElement("li");
      li.className = "all-reminder-item";
      li.innerHTML = `
        <div class="all-reminder-left">
          <span class="all-reminder-date">${formatDateKey(key)}</span>
          <span>${text}</span>
        </div>
        <button type="button" class="mini-btn">Delete</button>
      `;

      li.querySelector("button").addEventListener("click", function () {
        deleteReminder(key, idx);
      });

      allReminderList.appendChild(li);
    });
  });

  if (allRemindersCount) {
    allRemindersCount.textContent = totalCount + (totalCount === 1 ? " total" : " total");
  }

  if (totalCount === 0) {
    allReminderList.innerHTML = '<li class="reminder-empty">All saved reminders will appear here.</li>';
  }
}

function renderCalendar() {
  calGrid.innerHTML = "";

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDayIndex; i++) {
    calGrid.appendChild(document.createElement("div"));
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day";
    btn.textContent = day;

    const isPast = day < todayDate;
    if (isPast) {
      btn.classList.add("past");
      btn.disabled = true;
    }

    if (day === todayDate) btn.classList.add("today");
    if (day === selectedDay) btn.classList.add("selected");
    if (reminders[getDateKey(day)] && reminders[getDateKey(day)].length > 0) {
      btn.classList.add("has-reminder");
    }

    btn.addEventListener("click", function () {
      if (day < todayDate) return;
      selectedDay = day;
      renderCalendar();
      renderReminders();
    });

    calGrid.appendChild(btn);
  }
}

reminderForm.addEventListener("submit", function (e) {
  e.preventDefault();
  if (selectedDay < todayDate) return;

  const text = reminderInput.value.trim();
  if (!text) return;

  const key = getDateKey(selectedDay);
  if (!reminders[key]) reminders[key] = [];

  reminders[key].push(text);
  saveReminders();
  reminderInput.value = "";
  renderCalendar();
  renderReminders();
  renderAllReminders();
});

renderCalendar();
renderReminders();
renderAllReminders();