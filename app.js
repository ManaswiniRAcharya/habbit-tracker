(function () {
  "use strict";

  const STORAGE_KEY = "growthpulse_2027_state_v1";
  const SECTIONS = ["Morning", "Afternoon", "Evening", "Anytime"];
  const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];

  const MOTIVATIONAL_LINES = [
    "Small daily steps beat big weekend bursts.",
    "Consistency turns ordinary days into 2027 breakthroughs.",
    "Finish your core 5 first — everything else is bonus momentum.",
    "Calm focus, steady breath, honest effort.",
    "You do not need perfection today, only forward motion."
  ];

  function createDefaultTasks() {
    const specs = [
      // Core (5)
      ["Solve LeetCode problems", "Anytime", true, false],
      ["Work on the course", "Anytime", true, false],
      ["Practise English speaking", "Anytime", true, false],
      ["Yoga, exercise and walking", "Morning", true, false],
      ["Write diary and 3 gratitudes", "Evening", true, false],
      // Morning
      ["Wake up and set intentions", "Morning", false, false],
      ["Plan the day using my roadmap", "Morning", false, false],
      ["Morning walk", "Morning", false, false],
      ["Drink Brahmi water and fill bottle", "Morning", false, false],
      ["Charge mobile and laptop", "Morning", false, false],
      ["Meditation, chanting, Pranayama, Bhramari", "Morning", false, false],
      ["Eat dry fruits", "Morning", false, false],
      ["Call parents", "Morning", false, false],
      ["Bath and morning prayer", "Morning", false, false],
      ["Read the news", "Morning", false, false],
      // Afternoon
      ["Speed typing", "Afternoon", false, false],
      ["Go to shop", "Afternoon", false, false],
      ["Help Mom with cooking", "Afternoon", false, false],
      // Evening
      ["Evening prayer", "Evening", false, false],
      ["Trataka meditation", "Evening", false, false],
      ["Read Ramam Skandam", "Evening", false, false],
      ["Sleep on time (8 hours)", "Evening", false, false],
      // Anytime
      ["Aadhaar work", "Anytime", false, true],
      ["Passport work", "Anytime", false, true],
      ["Tongue twisters", "Anytime", false, false],
      ["Memory games", "Anytime", false, false],
      ["Learn something new", "Anytime", false, false],
      ["LinkedIn", "Anytime", false, false],
      ["Left-hand practice", "Anytime", false, false],
      ["Face and hair care", "Anytime", false, false],
      ["Clean surroundings", "Anytime", false, false],
      ["Sitting posture", "Anytime", false, false],
      ["Nose breathing while awake", "Anytime", false, false],
      ["Inspirational speech", "Anytime", false, false],
      ["Keyboard shortcut or tech tip", "Anytime", false, false],
      ["Avoid wasting time", "Anytime", false, false],
      ["Control anger", "Anytime", false, false],
      ["Avoid harsh words", "Anytime", false, false]
    ];
    return specs.map(([title, section, core, oneTime], idx) => ({
      id: "task_" + (idx + 1),
      title,
      section,
      core,
      oneTime,
      completedOnce: false
    }));
  }

  function createDefaultGoals() {
    return [
      { id: "g_1", title: "Consistent LeetCode and DSA practice", period: "weekly", current: 0, target: 20 },
      { id: "g_2", title: "Good web development skills", period: "monthly", current: 0, target: 4 },
      { id: "g_3", title: "Confident English speaking", period: "weekly", current: 0, target: 7 },
      { id: "g_4", title: "Complete my course", period: "monthly", current: 0, target: 10 },
      { id: "g_5", title: "Take enough rest", period: "weekly", current: 0, target: 7 }
    ];
  }

  function createDefaultRewards() {
    return [
      { id: "r_1", title: "Watch 1 favourite episode guilt-free", cost: 120, redeemedCount: 0 },
      { id: "r_2", title: "Special treat / snack", cost: 180, redeemedCount: 0 },
      { id: "r_3", title: "Buy a book or tech accessory", cost: 500, redeemedCount: 0 }
    ];
  }

  function getTrackerDateKey(dateObj) {
    const shifted = new Date(dateObj.getTime() - 3 * 60 * 60 * 1000);
    const y = shifted.getFullYear();
    const m = String(shifted.getMonth() + 1).padStart(2, "0");
    const d = String(shifted.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d, 12, 0, 0);
  }

  function addDaysToKey(key, delta) {
    const dt = parseDateKey(key);
    dt.setDate(dt.getDate() + delta);
    return getTrackerDateKey(new Date(dt.getFullYear(), dt.getMonth(), dt.getDate(), 12, 0, 0));
  }

  function diffDays(prevKey, nextKey) {
    const a = parseDateKey(prevKey);
    const b = parseDateKey(nextKey);
    return Math.round((b - a) / (24 * 60 * 60 * 1000));
  }

  function createDefaultState(todayKey) {
    const startKey = todayKey || "2027-01-01";
    return {
      activePage: "today",
      lastEvaluatedDay: startKey,
      tasks: createDefaultTasks(),
      history: {
        [startKey]: {
          checkedIds: [],
          snapshotTasks: createDefaultTasks().map(t => ({
            id: t.id,
            title: t.title,
            section: t.section,
            core: t.core,
            oneTime: t.oneTime
          })),
          pointsEarned: 0,
          coreCompleted: false
        }
      },
      goals: createDefaultGoals(),
      journals: {},
      points: 0,
      streak: 0,
      bestStreak: 0,
      streakFreezes: 0,
      consecutiveQualifyingDays: 0,
      unlockedMilestones: [],
      pendingCelebration: null,
      missedDayNotice: false,
      dismissedSundayKey: "",
      rewards: createDefaultRewards(),
      newsCache: null,
      journalSearch: "",
      progressSelectedDay: startKey,
      newsFilter: "all"
    };
  }

  function pointsForTask(task) {
    return task.core ? 20 : 10;
  }

  function ensureDayRecord(state, dayKey) {
    if (!state.history[dayKey]) {
      const activeTasks = state.tasks.filter(t => !(t.oneTime && t.completedOnce));
      state.history[dayKey] = {
        checkedIds: [],
        snapshotTasks: activeTasks.map(t => ({
          id: t.id,
          title: t.title,
          section: t.section,
          core: t.core,
          oneTime: t.oneTime
        })),
        pointsEarned: 0,
        coreCompleted: false
      };
    }
    return state.history[dayKey];
  }

  function evaluateDayCompletion(state, dayKey) {
    const rec = state.history[dayKey];
    if (!rec) return false;
    const snap = rec.snapshotTasks || [];
    const coreTasks = snap.filter(t => t.core);
    if (coreTasks.length === 0) return false;
    const checked = new Set(rec.checkedIds || []);
    return coreTasks.every(t => checked.has(t.id));
  }

  function syncTrackerDates(state, nowDate) {
    const todayKey = getTrackerDateKey(nowDate);
    let lastKey = state.lastEvaluatedDay || todayKey;
    if (lastKey > todayKey) {
      state.lastEvaluatedDay = todayKey;
      ensureDayRecord(state, todayKey);
      return state;
    }

    let missedAny = false;
    while (lastKey < todayKey) {
      const completed = evaluateDayCompletion(state, lastKey);
      state.history[lastKey].coreCompleted = completed;

      if (completed) {
        state.streak += 1;
        state.consecutiveQualifyingDays += 1;
        if (state.streak > state.bestStreak) state.bestStreak = state.streak;

        if (state.consecutiveQualifyingDays % 7 === 0 && state.streakFreezes < 2) {
          state.streakFreezes += 1;
        }

        for (const m of MILESTONES) {
          if (state.streak >= m && !state.unlockedMilestones.includes(m)) {
            state.unlockedMilestones.push(m);
            state.pendingCelebration = m;
          }
        }
      } else {
        if (state.streakFreezes > 0 && state.streak > 0) {
          state.streakFreezes -= 1;
          state.history[lastKey].freezeUsed = true;
        } else {
          state.streak = 0;
          state.consecutiveQualifyingDays = 0;
          missedAny = true;
        }
      }

      lastKey = addDaysToKey(lastKey, 1);
      ensureDayRecord(state, lastKey);
    }

    if (missedAny) state.missedDayNotice = true;
    state.lastEvaluatedDay = todayKey;
    ensureDayRecord(state, todayKey);
    return state;
  }

  function isSundayBannerDue(state, nowDate) {
    if (nowDate.getDay() !== 0) return false;
    const todayKey = getTrackerDateKey(nowDate);
    return state.dismissedSundayKey !== todayKey;
  }

  function loadState() {
    const todayKey = getTrackerDateKey(new Date());
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState(todayKey);
      const parsed = JSON.parse(raw);
      const base = createDefaultState(todayKey);
      const merged = Object.assign(base, parsed);
      merged.tasks = Array.isArray(parsed.tasks) ? parsed.tasks : base.tasks;
      merged.history = parsed.history && typeof parsed.history === "object" ? parsed.history : base.history;
      merged.goals = Array.isArray(parsed.goals) ? parsed.goals : base.goals;
      merged.journals = parsed.journals && typeof parsed.journals === "object" ? parsed.journals : {};
      merged.rewards = Array.isArray(parsed.rewards) ? parsed.rewards : base.rewards;
      merged.unlockedMilestones = Array.isArray(parsed.unlockedMilestones) ? parsed.unlockedMilestones : [];
      return syncTrackerDates(merged, new Date());
    } catch (_) {
      return createDefaultState(todayKey);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  let state = loadState();

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toggleTask(taskId) {
    const todayKey = getTrackerDateKey(new Date());
    const rec = ensureDayRecord(state, todayKey);
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;

    const checked = new Set(rec.checkedIds || []);
    const pts = pointsForTask(task);
    const wasChecked = checked.has(taskId);

    if (wasChecked) {
      checked.delete(taskId);
      state.points = Math.max(0, state.points - pts);
      rec.pointsEarned = Math.max(0, (rec.pointsEarned || 0) - pts);
      if (task.oneTime) task.completedOnce = false;
    } else {
      checked.add(taskId);
      state.points += pts;
      rec.pointsEarned = (rec.pointsEarned || 0) + pts;
      if (task.oneTime) task.completedOnce = true;
    }

    rec.checkedIds = Array.from(checked);
    rec.coreCompleted = evaluateDayCompletion(state, todayKey);
    saveState();
    render();
  }

  function addTask(title, section, core, oneTime) {
    const clean = String(title || "").trim();
    if (!clean) return;
    if (core) {
      const coreCount = state.tasks.filter(t => t.core).length;
      if (coreCount >= 5) {
        showToast("Tip: Keep at most 5 core tasks for steady streaks.");
        return;
      }
    }
    const newTask = {
      id: "task_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      title: clean,
      section: SECTIONS.includes(section) ? section : "Anytime",
      core: Boolean(core),
      oneTime: Boolean(oneTime),
      completedOnce: false
    };
    state.tasks.push(newTask);
    const todayKey = getTrackerDateKey(new Date());
    const rec = ensureDayRecord(state, todayKey);
    rec.snapshotTasks.push({
      id: newTask.id,
      title: newTask.title,
      section: newTask.section,
      core: newTask.core,
      oneTime: newTask.oneTime
    });
    saveState();
    render();
    showToast("Task added.");
  }

  function editTask(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    const nextTitle = prompt("Edit task title:", task.title);
    if (nextTitle === null) return;
    const clean = nextTitle.trim();
    if (!clean) return;
    task.title = clean;
    saveState();
    render();
    showToast("Task updated (past history unchanged).");
  }

  function deleteTask(taskId) {
    const idx = state.tasks.findIndex(t => t.id === taskId);
    if (idx === -1) return;
    const todayKey = getTrackerDateKey(new Date());
    const rec = ensureDayRecord(state, todayKey);
    const task = state.tasks[idx];
    if ((rec.checkedIds || []).includes(taskId)) {
      rec.checkedIds = rec.checkedIds.filter(id => id !== taskId);
      const pts = pointsForTask(task);
      state.points = Math.max(0, state.points - pts);
      rec.pointsEarned = Math.max(0, (rec.pointsEarned || 0) - pts);
    }
    state.tasks.splice(idx, 1);
    saveState();
    render();
    showToast("Task deleted (past history unchanged).");
  }

  function toggleCoreTask(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    if (!task.core) {
      const coreCount = state.tasks.filter(t => t.core).length;
      if (coreCount >= 5) {
        showToast("You already have 5 core tasks. Unmark one first.");
        return;
      }
      task.core = true;
    } else {
      task.core = false;
    }
    saveState();
    render();
  }

  function moveTaskSection(taskId, nextSection) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task || !SECTIONS.includes(nextSection)) return;
    task.section = nextSection;
    saveState();
    render();
  }

  function reorderTask(taskId, dir) {
    const task = state.tasks.find(t => t.id === taskId);
    if (!task) return;
    const sameSecIndices = state.tasks
      .map((t, i) => ({ t, i }))
      .filter(x => x.t.section === task.section);
    const pos = sameSecIndices.findIndex(x => x.t.id === taskId);
    const targetPos = pos + dir;
    if (targetPos < 0 || targetPos >= sameSecIndices.length) return;
    const i1 = sameSecIndices[pos].i;
    const i2 = sameSecIndices[targetPos].i;
    const tmp = state.tasks[i1];
    state.tasks[i1] = state.tasks[i2];
    state.tasks[i2] = tmp;
    saveState();
    render();
  }

  function renderToday(container, todayKey, nowDate) {
    const rec = ensureDayRecord(state, todayKey);
    const checked = new Set(rec.checkedIds || []);
    const activeTasks = state.tasks.filter(t => !(t.oneTime && t.completedOnce && !checked.has(t.id)));
    const doneCount = activeTasks.filter(t => checked.has(t.id)).length;
    const pct = activeTasks.length ? Math.round((doneCount / activeTasks.length) * 100) : 0;
    const quote = MOTIVATIONAL_LINES[nowDate.getDate() % MOTIVATIONAL_LINES.length];
    const hour = nowDate.getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    const coreCount = state.tasks.filter(t => t.core).length;
    const coreDone = state.tasks.filter(t => t.core && checked.has(t.id)).length;

    let html = `
      <section class="card">
        <div class="section-header">
          <div>
            <h2 style="margin:0">${greeting}! Tracker Day: ${todayKey}</h2>
            <p class="brand-sub">${escapeHtml(quote)}</p>
          </div>
          <span class="pill pill-core">Core: ${coreDone}/${coreCount} (max 5)</span>
        </div>
        <div class="hero-grid">
          <div class="stat-box"><div class="stat-label">Streak Flame</div><div class="stat-value">${state.streak} days</div></div>
          <div class="stat-box"><div class="stat-label">Streak Freezes</div><div class="stat-value">${state.streakFreezes} / 2</div></div>
          <div class="stat-box"><div class="stat-label">Points</div><div class="stat-value">${state.points} pts</div></div>
          <div class="stat-box"><div class="stat-label">Progress</div><div class="stat-value">${pct}% (${doneCount}/${activeTasks.length})</div></div>
        </div>
        <div class="progress-wrap"><div class="progress-bar" style="width:${pct}%"></div></div>
      </section>

      <section class="card">
        <h3 style="margin:0 0 8px">Add a Task</h3>
        <form id="add-task-form" class="form-grid">
          <input type="text" id="new-task-title" placeholder="Task title..." required />
          <select id="new-task-section">
            ${SECTIONS.map(s => `<option value="${s}">${s}</option>`).join("")}
          </select>
          <label style="display:flex;align-items:center;gap:6px;font-size:0.9rem;">
            <input type="checkbox" id="new-task-core" style="width:auto" /> Core (20 pts)
          </label>
          <label style="display:flex;align-items:center;gap:6px;font-size:0.9rem;">
            <input type="checkbox" id="new-task-once" style="width:auto" /> One-time task
          </label>
          <button type="submit" class="btn btn-primary">Add Task</button>
        </form>
      </section>
    `;

    for (const sec of SECTIONS) {
      const list = activeTasks.filter(t => t.section === sec);
      html += `<section class="card"><div class="section-header"><h3>${sec}</h3><span class="brand-sub">${list.length} tasks</span></div><div class="task-list">`;
      if (!list.length) {
        html += `<p class="brand-sub">No tasks in ${sec}.</p>`;
      }
      for (const task of list) {
        const isDone = checked.has(task.id);
        html += `
          <div class="task-row ${isDone ? "done" : ""} ${task.core ? "core-task" : ""}">
            <div class="task-main">
              <input type="checkbox" class="task-check" data-id="${task.id}" ${isDone ? "checked" : ""} style="width:20px;height:20px;cursor:pointer" />
              <span class="task-title">${escapeHtml(task.title)}</span>
              ${task.core ? `<span class="pill pill-core">CORE</span>` : ""}
              ${task.oneTime ? `<span class="pill pill-once">ONE-TIME</span>` : ""}
              <span class="pill pill-pts">+${pointsForTask(task)}</span>
            </div>
            <div class="task-controls">
              <button type="button" class="btn btn-sm" data-action="up" data-id="${task.id}" title="Move up">↑</button>
              <button type="button" class="btn btn-sm" data-action="down" data-id="${task.id}" title="Move down">↓</button>
              <select class="btn-sm move-section" data-id="${task.id}" aria-label="Move section" style="width:auto">
                ${SECTIONS.map(s => `<option value="${s}" ${s === task.section ? "selected" : ""}>${s}</option>`).join("")}
              </select>
              <button type="button" class="btn btn-sm" data-action="core" data-id="${task.id}">${task.core ? "Un-core" : "Core"}</button>
              <button type="button" class="btn btn-sm" data-action="edit" data-id="${task.id}">Edit</button>
              <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${task.id}">Delete</button>
            </div>
          </div>
        `;
      }
      html += `</div></section>`;
    }

    container.innerHTML = html;

    document.getElementById("add-task-form").addEventListener("submit", e => {
      e.preventDefault();
      addTask(
        document.getElementById("new-task-title").value,
        document.getElementById("new-task-section").value,
        document.getElementById("new-task-core").checked,
        document.getElementById("new-task-once").checked
      );
    });

    container.querySelectorAll(".task-check").forEach(el => {
      el.addEventListener("change", () => toggleTask(el.dataset.id));
    });
    container.querySelectorAll(".move-section").forEach(el => {
      el.addEventListener("change", () => moveTaskSection(el.dataset.id, el.value));
    });
    container.querySelectorAll("[data-action]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.id;
        const act = btn.dataset.action;
        if (act === "up") reorderTask(id, -1);
        if (act === "down") reorderTask(id, 1);
        if (act === "core") toggleCoreTask(id);
        if (act === "edit") editTask(id);
        if (act === "delete") deleteTask(id);
      });
    });
  }

  function renderGoals(container) {
    let html = `
      <section class="card">
        <h2 style="margin:0 0 8px">Weekly & Monthly Goals</h2>
        <form id="add-goal-form" class="form-grid">
          <input type="text" id="goal-title" placeholder="Goal title..." required />
          <select id="goal-period">
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
          <input type="number" id="goal-target" min="1" value="10" required />
          <button type="submit" class="btn btn-primary">Add Goal</button>
        </form>
      </section>
    `;

    for (const g of state.goals) {
      const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
      html += `
        <section class="card">
          <div class="section-header">
            <div>
              <strong>${escapeHtml(g.title)}</strong>
              <span class="pill pill-once" style="margin-left:8px">${g.period.toUpperCase()}</span>
            </div>
            <div class="task-controls">
              <button type="button" class="btn btn-sm" data-goal-inc="${g.id}" data-delta="-1">-1</button>
              <button type="button" class="btn btn-sm" data-goal-inc="${g.id}" data-delta="1">+1</button>
              <button type="button" class="btn btn-sm" data-goal-edit="${g.id}">Edit</button>
              <button type="button" class="btn btn-sm btn-danger" data-goal-del="${g.id}">Delete</button>
            </div>
          </div>
          <div class="brand-sub">${g.current} / ${g.target} (${pct}%)</div>
          <div class="progress-wrap"><div class="progress-bar" style="width:${pct}%"></div></div>
        </section>
      `;
    }

    container.innerHTML = html;

    document.getElementById("add-goal-form").addEventListener("submit", e => {
      e.preventDefault();
      const title = document.getElementById("goal-title").value.trim();
      const period = document.getElementById("goal-period").value;
      const target = Math.max(1, Number(document.getElementById("goal-target").value) || 1);
      if (!title) return;
      state.goals.push({ id: "g_" + Date.now(), title, period, current: 0, target });
      saveState();
      render();
    });

    container.querySelectorAll("[data-goal-inc]").forEach(btn => {
      btn.addEventListener("click", () => {
        const g = state.goals.find(x => x.id === btn.dataset.goalInc);
        if (!g) return;
        g.current = Math.max(0, g.current + Number(btn.dataset.delta));
        saveState();
        render();
      });
    });

    container.querySelectorAll("[data-goal-edit]").forEach(btn => {
      btn.addEventListener("click", () => {
        const g = state.goals.find(x => x.id === btn.dataset.goalEdit);
        if (!g) return;
        const title = prompt("Goal title:", g.title);
        if (title === null || !title.trim()) return;
        const target = Number(prompt("Target number:", String(g.target)));
        if (!Number.isFinite(target) || target < 1) return;
        g.title = title.trim();
        g.target = Math.round(target);
        saveState();
        render();
      });
    });

    container.querySelectorAll("[data-goal-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.goals = state.goals.filter(x => x.id !== btn.dataset.goalDel);
        saveState();
        render();
      });
    });
  }

  function renderProgress(container, todayKey) {
    const keys = Object.keys(state.history).sort();
    const last7 = keys.slice(-7);
    const last30 = keys.slice(-30);

    const avgPct = arr => {
      if (!arr.length) return 0;
      const sum = arr.reduce((acc, k) => {
        const r = state.history[k];
        const total = (r.snapshotTasks || []).length || 1;
        return acc + ((r.checkedIds || []).length / total) * 100;
      }, 0);
      return Math.round(sum / arr.length);
    };

    // Per-habit percentage across history
    const habitStats = new Map();
    for (const k of keys) {
      const r = state.history[k];
      const checked = new Set(r.checkedIds || []);
      for (const t of (r.snapshotTasks || [])) {
        const cur = habitStats.get(t.id) || { title: t.title, days: 0, done: 0 };
        cur.days += 1;
        if (checked.has(t.id)) cur.done += 1;
        habitStats.set(t.id, cur);
      }
    }

    const selectedKey = state.progressSelectedDay && state.history[state.progressSelectedDay] ? state.progressSelectedDay : todayKey;
    const selectedRec = state.history[selectedKey] || { snapshotTasks: [], checkedIds: [], pointsEarned: 0 };
    const selectedChecked = new Set(selectedRec.checkedIds || []);

    let html = `
      <section class="card">
        <h2 style="margin:0 0 10px">Progress & Analytics</h2>
        <div class="hero-grid">
          <div class="stat-box"><div class="stat-label">Current Streak</div><div class="stat-value">${state.streak}d</div></div>
          <div class="stat-box"><div class="stat-label">Best Streak</div><div class="stat-value">${state.bestStreak}d</div></div>
          <div class="stat-box"><div class="stat-label">7-Day Average</div><div class="stat-value">${avgPct(last7)}%</div></div>
          <div class="stat-box"><div class="stat-label">30-Day Average</div><div class="stat-value">${avgPct(last30)}%</div></div>
        </div>
      </section>

      <section class="card">
        <h3 style="margin:0 0 8px">Calendar Heatmap</h3>
        <div class="heatmap-grid">
          ${keys.map(k => {
            const r = state.history[k];
            const total = (r.snapshotTasks || []).length || 1;
            const ratio = (r.checkedIds || []).length / total;
            const lvl = ratio === 0 ? "" : ratio < 0.35 ? "lvl-1" : ratio < 0.65 ? "lvl-2" : ratio < 0.95 ? "lvl-3" : "lvl-4";
            return `<button type="button" class="heatmap-cell ${lvl}" title="${k}: ${Math.round(ratio * 100)}%" data-hist-day="${k}"></button>`;
          }).join("")}
        </div>
      </section>

      <section class="card">
        <h3 style="margin:0 0 8px">Past Day History</h3>
        <select id="history-day-select" style="max-width:260px;margin-bottom:10px">
          ${keys.slice().reverse().map(k => `<option value="${k}" ${k === selectedKey ? "selected" : ""}>${k}</option>`).join("")}
        </select>
        <div class="brand-sub">Points earned: ${selectedRec.pointsEarned || 0} | Core completed: ${selectedRec.coreCompleted ? "Yes" : "No"}</div>
        <div class="task-list" style="margin-top:8px">
          ${(selectedRec.snapshotTasks || []).map(t => `
            <div class="task-row ${selectedChecked.has(t.id) ? "done" : ""}">
              <span class="task-title">${escapeHtml(t.title)}</span>
              <span class="pill ${selectedChecked.has(t.id) ? "pill-pts" : "pill-once"}">${selectedChecked.has(t.id) ? "Done" : "Missed"}</span>
            </div>
          `).join("")}
        </div>
      </section>

      <section class="card">
        <h3 style="margin:0 0 8px">Per-Habit Completion %</h3>
        ${Array.from(habitStats.values()).map(h => {
          const pct = h.days ? Math.round((h.done / h.days) * 100) : 0;
          return `<div style="margin-bottom:8px"><div class="section-header"><span>${escapeHtml(h.title)}</span><span>${pct}% (${h.done}/${h.days})</span></div><div class="progress-wrap"><div class="progress-bar" style="width:${pct}%"></div></div></div>`;
        }).join("")}
      </section>
    `;

    container.innerHTML = html;

    const sel = document.getElementById("history-day-select");
    if (sel) {
      sel.addEventListener("change", () => {
        state.progressSelectedDay = sel.value;
        saveState();
        render();
      });
    }
    container.querySelectorAll("[data-hist-day]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.progressSelectedDay = btn.dataset.histDay;
        saveState();
        render();
      });
    });
  }

  function renderJournal(container, todayKey) {
    const entry = state.journals[todayKey] || { g1: "", g2: "", g3: "", diary: "" };
    const search = (state.journalSearch || "").trim().toLowerCase();

    const matches = Object.entries(state.journals)
      .filter(([day, j]) => {
        if (!search) return true;
        const blob = `${day} ${j.g1 || ""} ${j.g2 || ""} ${j.g3 || ""} ${j.diary || ""}`.toLowerCase();
        return blob.includes(search);
      })
      .sort((a, b) => b[0].localeCompare(a[0]));

    container.innerHTML = `
      <section class="card">
        <h2 style="margin:0 0 8px">Journal — ${todayKey}</h2>
        <div class="form-grid">
          <input type="text" id="g1" placeholder="Gratitude 1" value="${escapeHtml(entry.g1 || "")}" />
          <input type="text" id="g2" placeholder="Gratitude 2" value="${escapeHtml(entry.g2 || "")}" />
          <input type="text" id="g3" placeholder="Gratitude 3" value="${escapeHtml(entry.g3 || "")}" />
        </div>
        <div style="margin-top:10px">
          <textarea id="diary" placeholder="Write your diary for today (auto-saved)...">${escapeHtml(entry.diary || "")}</textarea>
        </div>
        <div class="brand-sub" id="journal-status" style="margin-top:6px">Auto-saved</div>
      </section>

      <section class="card">
        <h3 style="margin:0 0 8px">Search Past Entries</h3>
        <input type="text" id="journal-search" placeholder="Search gratitudes or diary..." value="${escapeHtml(state.journalSearch || "")}" />
        <div style="margin-top:12px">
          ${matches.map(([day, j]) => `
            <div class="news-card">
              <strong>${day}</strong>
              <p class="brand-sub">Gratitudes: ${escapeHtml([j.g1, j.g2, j.g3].filter(Boolean).join(" • ") || "None")}</p>
              <p style="margin:0">${escapeHtml(j.diary || "")}</p>
            </div>
          `).join("") || `<p class="brand-sub">No matching entries.</p>`}
        </div>
      </section>
    `;

    const saveJournal = () => {
      state.journals[todayKey] = {
        g1: document.getElementById("g1").value,
        g2: document.getElementById("g2").value,
        g3: document.getElementById("g3").value,
        diary: document.getElementById("diary").value
      };
      saveState();
      const st = document.getElementById("journal-status");
      if (st) st.textContent = "Saved at " + new Date().toLocaleTimeString();
    };

    ["g1", "g2", "g3", "diary"].forEach(id => {
      document.getElementById(id).addEventListener("input", saveJournal);
    });

    document.getElementById("journal-search").addEventListener("input", e => {
      state.journalSearch = e.target.value;
      saveState();
      render();
    });
  }

  async function loadNews(force) {
    const endpoint = force ? "/api/news/refresh" : "/api/news";
    const method = force ? "POST" : "GET";
    try {
      const res = await fetch(endpoint, { method });
      const data = await res.json();
      state.newsCache = data;
      saveState();
    } catch (err) {
      state.newsCache = Object.assign({}, state.newsCache || {}, {
        ok: false,
        error: "Could not reach local server news endpoint: " + err.message
      });
    }
    if (state.activePage === "news") render();
  }

  function renderNews(container, todayKey) {
    const cache = state.newsCache;
    if (!cache || cache.day_key !== todayKey) {
      loadNews(false);
    }

    const filter = state.newsFilter || "all";
    const articles = (cache && Array.isArray(cache.articles) ? cache.articles : [])
      .filter(a => filter === "all" || a.topic === filter);

    let html = `
      <section class="card">
        <div class="section-header">
          <div>
            <h2 style="margin:0">Daily News (Simple English)</h2>
            <p class="brand-sub">Fetched once per day and cached. Grounded strictly in NewsData.io text.</p>
          </div>
          <button type="button" class="btn btn-primary" id="refresh-news-btn">Refresh</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          ${["all", "technology", "india", "world", "science"].map(t =>
            `<button type="button" class="btn btn-sm ${filter === t ? "btn-primary" : ""}" data-news-filter="${t}">${t.toUpperCase()}</button>`
          ).join("")}
        </div>
      </section>
    `;

    if (cache && cache.error) {
      html += `<div class="banner banner-warn"><span>${escapeHtml(cache.error)}</span></div>`;
    }
    if (cache && cache.ai_error) {
      html += `<div class="banner banner-warn"><span>${escapeHtml(cache.ai_error)}</span></div>`;
    }

    if (!articles.length) {
      html += `<section class="card"><p class="brand-sub">No headlines loaded yet. Add your API keys in config.json and click Refresh.</p></section>`;
    }

    for (const a of articles) {
      const exp = a.explanation || {};
      const words = Array.isArray(exp.words) ? exp.words : [];
      html += `
        <article class="news-card">
          <span class="pill pill-once">${escapeHtml((a.topic || "news").toUpperCase())}</span>
          <h3 style="margin:6px 0 0">${escapeHtml(a.title)}</h3>
          <div class="news-meta">
            <span>Source: ${escapeHtml(a.source || "Unknown")}</span>
            <span>Date: ${escapeHtml(a.published_at || "N/A")}</span>
            ${a.url ? `<a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent)">Original link</a>` : ""}
          </div>
          <p><strong>What happened:</strong> ${escapeHtml(exp.what_happened || a.description || "")}</p>
          <p><strong>Why it matters:</strong> ${escapeHtml(exp.why_it_matters || "")}</p>
          <div>
            ${words.map(w => `<span class="word-chip"><strong>${escapeHtml(w.word)}</strong>: ${escapeHtml(w.meaning)}</span>`).join("")}
          </div>
        </article>
      `;
    }

    container.innerHTML = html;

    document.getElementById("refresh-news-btn").addEventListener("click", () => {
      showToast("Refreshing news...");
      loadNews(true);
    });
    container.querySelectorAll("[data-news-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.newsFilter = btn.dataset.newsFilter;
        saveState();
        render();
      });
    });
  }

  function renderRewards(container) {
    let html = `
      <section class="card">
        <h2 style="margin:0 0 8px">Points, Badges & Rewards</h2>
        <div class="hero-grid">
          <div class="stat-box"><div class="stat-label">Available Points</div><div class="stat-value">${state.points} pts</div></div>
          <div class="stat-box"><div class="stat-label">Streak Freezes</div><div class="stat-value">${state.streakFreezes} / 2</div></div>
          <div class="stat-box"><div class="stat-label">Badges Unlocked</div><div class="stat-value">${state.unlockedMilestones.length} / ${MILESTONES.length}</div></div>
        </div>
        <div class="badges-grid">
          ${MILESTONES.map(m => {
            const unlocked = state.unlockedMilestones.includes(m);
            return `<div class="badge-card ${unlocked ? "unlocked" : "locked"}"><strong>${m} Days</strong><div class="brand-sub">${unlocked ? "Unlocked" : "Locked"}</div></div>`;
          }).join("")}
        </div>
      </section>

      <section class="card">
        <h3 style="margin:0 0 8px">My Rewards Shop</h3>
        <form id="add-reward-form" class="form-grid" style="margin-bottom:12px">
          <input type="text" id="reward-title" placeholder="Reward name..." required />
          <input type="number" id="reward-cost" min="10" value="150" required />
          <button type="submit" class="btn btn-primary">Add Reward</button>
        </form>
        <div class="task-list">
          ${state.rewards.map(r => `
            <div class="task-row">
              <div class="task-main">
                <span class="task-title">${escapeHtml(r.title)}</span>
                <span class="pill pill-pts">${r.cost} pts</span>
                <span class="brand-sub">Redeemed: ${r.redeemedCount || 0}</span>
              </div>
              <div class="task-controls">
                <button type="button" class="btn btn-primary btn-sm" data-redeem="${r.id}">Buy</button>
                <button type="button" class="btn btn-sm btn-danger" data-del-reward="${r.id}">Delete</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;

    container.innerHTML = html;

    document.getElementById("add-reward-form").addEventListener("submit", e => {
      e.preventDefault();
      const title = document.getElementById("reward-title").value.trim();
      const cost = Math.max(1, Number(document.getElementById("reward-cost").value) || 100);
      if (!title) return;
      state.rewards.push({ id: "r_" + Date.now(), title, cost, redeemedCount: 0 });
      saveState();
      render();
    });

    container.querySelectorAll("[data-redeem]").forEach(btn => {
      btn.addEventListener("click", () => {
        const r = state.rewards.find(x => x.id === btn.dataset.redeem);
        if (!r) return;
        if (state.points < r.cost) {
          showToast("Not enough points yet.");
          return;
        }
        state.points -= r.cost;
        r.redeemedCount = (r.redeemedCount || 0) + 1;
        saveState();
        render();
        showToast("Reward unlocked: " + r.title);
      });
    });

    container.querySelectorAll("[data-del-reward]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.rewards = state.rewards.filter(x => x.id !== btn.dataset.delReward);
        saveState();
        render();
      });
    });
  }

  function renderCelebrationIfNeeded() {
    const modal = document.getElementById("celebration-modal");
    if (!state.pendingCelebration) {
      modal.classList.add("hidden");
      return;
    }
    const days = state.pendingCelebration;
    document.getElementById("celeb-badge").textContent = days + "D";
    document.getElementById("celeb-title").textContent = `${days}-Day Streak Badge!`;
    document.getElementById("celeb-message").textContent = `Amazing consistency! You unlocked the ${days}-day streak badge.`;
    modal.classList.remove("hidden");
  }

  function render() {
    const now = new Date();
    const todayKey = getTrackerDateKey(now);
    syncTrackerDates(state, now);
    saveState();

    document.getElementById("tracker-day-label").textContent = `Active Day (3:00 AM reset): ${todayKey}`;

    document.getElementById("sunday-reminder").classList.toggle("hidden", !isSundayBannerDue(state, now));
    document.getElementById("missed-day-banner").classList.toggle("hidden", !state.missedDayNotice);

    document.querySelectorAll(".tab").forEach(tab => {
      tab.classList.toggle("active", tab.dataset.page === state.activePage);
    });

    const container = document.getElementById("page-content");
    if (state.activePage === "today") renderToday(container, todayKey, now);
    else if (state.activePage === "goals") renderGoals(container);
    else if (state.activePage === "progress") renderProgress(container, todayKey);
    else if (state.activePage === "journal") renderJournal(container, todayKey);
    else if (state.activePage === "news") renderNews(container, todayKey);
    else if (state.activePage === "rewards") renderRewards(container);

    renderCelebrationIfNeeded();
  }

  // Wire top-level controls
  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
      state.activePage = tab.dataset.page;
      saveState();
      render();
    });
  });

  document.getElementById("dismiss-sunday-btn").addEventListener("click", () => {
    state.dismissedSundayKey = getTrackerDateKey(new Date());
    saveState();
    render();
  });

  document.getElementById("close-celeb-btn").addEventListener("click", () => {
    state.pendingCelebration = null;
    saveState();
    render();
  });

  document.getElementById("export-backup-btn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `growthpulse-backup-${getTrackerDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup exported.");
  });

  document.getElementById("import-backup-btn").addEventListener("click", () => {
    document.getElementById("import-file-input").click();
  });

  document.getElementById("import-file-input").addEventListener("change", e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(String(reader.result || "{}"));
        if (!imported || typeof imported !== "object" || !Array.isArray(imported.tasks)) {
          showToast("Invalid backup file.");
          return;
        }
        state = Object.assign(createDefaultState(getTrackerDateKey(new Date())), imported);
        syncTrackerDates(state, new Date());
        saveState();
        render();
        showToast("Backup restored.");
      } catch (_) {
        showToast("Could not parse backup JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  // Check every 30 seconds for 3:00 AM daily reset while left open
  setInterval(() => {
    const before = state.lastEvaluatedDay;
    syncTrackerDates(state, new Date());
    if (state.lastEvaluatedDay !== before) {
      saveState();
      render();
    }
  }, 30000);

  // Expose minimal helpers for automated verification if needed
  window.GrowthPulse = {
    getState: () => state,
    getTrackerDateKey,
    syncTrackerDates,
    addTask,
    deleteTask,
    toggleTask,
    createDefaultState
  };

  render();
})();
