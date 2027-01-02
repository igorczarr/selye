import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  resolveChampionshipPhase,
  buildBackwardChampionshipRoadmap,
  buildAreiaWeekSchedule,
  buildTodaySandPrescription,
  diffDaysBetweenLocalDates,
} from "./championship-planner";
import { EMPTY_PAIN_MAP } from "./types";

describe("Championship Planner — Pronto pro game & Customização", () => {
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
    assert.deepEqual(roadmap.phases.map((p) => p.code), ["potencia", "afinar", "vespera"]);
    assert.match(roadmap.coachReviewDisclaimer, /preparador/i);
  });

  it("monta trilha completa quando faltam 8 semanas ou mais", () => {
    const roadmap = buildBackwardChampionshipRoadmap("2027-01-01", "2027-03-15", "principal");
    assert.equal(diffDaysBetweenLocalDates("2027-01-01", "2027-03-15"), 73);
    assert.equal(roadmap.startedShortNotice, false);
    assert.equal(roadmap.currentPhase.code, "base");
    assert.deepEqual(roadmap.phases.map((p) => p.code), ["base", "potencia", "afinar", "vespera"]);
  });

  it("aceita check-in completo 1..5 sem dor obrigatoria", () => {
    const high = buildTodaySandPrescription({
      sandSport: "beach_volleyball",
      phase: resolveChampionshipPhase(30, "principal"),
      todayJsDay: 1,
      ctDays: [2, 4],
      physicalDays: [1, 3],
      checkin: { sleep: 5, energy: 5, body: 5, focus: 5, painMap: EMPTY_PAIN_MAP, painImpact: "none" },
    });
    assert.equal(high.adjustedByPain, false);
    assert.match(high.headlinePt, /bora voar/i);
    assert.equal(high.professionalCareNotePt, null);
    assert.ok(high.exercises.length >= 3);
    for (const ex of high.exercises) {
      assert.ok(ex.id && ex.namePt && ex.prescriptionPt && ex.cuePt && ex.progressionPt);
      assert.doesNotMatch(ex.namePt, /^Core \(|^Ombro e core \(/i);
    }
  });

  it("sugere adaptacao opcional para regioes especificas sem bloquear o atleta", () => {
    const tornozelo = buildTodaySandPrescription({
      sandSport: "footvolley",
      phase: resolveChampionshipPhase(30, "principal"),
      todayJsDay: 3,
      ctDays: [5],
      physicalDays: [1, 3],
      checkin: {
        sleep: 4,
        energy: 4,
        body: 3,
        focus: 4,
        painMap: { ...EMPTY_PAIN_MAP, tornozelo_pe: 1 },
        painImpact: "discomfort",
      },
    });
    assert.equal(tornozelo.adjustedByPain, true);
    assert.match(tornozelo.adjustmentReasonPt ?? "", /tornozelo/i);
    assert.match(tornozelo.blocks.join(" "), /mobilidade|isometria/i);

    const posterior = buildTodaySandPrescription({
      sandSport: "footvolley",
      phase: resolveChampionshipPhase(30, "principal"),
      todayJsDay: 3,
      ctDays: [5],
      physicalDays: [1, 3],
      checkin: {
        sleep: 3,
        energy: 3,
        body: 3,
        focus: 4,
        painMap: { ...EMPTY_PAIN_MAP, posterior_coxa: 1 },
        painImpact: "discomfort",
      },
    });
    assert.equal(posterior.adjustedByPain, true);
    assert.match(posterior.blocks.join(" "), /posterior|isometria|sprint/i);

    const cotovelo = buildTodaySandPrescription({
      sandSport: "beach_volleyball",
      phase: resolveChampionshipPhase(30, "principal"),
      todayJsDay: 3,
      ctDays: [5],
      physicalDays: [1, 3],
      checkin: {
        sleep: 4,
        energy: 4,
        body: 4,
        focus: 4,
        painMap: { ...EMPTY_PAIN_MAP, cotovelo_punho: 1 },
        painImpact: "discomfort",
      },
    });
    assert.equal(cotovelo.adjustedByPain, true);
    assert.match(cotovelo.blocks.join(" "), /pegada|punho|apoio/i);
  });

  it("respeita customizacao de foco, duracao e rotulo/ficha vinculada no plano", () => {
    const customWeek = buildAreiaWeekSchedule({
      sandSport: "beach_volleyball",
      phase: resolveChampionshipPhase(40, "principal"),
      ctDays: [2, 4],
      physicalDaysTarget: 2,
      explicitPhysicalDays: [1, 3],
      focus: "salto_explosao",
      sessionDurationMin: 45,
      dayRoutineMap: { "1": "rot-1" },
      dayCustomLabels: { "1": "Força + Salto A" },
      routineTitleById: { "rot-1": "Ficha Explosão Areia" },
    });
    const seg = customWeek.find((d) => d.jsDay === 1);
    assert.ok(seg);
    assert.equal(seg.slotLabelPt, "Força + Salto A");
    assert.equal(seg.linkedRoutineId, "rot-1");
    assert.equal(seg.linkedRoutineTitle, "Ficha Explosão Areia");
    assert.equal(seg.durationMinutes, 45);
  });

  it("alinha checklist de hoje exatamente aos exercicios da ficha vinculada", () => {
    const prescription = buildTodaySandPrescription({
      sandSport: "beach_volleyball",
      phase: resolveChampionshipPhase(30, "principal"),
      todayJsDay: 1,
      ctDays: [2, 4],
      physicalDays: [1, 3],
      checkin: null,
      linkedRoutineTitle: "Ficha Explosão Areia",
      linkedRoutineExercises: [
        {
          id: "ex-1",
          namePt: "Agachamento frontal",
          targetSets: 3,
          targetReps: "6",
          restSeconds: 90,
          notes: "Descida firme",
        },
        {
          id: "ex-2",
          namePt: "Salto em caixa",
          targetSets: 4,
          targetReps: "5",
          restSeconds: 120,
          notes: null,
        },
      ],
    });
    assert.equal(prescription.titlePt, "Ficha Explosão Areia");
    assert.equal(prescription.exercises.length, 2);
    assert.equal(prescription.exercises[0].id, "ficha_ex-1");
    assert.equal(prescription.exercises[0].namePt, "Agachamento frontal");
    assert.equal(prescription.exercises[0].prescriptionPt, "3×6 · 90s pausa");
    assert.equal(prescription.exercises[0].cuePt, "Descida firme");
    assert.equal(prescription.exercises[1].namePt, "Salto em caixa");
    assert.equal(prescription.exercises[1].prescriptionPt, "4×5 · 120s pausa");
  });

  it("troca por recuperacao leve quando dor trava o treino", () => {
    const stopped = buildTodaySandPrescription({
      sandSport: "beach_volleyball",
      phase: resolveChampionshipPhase(20, "principal"),
      todayJsDay: 2,
      ctDays: [4],
      physicalDays: [2],
      checkin: {
        sleep: 2,
        energy: 2,
        body: 1,
        focus: 2,
        painMap: { ...EMPTY_PAIN_MAP, joelho: 2 },
        painImpact: "stopped",
      },
    });
    assert.equal(stopped.adjustedByPain, true);
    assert.equal(stopped.kind, "descanso");
    assert.match(stopped.headlinePt, /hoje pega leve/i);
    assert.match(stopped.professionalCareNotePt ?? "", /fisioterapeuta|médico/i);
  });
});
