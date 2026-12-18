/**
 * Application entry point: coordinates state, timers, events, and rendering.
 */

import { DEFAULT_TEMPLATES, findExerciseMeta, getExerciseDefaults } from "./data/exercises.js";
import { STORAGE_KEYS, getInitialTheme, loadJSON, saveJSON, saveTheme } from "./services/storage.js";
import { computeWorkoutMetrics, escapeHtml, formatMMSS } from "./utils/format.js";
import {
  populateExercisePickers,
  renderExercisesList,
  renderHistoryDetail,
  renderHistoryList,
  renderTemplateEditor,
  renderTemplatesGrid,
} from "./ui/render.js";

const state = {
  currentFilter: "all",
  customTemplates: loadJSON(STORAGE_KEYS.customTemplates, []),
  templateSettings: loadJSON(STORAGE_KEYS.templateSettings, {}),
  workoutHistory: loadJSON(STORAGE_KEYS.history, []),
  activeWorkout: null,
  elapsedSeconds: 0,
  elapsedInterval: null,
  restRemaining: 90,
  restRunning: false,
  restInterval: null,
};

const dom = {
  root: document.documentElement,
  themeToggleBtn: document.getElementById("theme-toggle"),
  themeLabel: document.getElementById("theme-label"),
  navTabs: document.querySelectorAll(".nav-tab"),
  views: document.querySelectorAll(".view"),
  activeBadge: document.getElementById("active-badge"),

  filterChips: document.querySelectorAll(".chip"),
  templatesGrid: document.getElementById("templates-grid"),

  workoutEmpty: document.getElementById("workout-empty"),
  workoutActive: document.getElementById("workout-active"),
  workoutHeading: document.getElementById("workout-heading"),
  activeTemplateCategory: document.getElementById("active-template-category"),
  workoutTimer: document.getElementById("workout-timer"),
  workoutSetsDone: document.getElementById("workout-sets-done"),
  workoutSetsTotal: document.getElementById("workout-sets-total"),
  workoutVolume: document.getElementById("workout-volume"),
  exercisesList: document.getElementById("exercises-list"),
  quickExerciseSelect: document.getElementById("quick-exercise-select"),
  quickAddExerciseBtn: document.getElementById("quick-add-exercise-btn"),

  restDisplay: document.getElementById("rest-display"),
  restToggleBtn: document.getElementById("rest-toggle-btn"),
  restResetBtn: document.getElementById("rest-reset-btn"),

  historyList: document.getElementById("history-list"),
  statWorkouts: document.getElementById("stat-workouts"),
  statSets: document.getElementById("stat-sets"),
  statVolume: document.getElementById("stat-volume"),

  customModal: document.getElementById("custom-modal"),
  customTemplateForm: document.getElementById("custom-template-form"),
  templateEditModal: document.getElementById("template-edit-modal"),
  templateEditForm: document.getElementById("template-edit-form"),
  templateEditExercises: document.getElementById("template-edit-exercises"),
  historyDetailModal: document.getElementById("history-detail-modal"),
  historyDetailCategory: document.getElementById("history-detail-category"),
  historyDetailTitle: document.getElementById("history-detail-title"),
  historyDetailBody: document.getElementById("history-detail-body"),
  historyDetailDeleteBtn: document.getElementById("history-detail-delete-btn"),
  modalChecklist: document.getElementById("modal-exercise-checklist"),
  customExerciseInput: document.getElementById("custom-exercise-input"),
  toast: document.getElementById("toast"),
};

let toastTimer = null;

function showToast(message) {
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    dom.toast.hidden = true;
  }, 2600);
}

// Theme
function applyTheme(theme) {
  dom.root.setAttribute("data-theme", theme);
  dom.themeLabel.textContent = theme === "dark" ? "Light" : "Dark";
  saveTheme(theme);
}

// Navigation
function switchView(viewName) {
  dom.navTabs.forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.view === viewName);
  });
  dom.views.forEach((view) => {
    const isMatch = view.id === `view-${viewName}`;
    view.hidden = !isMatch;
    view.classList.toggle("is-active", isMatch);
  });
}

