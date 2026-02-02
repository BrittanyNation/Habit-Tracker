const habitForm = document.getElementById("habitForm");
const habitName = document.getElementById("habitName");
const habitFrequency = document.getElementById("habitFrequency");
const habitList = document.getElementById("habitList");
const emptyState = document.getElementById("emptyState");
const resetAllBtn = document.getElementById("resetAll");
const stats = document.getElementById("stats");

const filterButtons = Array.from(document.querySelectorAll(".chip"));

const STORAGE_KEY = "habits_v1";
let currentFilter = "all";

function uid() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function loadHabits() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHabits(habits) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function formatLastDone(dateStr) {
  if (!dateStr) return "Not completed yet";
  return `Last completed: ${dateStr}`;
}

function getStreak(habit) {
  // Simple daily streak: consecutive days completed
  if (habit.frequency !== "daily") return habit.completedCount || 0;

  if (!habit.completedDates || habit.completedDates.length === 0) return 0;

  const dates = habit.completedDates
    .slice()
    .sort()
    .map((x) => new Date(x + "T00:00:00"));

  let streak = 1;
  for (let i = dates.length - 1; i > 0; i--) {
    const diffDays = (dates[i] - dates[i - 1]) / (1000 * 60 * 60 * 24);
    if (diffDays === 1) streak++;
    else if (diffDays > 1) break;
  }
  return streak;
}

function render() {
  const habits = loadHabits();

  const filtered = habits.filter((h) => {
    if (currentFilter === "all") return true;
    return h.frequency === currentFilter;
  });

  habitList.innerHTML = "";

  if (filtered.length === 0) {
    emptyState.style.display = "block";
  } else {
    emptyState.style.display = "none";
  }

  filtered.forEach((habit) => {
    const li = document.createElement("li");
    li.className = "card";

    const left = document.createElement("div");
    left.className = "left";

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = habit.name;

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = habit.frequency;

    title.appendChild(badge);

    const meta = document.createElement("div");
    meta.className = "meta";

    const streak = getStreak(habit);
    meta.textContent = `${formatLastDone(habit.lastCompleted || "")} • Streak: ${streak}`;

    left.appendChild(title);
    left.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "actions";

    const doneBtn = document.createElement("button");
    doneBtn.className = "small";
    doneBtn.type = "button";
    doneBtn.textContent = "Mark Done";
    doneBtn.addEventListener("click", () => markDone(habit.id));

    const undoBtn = document.createElement("button");
    undoBtn.className = "small";
    undoBtn.type = "button";
    undoBtn.textContent = "Undo";
    undoBtn.addEventListener("click", () => undo(habit.id));

    const delBtn = document.createElement("button");
    delBtn.className = "small danger";
    delBtn.type = "button";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => removeHabit(habit.id));

    actions.appendChild(doneBtn);
    actions.appendChild(undoBtn);
    actions.appendChild(delBtn);

    li.appendChild(left);
    li.appendChild(actions);
    habitList.appendChild(li);
  });

  const total = habits.length;
  const completed = habits.reduce((sum, h) => sum + (h.completedCount || 0), 0);
  stats.textContent = `Habits: ${total} • Total completions: ${completed} • Filter: ${currentFilter}`;
}

function addHabit(name, frequency) {
  const habits = loadHabits();
  habits.unshift({
    id: uid(),
    name,
    frequency,
    createdAt: new Date().toISOString(),
    completedCount: 0,
    completedDates: [],
    lastCompleted: ""
  });
  saveHabits(habits);
  render();
}

function markDone(id) {
  const habits = loadHabits();
  const habit = habits.find((h) => h.id === id);
  if (!habit) return;

  const today = todayISO();
  habit.completedCount = (habit.completedCount || 0) + 1;
  habit.lastCompleted = today;

  habit.completedDates = habit.completedDates || [];
  if (!habit.completedDates.includes(today)) habit.completedDates.push(today);

  saveHabits(habits);
  render();
}

function undo(id) {
  const habits = loadHabits();
  const habit = habits.find((h) => h.id === id);
  if (!habit) return;

  if ((habit.completedCount || 0) > 0) habit.completedCount -= 1;

  // Remove today if present (simple undo behavior)
  const today = todayISO();
  habit.completedDates = (habit.completedDates || []).filter((d) => d !== today);

  habit.lastCompleted = habit.completedDates.length
    ? habit.completedDates.slice().sort().at(-1)
    : "";

  saveHabits(habits);
  render();
}

function removeHabit(id) {
  const habits = loadHabits().filter((h) => h.id !== id);
  saveHabits(habits);
  render();
}

function resetAll() {
  localStorage.removeItem(STORAGE_KEY);
  render();
}

habitForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = habitName.value.trim();
  if (!name) return;
  addHabit(name, habitFrequency.value);
  habitName.value = "";
  habitName.focus();
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    currentFilter = btn.dataset.filter;
    render();
  });
});

resetAllBtn.addEventListener("click", resetAll);

render();
