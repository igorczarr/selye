import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  resolveChampionshipPhase,
  buildBackwardChampionshipRoadmap,
  buildAreiaWeekSchedule,
  buildTodaySandPrescription,
  diffDaysBetweenLocalDates,
} from "./championship-planner";
import type { AreiaPainMap } from "./types";

const NO_PAIN: AreiaPainMap = {
  ombro: 0,
  lombar: 0,
  quadril_coxa: 0,
  joelho: 0,
};

describe("Championship Planner — Selye Areia", () => {
  it("classifica corretamente as fases de trás para frente", () => {
    assert.equal(resolveChampionshipPhase(70, "principal").code, "base");
    assert.equal(resolveChampionshipPhase(56, "principal").code, "base");
    assert.equal(resolveChampionshipPhase(55, "principal").code, "potencia");
    assert.equal(resolveChampionshipPhase(21, "principal").code, "potencia");
    assert.equal(resolveChampionshipPhase(14, "principal").code, "afinar");
    assert.equal(resolveChampionshipPhase(7, "principal").code, "afinar");
    assert.equal(resolveChampionshipPhase(3, "principal").code, "afinar");
    assert.equal(resolveChampionshipPhase(2, "principal").code, "vespera");
    assert.equal(resolveChampionshipPhase(1, "principal").code, "vespera");
    assert.equal(resolveChampionshipPhase(0, "principal").code, "campeonato");
    assert.equal(resolveChampionshipPhase(-3, "principal").code, "pos_campeonato");
  });

  it("diferencia afinamento entre campeonato principal e preparatorio", () => {
    const principal12d = resolveChampionshipPhase(12, "principal");
    const prep12d = resolveChampionshipPhase(12, "preparatorio");
    assert.equal(principal12d.code, "afinar");
    assert.ok(principal12d.volumeReductionPercent > prep12d.volumeReductionPercent);
    assert.match(principal12d.labelPt, /afinar/i);
  });

  it("nao compensa fases perdidas quando o prazo e curto", () => {
    const roadmap = buildBackwardChampionshipRoadmap("2027-01-01", "2027-01-29", "principal");
    assert.equal(roadmap.daysUntil, 28);
    assert.equal(roadmap.startedShortNotice, true);
    assert.equal(roadmap.currentPhase.code, "potencia");
    assert.equal(roadmap.phases.some((p) => p.code === "base"), false);
    assert.deepEqual(
      roadmap.phases.map((p) => p.code),
      ["potencia", "afinar", "vespera"]
    );
    assert.match(roadmap.coachReviewDisclaimer, /preparador/i);
  });

  it("monta trilha completa quando faltam 8 semanas ou mais", () => {
    const roadmap = buildBackwardChampionshipRoadmap("2027-01-01", "2027-03-15", "principal");
    assert.equal(diffDaysBetweenLocalDates("2027-01-01", "2027-03-15"), 73);
    assert.equal(roadmap.startedShortNotice, false);
    assert.equal(roadmap.currentPhase.code, "base");
    assert.deepEqual(
      roadmap.phases.map((p) => p.code),
      ["base", "potencia", "afinar", "vespera"]
    );
  });

  it("nao agenda pliometria pesada na vespera de CT ou campeonato", () => {
    const vespera = buildTodaySandPrescription({
      sandSport: "beach_volleyball",
      phase: resolveChampionshipPhase(1, "principal"),
      todayJsDay: 5,
      ctDays: [6],
      physicalDays: [1, 3, 5],
      checkin: { sleep: 3, body: 3, painMap: NO_PAIN, painImpact: "none" },
    });
    assert.equal(vespera.kind, "ativacao");
    assert.ok(vespera.durationMinutes <= 20);
    assert.doesNotMatch(vespera.titlePt, /pliometria pesada|explos/i);

    const beforeCt = buildTodaySandPrescription({
      sandSport: "footvolley",
      phase: resolveChampionshipPhase(30, "principal"),
      todayJsDay: 1, // Seg, CT na Ter
      ctDays: [2, 4],
      physicalDays: [1, 3, 5],
      checkin: { sleep: 3, body: 3, painMap: NO_PAIN, painImpact: "none" },
    });
    assert.ok(beforeCt.durationMinutes <= 25);
  });

  it("adapta treino quando ha dor leve no ombro, joelho ou lombar", () => {
    const ombro = buildTodaySandPrescription({
      sandSport: "beach_volleyball",
      phase: resolveChampionshipPhase(30, "principal"),
      todayJsDay: 1,
      ctDays: [2, 4],
      physicalDays: [1, 3],
      checkin: {
        sleep: 2,
        body: 2,
        painMap: { ...NO_PAIN, ombro: 1 },
        painImpact: "affected_training",
      },
    });
    assert.equal(ombro.adjustedByPain, true);
    assert.match(ombro.adjustmentReasonPt ?? "", /ombro/i);
    assert.match(ombro.blocks.join(" "), /manguito|escapular/i);

    const joelho = buildTodaySandPrescription({
      sandSport: "footvolley",
      phase: resolveChampionshipPhase(30, "principal"),
      todayJsDay: 3,
      ctDays: [5],
      physicalDays: [1, 3],
      checkin: {
        sleep: 2,
        body: 2,
        painMap: { ...NO_PAIN, joelho: 1 },
        painImpact: "discomfort",
      },
    });
    assert.equal(joelho.adjustedByPain, true);
    assert.match(joelho.blocks.join(" "), /isometria/i);

    const lombar = buildTodaySandPrescription({
      sandSport: "footvolley",
      phase: resolveChampionshipPhase(40, "principal"),
      todayJsDay: 1,
      ctDays: [5],
      physicalDays: [1, 3],
      checkin: {
        sleep: 2,
        body: 2,
        painMap: { ...NO_PAIN, lombar: 1 },
        painImpact: "affected_training",
      },
    });
    assert.equal(lombar.adjustedByPain, true);
    assert.match(lombar.blocks.join(" "), /core|quadril/i);
  });

  it("troca por recuperacao leve e aviso profissional quando dor trava o treino", () => {
    const stopped = buildTodaySandPrescription({
      sandSport: "beach_volleyball",
      phase: resolveChampionshipPhase(20, "principal"),
      todayJsDay: 2,
      ctDays: [4],
      physicalDays: [2],
      checkin: {
        sleep: 1,
        body: 1,
        painMap: { ...NO_PAIN, joelho: 2 },
        painImpact: "stopped",
      },
    });
    assert.equal(stopped.adjustedByPain, true);
    assert.equal(stopped.kind, "descanso");
    assert.match(stopped.headlinePt, /hoje pega leve/i);
    assert.match(stopped.professionalCareNotePt ?? "", /fisioterapeuta|médico/i);
  });

  it("organiza a semana respeitando dias de CT e meta de fisico", () => {
    const week = buildAreiaWeekSchedule({
      sandSport: "footvolley",
      phase: resolveChampionshipPhase(40, "principal"),
      ctDays: [2, 4, 6],
      physicalDaysTarget: 2,
    });
    assert.equal(week.length, 7);
    assert.equal(week.filter((d) => d.isCtDay).length, 3);
    assert.equal(week.filter((d) => d.isPhysicalDay).length, 2);
  });
});