// Templates
function getAllTemplates() {
  return [...DEFAULT_TEMPLATES, ...state.customTemplates];
}

function refreshTemplates() {
  renderTemplatesGrid(dom.templatesGrid, getAllTemplates(), state.currentFilter, state.templateSettings);
}

// Active Workout
function createExerciseEntry(exerciseName, templateId = null) {
  const meta = findExerciseMeta(exerciseName);
  const settings = templateId ? state.templateSettings[templateId]?.[exerciseName] || {} : {};
  const defaults = getExerciseDefaults(exerciseName, settings);
  const sets = Array.from({ length: meta.defaultSets }, () => ({
    weight: defaults.weight,
    reps: defaults.reps,
    done: false,
  }));

  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    name: meta.name,
    muscle: meta.muscle,
    sets,
  };
}

function updateWorkoutSummary() {
  if (!state.activeWorkout) return;
  const { totalSets, completedSets, totalVolume } = computeWorkoutMetrics(state.activeWorkout);
  dom.workoutSetsDone.textContent = completedSets;
  dom.workoutSetsTotal.textContent = totalSets;
  dom.workoutVolume.textContent = totalVolume.toLocaleString();
}

function refreshActiveWorkout() {
  if (!state.activeWorkout) {
    dom.workoutEmpty.hidden = false;
    dom.workoutActive.hidden = true;
    dom.activeBadge.hidden = true;
    return;
  }

  dom.workoutEmpty.hidden = true;
  dom.workoutActive.hidden = false;
  dom.activeBadge.hidden = false;
  dom.activeTemplateCategory.textContent = state.activeWorkout.category;
  dom.workoutHeading.textContent = state.activeWorkout.templateName;

  renderExercisesList(dom.exercisesList, state.activeWorkout.exercises);
  updateWorkoutSummary();
}

function startElapsedTimer() {
  clearInterval(state.elapsedInterval);
  dom.workoutTimer.textContent = formatMMSS(state.elapsedSeconds);
  state.elapsedInterval = setInterval(() => {
    state.elapsedSeconds += 1;
    dom.workoutTimer.textContent = formatMMSS(state.elapsedSeconds);
  }, 1000);
}

function startTemplate(templateId) {
  const template = getAllTemplates().find((tpl) => tpl.id === templateId);
  if (!template) return;

  state.activeWorkout = {
    templateName: template.name,
    category: template.isCustom ? "Custom" : template.category,
    startedAt: Date.now(),
    exercises: template.exercises.map((exerciseName) => createExerciseEntry(exerciseName, template.id)),
  };

  state.elapsedSeconds = 0;
  startElapsedTimer();
  refreshActiveWorkout();
  switchView("workout");
  showToast(`Started ${template.name}`);
}

function endActiveWorkout() {
  state.activeWorkout = null;
  clearInterval(state.elapsedInterval);
  clearInterval(state.restInterval);
  state.restRunning = false;
  state.restRemaining = 90;
  renderRestTimer();
  refreshActiveWorkout();
}

// Rest Timer
function renderRestTimer() {
  dom.restDisplay.textContent = formatMMSS(state.restRemaining);
  dom.restToggleBtn.textContent = state.restRunning ? "Pause" : "Start";
}

function tickRest() {
  if (state.restRemaining > 0) {
    state.restRemaining -= 1;
    renderRestTimer();
    return;
  }
  clearInterval(state.restInterval);
  state.restRunning = false;
  renderRestTimer();
  showToast("Rest complete — next set!");
}

// History
function refreshHistory() {
  const totalWorkouts = state.workoutHistory.length;
  const totalSets = state.workoutHistory.reduce((acc, item) => acc + (item.completedSets || 0), 0);
  const totalVol = state.workoutHistory.reduce((acc, item) => acc + (item.totalVolume || 0), 0);

  dom.statWorkouts.textContent = totalWorkouts;
  dom.statSets.textContent = totalSets;
  dom.statVolume.textContent = totalVol.toLocaleString();

  renderHistoryList(dom.historyList, state.workoutHistory);
}

