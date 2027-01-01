import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatReadinessHeadline,
  formatWeeklyLoadLabel,
  formatStreakResumeMessage,
  sanitizePartnerSnapshotForDupla,
} from "./sand-voice";

describe("Sand Voice & Privacy Boundary — Selye Areia", () => {
  it("traduz prontidao para linguagem de quadra sem porcentagem", () => {
    const low = formatReadinessHeadline(42);
    assert.equal(low, "Hoje pega leve");
    assert.doesNotMatch(low, /%|prontid/i);

    const mid = formatReadinessHeadline(65);
    assert.equal(mid, "Ritmo bom hoje");

    const high = formatReadinessHeadline(88);
    assert.equal(high, "Bora voar hoje");
  });

  it("traduz carga semanal sem jargao tecnico ou ACWR", () => {
    assert.equal(formatWeeklyLoadLabel(200, 500), "Semana tranquila");
    assert.equal(formatWeeklyLoadLabel(500, 500), "Semana na medida");
    assert.equal(formatWeeklyLoadLabel(750, 500), "Semana puxada");
  });

  it("convida retomada sem culpar o atleta", () => {
    const msg = formatStreakResumeMessage(4);
    assert.equal(msg, "Bora retomar? Seu plano já se ajustou");
    assert.doesNotMatch(msg, /perdeu/i);
  });

  it("remove absolutamente qualquer dado de dor no snapshot da dupla", () => {
    const raw = {
      partnerUserId: "u-2",
      partnerName: "Rafa Silva",
      status: "ajustou" as const,
      championshipTargetDate: "2027-02-14",
      daysUntilChampionship: 14,
      painMap: { ombro: 2, lombar: 1, quadril_coxa: 0, joelho: 2 },
      painImpact: "stopped",
      notes: "Dor forte no joelho",
    };

    const sanitized = sanitizePartnerSnapshotForDupla(raw);
    const serialized = JSON.stringify(sanitized);

    assert.equal(sanitized.partnerFirstName, "Rafa");
    assert.equal(sanitized.status, "ajustou");
    assert.equal(sanitized.statusLabelPt, "Ajustou o treino");
    assert.equal("painMap" in sanitized, false);
    assert.equal("painImpact" in sanitized, false);
    assert.equal("notes" in sanitized, false);
    assert.doesNotMatch(serialized, /ombro|lombar|joelho|quadril|dor/i);
  });
});
