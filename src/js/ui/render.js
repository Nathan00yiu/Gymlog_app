/**
 * DOM rendering functions for Templates, Active Workout, History, and Exercise Pickers.
 */

import { EXERCISE_LIBRARY, findExerciseMeta, getExerciseDefaults } from "../data/exercises.js";
import { escapeHtml, formatMMSS } from "../utils/format.js";

export function renderTemplatesGrid(container, templates, activeFilter, templateSettings = {}) {
  const filtered =
    activeFilter === "all"
      ? templates
      : activeFilter === "Custom"
        ? templates.filter((tpl) => tpl.isCustom)
        : templates.filter((tpl) => tpl.category === activeFilter);

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h2>No templates in this category</h2>
        <p>Try another filter or create a custom template with your favorite exercises.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((tpl) => {
      const itemsHtml = tpl.exercises
        .map((exName) => {
          const meta = findExerciseMeta(exName);
          const settings = templateSettings[tpl.id]?.[exName] || {};
          const defaults = getExerciseDefaults(exName, settings);
          return `<li><span>${escapeHtml(exName)}</span><span class="ex-target">${meta.defaultSets}&times;${defaults.reps} &bull; ${defaults.weight} kg</span></li>`;
        })
        .join("");

      return `
        <article class="template-card">
          <div>
            <div class="template-top">
              <span class="badge">${escapeHtml(tpl.isCustom ? "Custom" : tpl.category)}</span>
              <span class="template-duration">${tpl.duration} min &bull; ${tpl.exercises.length} exercises</span>
            </div>
            <h2 class="template-title">${escapeHtml(tpl.name)}</h2>
            <p class="template-desc">${escapeHtml(tpl.description || "Custom workout template ready to log.")}</p>
            <ul class="template-exercises">${itemsHtml}</ul>
          </div>
          <div class="template-actions">
            <button class="btn btn-secondary" type="button" data-edit-template="${escapeHtml(tpl.id)}">Edit Defaults</button>
            <button class="btn btn-primary" type="button" data-start-template="${escapeHtml(tpl.id)}">Start Workout</button>
            ${
              tpl.isCustom
                ? `<button class="btn-danger-ghost" type="button" data-delete-template="${escapeHtml(tpl.id)}">Delete</button>`
                : ""
            }
          </div>
        </article>
      `;
    })
    .join("");
}

export function renderTemplateEditor(container, template, templateSettings = {}) {
  container.innerHTML = template.exercises
    .map((exerciseName) => {
      const meta = findExerciseMeta(exerciseName);
      const settings = templateSettings[exerciseName] || {};
      const defaults = getExerciseDefaults(exerciseName, settings);
      return `
        <div class="template-setting-row">
          <strong>${escapeHtml(exerciseName)}</strong>
          <label>
            <span>Weight (kg)</span>
            <input type="number" min="0" step="0.5" name="weight" value="${defaults.weight}" required aria-label="${escapeHtml(exerciseName)} weight in kilograms" />
          </label>
          <label>
            <span>Reps</span>
            <input type="number" min="0" step="1" name="reps" value="${defaults.reps}" required aria-label="${escapeHtml(exerciseName)} reps" />
          </label>
          <input type="hidden" name="exercise" value="${escapeHtml(exerciseName)}" />
        </div>
      `;
    })
    .join("");
}

