import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  TRAINING_CATEGORIES,
  buildPublicTrainingShareSummary,
  buildTrainingSessionMetrics,
  formatCardioPaceOrSpeed,
} from "./training-categories";

describe("training-categories — 5 categorias e privacidade corporal", () => {
  it("expoe exatamente as 5 categorias aprovadas", () => {
    assert.equal(TRAINING_CATEGORIES.length, 5);
    const codes = TRAINING_CATEGORIES.map((c) => c.code);
    assert.deepEqual(codes, [
      "areia_quadra",
      "cardio_endurance",
      "forca_potencia",
      "mobilidade_recuperacao",
      "coletivos_lutas",
    ]);
  });

  it("calcula pace/velocidade automaticamente para corrida, ciclismo e natacao", () => {
    assert.equal(formatCardioPaceOrSpeed("running", 30, 6), "5:00 /km");
    assert.equal(formatCardioPaceOrSpeed("cycling", 60, 28.5), "28.5 km/h");
    assert.equal(formatCardioPaceOrSpeed("swimming", 30, 1.5), "2:00 /100m");
    assert.equal(formatCardioPaceOrSpeed("running", 30, 0), null);
  });

  it("gera session_metrics estruturadas incluindo sinais de saude e disposicao", () => {
    const metrics = buildTrainingSessionMetrics({
      categoryCode: "cardio_endurance",
      modalityCode: "running",
      durationMinutes: 40,
      rpe: 7,
      loadUa: 280,
      distanceKm: 8,
      elevationM: 120,
      dispositionPre: 4,
      bodyRecoveryFeel: 3,
    });

    const map = new Map(metrics.map((m) => [m.metricKey, m.metricValue]));
    assert.equal(map.get("distance_km"), 8);
    assert.equal(map.get("elevation_m"), 120);
    assert.equal(map.get("load_ua"), 280);
    assert.equal(map.get("disposition_pre"), 4);
    assert.equal(map.get("body_recovery_feel"), 3);
  });

  it("nunca vaza bodyRecoveryFeel ou notas privadas no resumo publico do Feed", () => {
    const summary = buildPublicTrainingShareSummary({
      categoryCode: "cardio_endurance",
      modalityCode: "running",
      title: "Corrida leve",
      durationMinutes: 30,
      rpe: 6,
      distanceKm: 6,
      dispositionPre: 4,
      bodyRecoveryFeel: 1,
      privateNotes: "Dor forte no joelho direito",
    });

    assert.match(summary, /Corrida leve/);
    assert.match(summary, /30 min/);
    assert.match(summary, /6 km/);
    assert.match(summary, /5:00 \/km/);
    assert.doesNotMatch(summary, /joelho|dor|pesado|recovery|sensa/i);
  });
});
