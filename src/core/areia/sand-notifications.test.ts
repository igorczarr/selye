import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  selectDailyAutoNotification,
  buildCtNoticeNotification,
} from "./sand-notifications";

describe("Sand Notifications Policy — max 1/dia, silencio 22h-7h, sem dor", () => {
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

  it("respeita limite rigoroso de no maximo 1 notificacao automatica por dia", () => {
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

  it("prioriza marco do campeonato e nunca cita dor na tela bloqueada", () => {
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
    assert.equal(milestone.body, "Faltam 14 dias. Começa a afinar.");
    assert.doesNotMatch(milestone.body, /dor|ombro|joelho|lombar/i);
  });

  it("respeita toggle da dupla e cai para lembrete de treino quando desligado", () => {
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
    assert.equal(duplaOn?.body, "Rafa fez o treino. Falta o seu.");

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
    assert.equal(duplaOff?.body, "15 min de ombro antes da quadra?");
  });

  it("gera convite de registro de jogo em 20s e aviso do professor do CT", () => {
    const afterGame = selectDailyAutoNotification({
      localHour: 19,
      alreadySentAutoToday: false,
      daysUntilChampionship: 25,
      hasSessionToday: false,
      athleteTrainedToday: true,
      partnerTrainedToday: false,
      partnerFirstName: null,
      duplaNotificationsEnabled: true,
      isCtOrMatchDayEvening: true,
      matchLoggedToday: false,
    });
    assert.equal(afterGame?.body, "Como foi? Registra em 20 segundos.");

    const notice = buildCtNoticeNotification("CT Areia Sul", "Treino de sábado às 8h");
    assert.equal(notice.title, "CT Areia Sul");
    assert.equal(notice.body, "Treino de sábado às 8h");
    assert.equal(notice.url, "/turma");
  });
});
