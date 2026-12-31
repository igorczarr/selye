import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  isWithinQuietHours,
  buildDirectPushPayload,
} from "./push-policy";

describe("Push Policy", () => {
  it("respeita silencio noturno que atravessa a meia-noite (22h-07h)", () => {
    assert.equal(isWithinQuietHours(22, 22, 7), true);
    assert.equal(isWithinQuietHours(23, 22, 7), true);
    assert.equal(isWithinQuietHours(0, 22, 7), true);
    assert.equal(isWithinQuietHours(6, 22, 7), true);
    assert.equal(isWithinQuietHours(7, 22, 7), false);
    assert.equal(isWithinQuietHours(12, 22, 7), false);
    assert.equal(isWithinQuietHours(21, 22, 7), false);
  });

  it("respeita silencio diurno simples (01h-06h)", () => {
    assert.equal(isWithinQuietHours(3, 1, 6), true);
    assert.equal(isWithinQuietHours(6, 1, 6), false);
    assert.equal(isWithinQuietHours(22, 1, 6), false);
  });

  it("desativa silencio quando inicio e fim sao iguais", () => {
    assert.equal(isWithinQuietHours(2, 7, 7), false);
    assert.equal(isWithinQuietHours(7, 7, 7), false);
  });

  it("gera mensagens curtas e diretas sem jargao", () => {
    const workout = buildDirectPushPayload("workout_ready", {
      routineTitle: "Costas e Bíceps",
    });
    assert.equal(workout.title, "Selye");
    assert.equal(workout.body, "Treino de hoje pronto: Costas e Bíceps.");
    assert.equal(workout.url, "/");

    const test = buildDirectPushPayload("test");
    assert.equal(test.body, "Notificações ativadas neste aparelho.");
  });
});
