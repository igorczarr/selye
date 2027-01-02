import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildTodayDailyTasks } from "./daily-tasks";

describe("Daily Tasks — Tarefas do dia para o widget de ritmo", () => {
  it("gera 4 tarefas concisas do dia sem expor exercicios de academia", () => {
    const tasks = buildTodayDailyTasks({
      todayTitle: "Ficha Explosão Areia",
      durationMinutes: 35,
      isCtDay: false,
      phaseLabelPt: "Potência",
      phaseCode: "potencia",
      hasCheckinToday: false,
      trainedToday: false,
      adjustedByPain: false,
    });

    assert.equal(tasks.length, 4);
    assert.equal(tasks[0].id, "task_checkin");
    assert.equal(tasks[0].category, "checkin");
    assert.equal(tasks[0].autoCompleted, false);
    assert.equal(tasks[1].id, "task_workout");
    assert.match(tasks[1].titlePt, /Ficha Explosão Areia/);
    assert.match(tasks[1].subtitlePt, /35 min/);
    assert.equal(tasks[2].id, "task_prep");
    assert.equal(tasks[3].id, "task_recovery");
  });

  it("substitui ativacao por treino na quadra quando e dia de CT", () => {
    const tasks = buildTodayDailyTasks({
      todayTitle: "Base de força",
      durationMinutes: 30,
      isCtDay: true,
      phaseLabelPt: "Base",
      phaseCode: "base",
      hasCheckinToday: true,
      trainedToday: false,
      adjustedByPain: false,
    });

    assert.equal(tasks[0].autoCompleted, true);
    assert.equal(tasks[2].id, "task_ct");
    assert.match(tasks[2].titlePt, /quadra|CT/i);
    assert.equal(tasks[2].category, "quadra");
  });

  it("sugere soltura leve em ajuste por dor e marca treino concluido automaticamente", () => {
    const tasks = buildTodayDailyTasks({
      todayTitle: "Mobilidade leve",
      durationMinutes: 15,
      isCtDay: false,
      phaseLabelPt: "Hora de afinar",
      phaseCode: "afinar",
      hasCheckinToday: true,
      trainedToday: true,
      adjustedByPain: true,
    });

    assert.equal(tasks[0].autoCompleted, true);
    assert.equal(tasks[1].autoCompleted, true);
    assert.equal(tasks[2].id, "task_mob");
    assert.match(tasks[2].titlePt, /mobilidade|soltura/i);
  });
});