// Modal
function openModal() {
  dom.customModal.hidden = false;
  document.getElementById("template-name-input").focus();
}

function closeModal() {
  dom.customModal.hidden = true;
  dom.customTemplateForm.reset();
}

function openTemplateEditor(templateId) {
  const template = getAllTemplates().find((item) => item.id === templateId);
  if (!template) return;
  document.getElementById("template-edit-title").textContent = `Edit ${template.name} Defaults`;
  dom.templateEditForm.dataset.templateId = template.id;
  renderTemplateEditor(dom.templateEditExercises, template, state.templateSettings[template.id]);
  dom.templateEditModal.hidden = false;
  dom.templateEditExercises.querySelector("input[name='weight']").focus();
}

function closeTemplateEditor() {
  dom.templateEditModal.hidden = true;
  dom.templateEditForm.reset();
  delete dom.templateEditForm.dataset.templateId;
}

function openHistoryDetail(historyId) {
  const item = state.workoutHistory.find((entry) => entry.id === historyId);
  if (!item) return;
  dom.historyDetailCategory.textContent = item.category || "Workout";
  dom.historyDetailTitle.textContent = item.templateName;
  dom.historyDetailDeleteBtn.dataset.historyId = String(item.id);
  renderHistoryDetail(dom.historyDetailBody, item);
  dom.historyDetailModal.hidden = false;
  document.getElementById("close-history-detail-btn").focus();
}

function closeHistoryDetail() {
  dom.historyDetailModal.hidden = true;
  delete dom.historyDetailDeleteBtn.dataset.historyId;
}

function deleteHistoryEntry(id) {
  state.workoutHistory = state.workoutHistory.filter((item) => item.id !== id);
  saveJSON(STORAGE_KEYS.history, state.workoutHistory);
  refreshHistory();
  showToast("Workout log deleted");
}

