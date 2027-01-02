import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  selectDailyAutoNotification,
  buildCtNoticeNotification,
  buildPartnerNudgeNotification,
  PARTNER_NUDGE_PRESETS,
} from "./sand-notifications";

describe("Sand Notifications Policy — leve, divertida, push-only, sem dor", () => {
  it("bloqueia qualquer envio no silencio noturno (22h as 7h)", () => {
    const night = selectDailyAutoNotification({
      localHour: 23,
      alreadySentAutoToday: false,
      daysUntilChampionship: 14,
      hasSessionToday: true,
      athleteTrainedToday: false,
      partnerTrainedToday: true,
      partnerFirstName: "Rafa",
      duplaNotificationsEnabled: true,
      isCtOrMatchDayEvening: false,
      matchLoggedToday: false,
    });
    assert.equal(night, null);

    const early = selectDailyAutoNotification({
      localHour: 6,
      alreadySentAutoToday: false,
      daysUntilChampionship: 14,
      hasSessionToday: true,
      athleteTrainedToday: false,
      partnerTrainedToday: true,
      partnerFirstName: "Rafa",
      duplaNotificationsEnabled: true,
      isCtOrMatchDayEvening: false,
      matchLoggedToday: false,
    });
    assert.equal(early, null);
  });

  it("respeita limite de 1 notificacao automatica por dia", () => {
    const second = selectDailyAutoNotification({
      localHour: 11,
      alreadySentAutoToday: true,
      daysUntilChampionship: 14,
      hasSessionToday: true,
      athleteTrainedToday: false,
      partnerTrainedToday: true,
      partnerFirstName: "Rafa",
      duplaNotificationsEnabled: true,
      isCtOrMatchDayEvening: false,
      matchLoggedToday: false,
    });
    assert.equal(second, null);
  });

  it("usa tom leve e divertido e nunca cita dor na tela bloqueada", () => {
    const milestone = selectDailyAutoNotification({
      localHour: 9,
      alreadySentAutoToday: false,
      daysUntilChampionship: 14,
      hasSessionToday: true,
      athleteTrainedToday: false,
      partnerTrainedToday: true,
      partnerFirstName: "Rafa",
      duplaNotificationsEnabled: true,
      isCtOrMatchDayEvening: false,
      matchLoggedToday: false,
    });
    assert.ok(milestone);
    assert.match(milestone.body, /14 dias|afinar/i);
    assert.doesNotMatch(milestone.body, /dor|ombro|joelho|lombar/i);

    const duplaOn = selectDailyAutoNotification({
      localHour: 14,
      alreadySentAutoToday: false,
      daysUntilChampionship: 25,
      hasSessionToday: true,
      athleteTrainedToday: false,
      partnerTrainedToday: true,
      partnerFirstName: "Rafa",
      duplaNotificationsEnabled: true,
      isCtOrMatchDayEvening: false,
      matchLoggedToday: false,
    });
    assert.match(duplaOn?.body ?? "", /Rafa.*barato/i);

    const duplaOff = selectDailyAutoNotification({
      localHour: 14,
      alreadySentAutoToday: false,
      daysUntilChampionship: 25,
      hasSessionToday: true,
      athleteTrainedToday: false,
      partnerTrainedToday: true,
      partnerFirstName: "Rafa",
      duplaNotificationsEnabled: false,
      isCtOrMatchDayEvening: false,
      matchLoggedToday: false,
    });
    assert.match(duplaOff?.body ?? "", /pronto pro game/i);
  });

  it("gera interacao reciproca entre parceiros e aviso do CT", () => {
    assert.ok(PARTNER_NUDGE_PRESETS.paguei_o_meu);
    assert.ok(PARTNER_NUDGE_PRESETS.to_indo);
    const nudge = buildPartnerNudgeNotification("Rafa", "user-42", "paguei_o_meu");
    assert.equal(nudge.category, "partner_nudge:user-42");
    assert.match(nudge.title, /Rafa/);
    assert.equal(nudge.actionUrl, "/turma");

    const notice = buildCtNoticeNotification("CT Areia Sul", "Treino de sábado às 8h");
    assert.equal(notice.title, "CT Areia Sul");
    assert.equal(notice.body, "Treino de sábado às 8h");
  });
});