export function renderExercisesList(container, exercises) {
  container.innerHTML = exercises
    .map(
      (ex, exIdx) => `
      <article class="exercise-card" data-ex-index="${exIdx}">
        <div class="exercise-header">
          <div class="exercise-title-wrap">
            <h3>${escapeHtml(ex.name)}</h3>
            <span class="exercise-muscle">${escapeHtml(ex.muscle)}</span>
          </div>
          <button class="btn-danger-ghost" type="button" data-remove-ex="${exIdx}">Remove</button>
        </div>
        <table class="sets-table">
          <thead>
            <tr>
              <th>Set</th>
              <th>Weight (kg)</th>
              <th>Reps</th>
              <th>Done</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${ex.sets
              .map(
                (set, setIdx) => `
              <tr class="${set.done ? "is-done" : ""}">
                <td>${setIdx + 1}</td>
                <td><input class="set-input" type="number" min="0" step="0.5" value="${set.weight}" data-field="weight" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Weight for set ${setIdx + 1}" /></td>
                <td><input class="set-input" type="number" min="0" step="1" value="${set.reps}" data-field="reps" data-ex="${exIdx}" data-set="${setIdx}" aria-label="Reps for set ${setIdx + 1}" /></td>
                <td>
                  <button class="check-btn ${set.done ? "is-checked" : ""}" type="button" data-toggle-set="${exIdx}:${setIdx}" aria-label="Mark set ${setIdx + 1} complete">
                    ${set.done ? "&#10003;" : ""}
                  </button>
                </td>
                <td>
                  <button class="btn-danger-ghost" type="button" data-remove-set="${exIdx}:${setIdx}" title="Delete set">&times;</button>
                </td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
        <div class="exercise-footer">
          <button class="btn btn-secondary" type="button" data-add-set="${exIdx}">+ Add Set</button>
        </div>
      </article>
    `
    )
    .join("");
}

export function renderHistoryList(container, history) {
  if (history.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No Workouts Logged Yet</h2>
        <p>Complete a workout from any template to see your session history and volume stats here.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = history
    .map((item) => {
      const dateLabel = new Date(item.date).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      return `
        <article class="history-card history-card-clickable" data-view-history="${item.id}" role="button" tabindex="0" aria-label="View details for ${escapeHtml(item.templateName)} on ${dateLabel}">
          <div class="history-card-main">
            <h3>${escapeHtml(item.templateName)}</h3>
            <div class="history-meta">${dateLabel} &bull; ${escapeHtml(item.category)} &bull; ${item.exerciseCount} exercises</div>
          </div>
          <div class="history-stats">
            <span>${formatMMSS(item.durationSeconds || 0)}</span>
            <span>${item.completedSets} sets</span>
            <span>${(item.totalVolume || 0).toLocaleString()} kg</span>
            <span class="history-view-hint" aria-hidden="true">Details &rsaquo;</span>
            <button class="btn-danger-ghost" type="button" data-delete-history="${item.id}" aria-label="Delete workout log">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");
}

export function renderHistoryDetail(container, item) {
  const dateObj = new Date(item.date);
  const dateTimeLabel = dateObj.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  const exercises = Array.isArray(item.exercises) ? item.exercises : [];
  const totalSets = exercises.reduce((sum, ex) => sum + (ex.sets?.length || 0), 0);
  const setsLabel = totalSets > 0 ? `${item.completedSets}/${totalSets}` : `${item.completedSets}`;

  const summaryHtml = `
    <p class="history-detail-date">${escapeHtml(dateTimeLabel)}</p>
    <div class="history-detail-summary">
      <div class="history-detail-stat">
        <span>Duration</span>
        <strong>${formatMMSS(item.durationSeconds || 0)}</strong>
      </div>
      <div class="history-detail-stat">
        <span>Sets Done</span>
        <strong>${setsLabel}</strong>
      </div>
      <div class="history-detail-stat">
        <span>Total Volume</span>
        <strong>${(item.totalVolume || 0).toLocaleString()} kg</strong>
      </div>
      <div class="history-detail-stat">
        <span>Exercises</span>
        <strong>${item.exerciseCount || exercises.length}</strong>
      </div>
    </div>
  `;

  if (exercises.length === 0) {
    container.innerHTML = `
      ${summaryHtml}
      <div class="history-detail-empty">
        <p>Detailed exercise and set breakdown is not available for this older workout log.</p>
      </div>
    `;
    return;
  }

  const exercisesHtml = exercises
    .map((ex) => {
      const sets = Array.isArray(ex.sets) ? ex.sets : [];
      const exVolume = sets.reduce(
        (acc, s) => acc + (s.done ? (Number(s.weight) || 0) * (Number(s.reps) || 0) : 0),
        0
      );
      const doneCount = sets.filter((s) => s.done).length;

      return `
        <section class="history-detail-exercise">
          <div class="history-detail-ex-header">
            <div>
              <h3>${escapeHtml(ex.name)}</h3>
              ${ex.muscle ? `<span class="exercise-muscle">${escapeHtml(ex.muscle)}</span>` : ""}
            </div>
            <span class="history-detail-ex-meta">${doneCount}/${sets.length} sets &bull; ${Math.round(exVolume).toLocaleString()} kg</span>
          </div>
          <table class="history-detail-table">
            <thead>
              <tr>
                <th>Set</th>
                <th>Weight</th>
                <th>Reps</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${sets
                .map(
                  (set, idx) => `
                <tr class="${set.done ? "is-done" : "is-skipped"}">
                  <td>${idx + 1}</td>
                  <td>${Number(set.weight) || 0} kg</td>
                  <td>${Number(set.reps) || 0}</td>
                  <td>
                    <span class="status-pill ${set.done ? "is-done" : "is-skipped"}">
                      ${set.done ? "&#10003; Done" : "Skipped"}
                    </span>
                  </td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </section>
      `;
    })
    .join("");

  container.innerHTML = `
    ${summaryHtml}
    <div class="history-detail-exercises">${exercisesHtml}</div>
  `;
}

export function populateExercisePickers(selectEl, checklistEl) {
  selectEl.innerHTML =
    `<option value="">+ Add an exercise to this session...</option>` +
    EXERCISE_LIBRARY.map(
      (ex) => `<option value="${escapeHtml(ex.name)}">${escapeHtml(ex.name)} (${escapeHtml(ex.muscle)})</option>`
    ).join("");

  checklistEl.innerHTML = EXERCISE_LIBRARY.map(
    (ex) => `
    <label class="checklist-item">
      <input type="checkbox" name="modal-exercises" value="${escapeHtml(ex.name)}" />
      <span>${escapeHtml(ex.name)}</span>
    </label>
  `
  ).join("");
}