// Event Listeners
function bindEvents() {
  dom.themeToggleBtn.addEventListener("click", () => {
    const next = dom.root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
  });

  dom.navTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchView(tab.dataset.view));
  });

  document.getElementById("go-to-templates-btn").addEventListener("click", () => {
    switchView("templates");
  });

  dom.filterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      state.currentFilter = chip.dataset.filter;
      dom.filterChips.forEach((c) => c.classList.toggle("is-active", c === chip));
      refreshTemplates();
    });
  });

  dom.templatesGrid.addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit-template]");
    if (editBtn) {
      openTemplateEditor(editBtn.dataset.editTemplate);
      return;
    }

    const startBtn = e.target.closest("[data-start-template]");
    if (startBtn) {
      startTemplate(startBtn.dataset.startTemplate);
      return;
    }

    const delBtn = e.target.closest("[data-delete-template]");
    if (delBtn) {
      state.customTemplates = state.customTemplates.filter((tpl) => tpl.id !== delBtn.dataset.deleteTemplate);
      saveJSON(STORAGE_KEYS.customTemplates, state.customTemplates);
      refreshTemplates();
      showToast("Custom template deleted");
    }
  });

  dom.exercisesList.addEventListener("input", (e) => {
    const input = e.target.closest(".set-input");
    if (!input || !state.activeWorkout) return;
    const exIdx = Number(input.dataset.ex);
    const setIdx = Number(input.dataset.set);
    const field = input.dataset.field;
    state.activeWorkout.exercises[exIdx].sets[setIdx][field] = Number(input.value) || 0;
    updateWorkoutSummary();
  });

  dom.exercisesList.addEventListener("click", (e) => {
    if (!state.activeWorkout) return;

    const toggleBtn = e.target.closest("[data-toggle-set]");
    if (toggleBtn) {
      const [exIdx, setIdx] = toggleBtn.dataset.toggleSet.split(":").map(Number);
      const setObj = state.activeWorkout.exercises[exIdx].sets[setIdx];
      setObj.done = !setObj.done;
      refreshActiveWorkout();
      return;
    }

    const addSetBtn = e.target.closest("[data-add-set]");
    if (addSetBtn) {
      const exIdx = Number(addSetBtn.dataset.addSet);
      const sets = state.activeWorkout.exercises[exIdx].sets;
      const last = sets[sets.length - 1] || { weight: 20, reps: 10 };
      sets.push({ weight: last.weight, reps: last.reps, done: false });
      refreshActiveWorkout();
      return;
    }

    const removeSetBtn = e.target.closest("[data-remove-set]");
    if (removeSetBtn) {
      const [exIdx, setIdx] = removeSetBtn.dataset.removeSet.split(":").map(Number);
      state.activeWorkout.exercises[exIdx].sets.splice(setIdx, 1);
      refreshActiveWorkout();
      return;
    }

    const removeExBtn = e.target.closest("[data-remove-ex]");
    if (removeExBtn) {
      const exIdx = Number(removeExBtn.dataset.removeEx);
      state.activeWorkout.exercises.splice(exIdx, 1);
      refreshActiveWorkout();
    }
  });

  dom.quickAddExerciseBtn.addEventListener("click", () => {
    if (!state.activeWorkout) return;
    const name = dom.quickExerciseSelect.value;
    if (!name) return;
    state.activeWorkout.exercises.push(createExerciseEntry(name));
    dom.quickExerciseSelect.value = "";
    refreshActiveWorkout();
    showToast(`Added ${name}`);
  });

  document.querySelectorAll("[data-rest]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.restRemaining = Number(btn.dataset.rest);
      state.restRunning = true;
      clearInterval(state.restInterval);
      state.restInterval = setInterval(tickRest, 1000);
      renderRestTimer();
    });
  });

  dom.restToggleBtn.addEventListener("click", () => {
    if (state.restRunning) {
      clearInterval(state.restInterval);
      state.restRunning = false;
    } else {
      if (state.restRemaining <= 0) state.restRemaining = 90;
      state.restRunning = true;
      clearInterval(state.restInterval);
      state.restInterval = setInterval(tickRest, 1000);
    }
    renderRestTimer();
  });

  dom.restResetBtn.addEventListener("click", () => {
    clearInterval(state.restInterval);
    state.restRunning = false;
    state.restRemaining = 90;
    renderRestTimer();
  });

  document.getElementById("discard-workout-btn").addEventListener("click", () => {
    if (!state.activeWorkout) return;
    endActiveWorkout();
    switchView("templates");
    showToast("Workout discarded");
  });

  document.getElementById("finish-workout-btn").addEventListener("click", () => {
    if (!state.activeWorkout) return;
    const { completedSets, totalVolume } = computeWorkoutMetrics(state.activeWorkout);

    state.workoutHistory.unshift({
      id: Date.now(),
      templateName: state.activeWorkout.templateName,
      category: state.activeWorkout.category,
      date: new Date().toISOString(),
      durationSeconds: state.elapsedSeconds,
      completedSets,
      totalVolume,
      exerciseCount: state.activeWorkout.exercises.length,
      exercises: state.activeWorkout.exercises.map((ex) => ({
        name: ex.name,
        muscle: ex.muscle,
        sets: ex.sets.map((s) => ({
          weight: Number(s.weight) || 0,
          reps: Number(s.reps) || 0,
          done: Boolean(s.done),
        })),
      })),
    });

    saveJSON(STORAGE_KEYS.history, state.workoutHistory);
    endActiveWorkout();
    refreshHistory();
    switchView("history");
    showToast("Workout saved to history!");
  });

  dom.historyList.addEventListener("click", (e) => {
    const delBtn = e.target.closest("[data-delete-history]");
    if (delBtn) {
      deleteHistoryEntry(Number(delBtn.dataset.deleteHistory));
      return;
    }

    const card = e.target.closest("[data-view-history]");
    if (card) {
      openHistoryDetail(Number(card.dataset.viewHistory));
    }
  });

  dom.historyList.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.closest("button")) return;
    const card = e.target.closest("[data-view-history]");
    if (!card) return;
    e.preventDefault();
    openHistoryDetail(Number(card.dataset.viewHistory));
  });

  document.getElementById("close-history-detail-btn").addEventListener("click", closeHistoryDetail);
  document.getElementById("history-detail-close-btn").addEventListener("click", closeHistoryDetail);
  dom.historyDetailModal.addEventListener("click", (e) => {
    if (e.target === dom.historyDetailModal) closeHistoryDetail();
  });
  dom.historyDetailDeleteBtn.addEventListener("click", () => {
    const id = Number(dom.historyDetailDeleteBtn.dataset.historyId);
    if (!id) return;
    closeHistoryDetail();
    deleteHistoryEntry(id);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!dom.historyDetailModal.hidden) closeHistoryDetail();
    else if (!dom.templateEditModal.hidden) closeTemplateEditor();
    else if (!dom.customModal.hidden) closeModal();
  });

  document.getElementById("clear-history-btn").addEventListener("click", () => {
    state.workoutHistory = [];
    saveJSON(STORAGE_KEYS.history, state.workoutHistory);
    refreshHistory();
    showToast("History cleared");
  });

  document.getElementById("open-custom-modal-btn").addEventListener("click", openModal);
  document.getElementById("close-modal-btn").addEventListener("click", closeModal);
  document.getElementById("cancel-modal-btn").addEventListener("click", closeModal);
  dom.customModal.addEventListener("click", (e) => {
    if (e.target === dom.customModal) closeModal();
  });

  document.getElementById("close-template-edit-btn").addEventListener("click", closeTemplateEditor);
  document.getElementById("cancel-template-edit-btn").addEventListener("click", closeTemplateEditor);
  dom.templateEditModal.addEventListener("click", (e) => {
    if (e.target === dom.templateEditModal) closeTemplateEditor();
  });
  dom.templateEditForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const templateId = dom.templateEditForm.dataset.templateId;
    if (!templateId) return;

    const settings = {};
    dom.templateEditExercises.querySelectorAll(".template-setting-row").forEach((row) => {
      const exerciseName = row.querySelector('input[name="exercise"]').value;
      settings[exerciseName] = {
        weight: Number(row.querySelector('input[name="weight"]').value),
        reps: Number(row.querySelector('input[name="reps"]').value),
      };
    });

    state.templateSettings[templateId] = settings;
    saveJSON(STORAGE_KEYS.templateSettings, state.templateSettings);
    closeTemplateEditor();
    refreshTemplates();
    showToast("Template defaults saved");
  });

  document.getElementById("add-custom-exercise-btn").addEventListener("click", () => {
    const value = dom.customExerciseInput.value.trim();
    if (!value) return;
    const item = document.createElement("label");
    item.className = "checklist-item";
    item.innerHTML = `
      <input type="checkbox" name="modal-exercises" value="${escapeHtml(value)}" checked />
      <span>${escapeHtml(value)}</span>
    `;
    dom.modalChecklist.prepend(item);
    dom.customExerciseInput.value = "";
  });

  dom.customTemplateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("template-name-input").value.trim();
    const category = document.getElementById("template-category-input").value;
    const duration = Number(document.getElementById("template-duration-input").value) || 45;
    const selected = Array.from(
      dom.modalChecklist.querySelectorAll('input[name="modal-exercises"]:checked')
    ).map((cb) => cb.value);

    if (!name || selected.length === 0) {
      showToast("Enter a name and select at least one exercise");
      return;
    }

    state.customTemplates.push({
      id: `custom-${Date.now()}`,
      name,
      category,
      duration,
      isCustom: true,
      description: `Custom ${category.toLowerCase()} template with ${selected.length} exercises.`,
      exercises: selected,
    });

    saveJSON(STORAGE_KEYS.customTemplates, state.customTemplates);
    closeModal();
    refreshTemplates();
    showToast(`Template "${name}" created`);
  });
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Service worker registration is optional in local/unsupported contexts
      });
    });
  }
}

function init() {
  applyTheme(getInitialTheme());
  populateExercisePickers(dom.quickExerciseSelect, dom.modalChecklist);
  refreshTemplates();
  refreshActiveWorkout();
  renderRestTimer();
  refreshHistory();
  bindEvents();
  registerServiceWorker();
}

init();
