import {
  ALL_PAIN_REGIONS,
  PAIN_REGION_LABELS,
  type AreiaPainMap,
  type AthleteLevelCode,
  type PainImpact,
  type PainRegion,
  type PlanFocusCode,
  type ProgressiveExerciseStep,
  type SandSportCode,
  type SessionDurationOption,
} from "./types";
import type { ChampionshipPhaseInfo } from "./championship-planner";

export const COACH_REVIEW_DISCLAIMER =
  "Os prazos e treinos são um ponto de partida para o seu preparador físico revisar.";

export interface TodayCheckinInput {
  sleep: number;
  energy: number;
  body: number;
  focus: number;
  painMap: AreiaPainMap;
  painImpact: PainImpact;
}

export interface TodaySandPrescription {
  kind: "fisico" | "ct_leve" | "ativacao" | "descanso";
  headlinePt: string;
  titlePt: string;
  subtitlePt: string;
  durationMinutes: number;
  exercises: ProgressiveExerciseStep[];
  blocks: string[];
  adjustedByPain: boolean;
  adjustmentReasonPt: string | null;
  professionalCareNotePt: string | null;
  coachReviewDisclaimer: string;
}

function findPrimaryPainRegion(painMap: AreiaPainMap): { region: PainRegion; severity: 1 | 2 } | null {
  let top: { region: PainRegion; severity: 1 | 2 } | null = null;
  for (const region of ALL_PAIN_REGIONS) {
    const sev = painMap[region];
    if (sev === 2) return { region, severity: 2 };
    if (sev === 1 && !top) top = { region, severity: 1 };
  }
  return top;
}

function painExercisesForRegion(region: PainRegion): ProgressiveExerciseStep[] {
  switch (region) {
    case "ombro":
    case "pescoco_trapezio":
      return [
        { id: "pain_rot_ext", namePt: "Rotação externa com elástico", prescriptionPt: "3×12 · 45s pausa", cuePt: "Cotovelo colado na costela, movimento controlado.", progressionPt: "Sem. 1: elástico leve → Sem. 3: pausa de 2s no final" },
        { id: "pain_wall_slide", namePt: "Deslizamento escapular na parede", prescriptionPt: "3×10 · 40s pausa", cuePt: "Lombar encostada, suba sem encolher os ombros.", progressionPt: "Sem. 1: 10 reps → Sem. 3: 12 reps lentas" },
        { id: "pain_dead_bug", namePt: "Dead bug (estabilidade de core)", prescriptionPt: "3×8 cada lado · 45s pausa", cuePt: "Mantém a lombar pressionada no chão ao estender.", progressionPt: "Sem. 1: joelho dobrado → Sem. 3: perna estendida" },
      ];
    case "cotovelo_punho":
      return [
        { id: "pain_wrist_mob", namePt: "Mobilidade de punho em 4 apoios leve", prescriptionPt: "2×10 · 30s pausa", cuePt: "Balance o corpo sem forçar dor aguda.", progressionPt: "Reduza carga de apoio até sentir firmeza" },
        { id: "pain_split_squat", namePt: "Agachamento dividido (peso do corpo)", prescriptionPt: "3×8 cada perna · 60s pausa", cuePt: "Joelho alinhado com a ponta do pé.", progressionPt: "Sem. 1: 8 reps → Sem. 3: 10 reps + pausa 2s embaixo" },
        { id: "pain_plank_forearm", namePt: "Prancha frontal no antebraço", prescriptionPt: "3×30s · 45s pausa", cuePt: "Corpo reto, glúteo e abdômen firmes.", progressionPt: "Sem. 1: 30s → Sem. 3: 45s" },
      ];
    case "lombar":
    case "core_abdomen":
      return [
        { id: "pain_bird_dog", namePt: "Perdigueiro (bird-dog)", prescriptionPt: "3×8 cada lado · 40s pausa", cuePt: "Estende braço e perna opostos sem girar o quadril.", progressionPt: "Sem. 1: 2s isometria → Sem. 3: 4s no topo" },
        { id: "pain_glute_bridge", namePt: "Ponte de glúteo unilateral", prescriptionPt: "3×10 cada perna · 45s pausa", cuePt: "Empurra pelo calcanhar sem hiperextender a lombar.", progressionPt: "Sem. 1: bilateral → Sem. 3: unilateral" },
        { id: "pain_hip_flexor", namePt: "Alongamento dinâmico de quadril", prescriptionPt: "2×40s cada lado", cuePt: "Postura alta, contraindo glúteo da perna de trás.", progressionPt: "Diário antes de jogos ou treinos" },
      ];
    case "posterior_coxa":
      return [
        { id: "pain_ham_iso", namePt: "Isometria de posterior (calcanhar no banco)", prescriptionPt: "3×25s · 60s pausa", cuePt: "Força moderada (6/10) sem desconforto agudo.", progressionPt: "Sem. 1: joelho dobrado → Sem. 3: mais estendido" },
        { id: "pain_glute_raise", namePt: "Elevação de quadril controlada", prescriptionPt: "3×10 · 45s pausa", cuePt: "Subida firme e descida em 3 segundos.", progressionPt: "Sem. 1: bilateral → Sem. 3: unilateral" },
        { id: "pain_pushup_core", namePt: "Flexão inclinada + prancha", prescriptionPt: "3×8 · 60s pausa", cuePt: "Evita sprint máximo até sentir posterior solto.", progressionPt: "Segure a velocidade até evoluir sem dor" },
      ];
    case "panturrilha":
    case "tornozelo_pe":
      return [
        { id: "pain_ankle_mob", namePt: "Mobilidade de tornozelo na parede", prescriptionPt: "3×10 cada pé", cuePt: "Joelho avança até a parede sem tirar o calcanhar.", progressionPt: "Afaste o pé 1 cm a cada semana" },
        { id: "pain_calf_iso", namePt: "Isometria de panturrilha no degrau", prescriptionPt: "3×30s · 45s pausa", cuePt: "Mantenha a ponta do pé firme no mesmo ponto.", progressionPt: "Sem. 1: 2 pés → Sem. 3: 1 pé" },
        { id: "pain_balance_core", namePt: "Prancha lateral leve", prescriptionPt: "3×25s cada lado · 40s pausa", cuePt: "Quadril alto e pescoço alinhado.", progressionPt: "Troque saltos repetidos por este bloco hoje" },
      ];
    default:
      return [
        { id: "pain_wall_sit", namePt: "Cadeirinha isométrica na parede", prescriptionPt: "4×30s · 60s pausa", cuePt: "Joelhos alinhados, costas coladas na parede.", progressionPt: "Sem. 1: 30s → Sem. 3: 45s ou 1 perna alternada" },
        { id: "pain_glute_med", namePt: "Elevação lateral de quadril", prescriptionPt: "3×12 cada lado · 40s pausa", cuePt: "Ativa lateral do glúteo para estabilizar joelho.", progressionPt: "Adicione elástico quando ficar fácil" },
        { id: "pain_shoulder_tap", namePt: "Prancha alta com toque no ombro", prescriptionPt: "3×10 toques · 45s pausa", cuePt: "Segura o quadril firme sem balançar.", progressionPt: "Sem. 1: pés afastados → Sem. 3: pés próximos" },
      ];
  }
}

function exercisesForFocus(focus: PlanFocusCode, sandSport: SandSportCode, level: AthleteLevelCode): ProgressiveExerciseStep[] {
  const s = level === "iniciante" ? 2 : level === "competitivo" ? 4 : 3;
  if (focus === "salto_explosao") {
    return [
      { id: "jmp_cmj", namePt: "Salto vertical máximo (CMJ)", prescriptionPt: `${s}×4 reps · 90s pausa`, cuePt: "Salta com intenção máxima e aterrissa macio.", progressionPt: "Sem. 1–2: 4 reps → Sem. 3–4: adicione caixa baixa" },
      { id: "jmp_goblet", namePt: "Agachamento rápido com carga leve", prescriptionPt: `${s}×5 reps · 90s pausa`, cuePt: "Desce controlado e sobe explosivo.", progressionPt: "Aumente 2–5 kg só mantendo a velocidade" },
      { id: "jmp_calf_hop", namePt: "Salto curto de panturrilha", prescriptionPt: `${s}×8 reps · 60s pausa`, cuePt: "Contato rápido com o chão, tornozelo firme.", progressionPt: "Evolua de 2 pés para 1 pé alternado" },
      { id: "jmp_plank_tap", namePt: "Prancha com toque alternado no ombro", prescriptionPt: `${s}×10 toques · 45s pausa`, cuePt: "Abdômen travado e quadril parado.", progressionPt: "Foco na postura para transferir força no ar" },
    ];
  }
  if (focus === "forca_prevencao") {
    return [
      { id: "str_squat", namePt: "Agachamento livre controlado", prescriptionPt: `${s}×8 reps · 75s pausa`, cuePt: "Descida em 2s, joelhos acompanhando os pés.", progressionPt: "Sem. 1–2: 3×8 → Sem. 3–4: 3×10 ou +carga" },
      { id: "str_rdl", namePt: "Levantamento terra romeno (unipodal ou barra)", prescriptionPt: `${s}×8 reps · 75s pausa`, cuePt: "Quadril para trás, coluna reta, sente posterior.", progressionPt: "Aumente carga mantendo controle na descida" },
      { id: "str_copenhagen", namePt: "Rotação externa de ombro com elástico", prescriptionPt: `${s}×12 reps · 45s pausa`, cuePt: "Blindagem para saque, ataque e defesa.", progressionPt: "Evolua a tensão do elástico a cada 2 semanas" },
      { id: "str_dead_bug", namePt: "Dead bug (estabilidade de core)", prescriptionPt: `${s}×8 cada lado · 45s pausa`, cuePt: "Lombar colada no chão o tempo todo.", progressionPt: "Estenda a perna mais baixo conforme evolui" },
    ];
  }
  if (focus === "resistencia_torneio") {
    return [
      { id: "end_lunge", namePt: "Avanço alternado (passada)", prescriptionPt: `${s}×10 cada perna · 60s pausa`, cuePt: "Tronco firme, joelho de trás quase toca o chão.", progressionPt: "Sem. 1: peso do corpo → Sem. 3: halter leve" },
      { id: "end_side_step", namePt: "Deslocamento lateral rápido (4 m)", prescriptionPt: `${s}×20s · 40s pausa`, cuePt: "Base baixa, passos curtos e rápidos.", progressionPt: "Suba para 25s nas próximas semanas" },
      { id: "end_glute_bridge", namePt: "Ponte de glúteo unilateral", prescriptionPt: `${s}×10 cada perna · 45s pausa`, cuePt: "Segura 1s no topo em cada repetição.", progressionPt: "Suba para 12 reps por perna" },
      { id: "end_hollow", namePt: "Prancha frontal com respiração firme", prescriptionPt: `${s}×35s · 40s pausa`, cuePt: "Mantém a tensão sem prender a respiração.", progressionPt: "Evolua 5s por semana até 50s" },
    ];
  }
  if (sandSport === "footvolley") {
    return [
      { id: "ftv_lunge", namePt: "Agachamento búlgaro ou passada", prescriptionPt: `${s}×6 cada perna · 75s pausa`, cuePt: "Sustenta a perna de ataque e defesa.", progressionPt: "Sem. 1–2: 6 reps → Sem. 3–4: 8 reps" },
      { id: "ftv_bridge", namePt: "Ponte de glúteo unilateral", prescriptionPt: `${s}×8 cada perna · 60s pausa`, cuePt: "Protege posterior e adutor nas puxadas.", progressionPt: "Adicione 2s de pausa no topo" },
      { id: "ftv_calf", namePt: "Panturrilha em pé unilateral", prescriptionPt: `${s}×10 cada pé · 45s pausa`, cuePt: "Sobe máximo e desce devagar.", progressionPt: "Evolua com apoio mínimo ou carga" },
      { id: "ftv_dead_bug", namePt: "Dead bug (estabilidade de core)", prescriptionPt: `${s}×8 cada lado · 45s pausa`, cuePt: "Controle do tronco no giro e na chapa.", progressionPt: "Perna mais estendida conforme ficar firme" },
    ];
  }
  return [
    { id: "bv_cmj", namePt: "Salto vertical (CMJ) com pausa cheia", prescriptionPt: `${s}×4 reps · 90s pausa`, cuePt: "Qualidade máxima de salto em cada rep.", progressionPt: "Aumente altura mantendo aterrissagem silenciosa" },
    { id: "bv_squat", namePt: "Agachamento goblet ou livre", prescriptionPt: `${s}×6 reps · 75s pausa`, cuePt: "Força firme para subir mais leve na areia.", progressionPt: "Suba para 8 reps ou +2 kg a cada 2 semanas" },
    { id: "bv_rot_ext", namePt: "Rotação externa de ombro com elástico", prescriptionPt: `${s}×12 reps · 45s pausa`, cuePt: "Cotovelo junto ao corpo, ombro encaixado.", progressionPt: "Aumente tensão do elástico gradualmente" },
    { id: "bv_plank_tap", namePt: "Prancha com toque no ombro", prescriptionPt: `${s}×10 toques · 45s pausa`, cuePt: "Tronco firme sem girar o quadril.", progressionPt: "Sem. 1: 10 toques → Sem. 3: 14 toques" },
  ];
}

function toLegacyBlocks(exercises: ProgressiveExerciseStep[]): string[] {
  return exercises.map((e) => `${e.namePt} (${e.prescriptionPt})`);
}

export interface LinkedRoutineExerciseInput {
  id: string;
  namePt: string;
  targetSets: number | null;
  targetReps: string | null;
  restSeconds: number | null;
  notes?: string | null;
}

function formatRoutinePrescription(ex: LinkedRoutineExerciseInput): string {
  const parts: string[] = [];
  if (ex.targetSets && ex.targetReps) parts.push(`${ex.targetSets}×${ex.targetReps}`);
  else if (ex.targetSets) parts.push(`${ex.targetSets} séries`);
  else if (ex.targetReps) parts.push(`${ex.targetReps} reps`);
  if (ex.restSeconds && ex.restSeconds > 0) parts.push(`${ex.restSeconds}s pausa`);
  return parts.length > 0 ? parts.join(" · ") : "Execução conforme ficha";
}

export function buildTodaySandPrescription(input: {
  sandSport: SandSportCode;
  phase: ChampionshipPhaseInfo;
  todayJsDay: number;
  ctDays: number[];
  physicalDays: number[];
  checkin: TodayCheckinInput | null;
  athleteLevel?: AthleteLevelCode;
  focus?: PlanFocusCode;
  sessionDurationMin?: SessionDurationOption;
  linkedRoutineTitle?: string | null;
  linkedRoutineExercises?: LinkedRoutineExerciseInput[];
}): TodaySandPrescription {
  const level: AthleteLevelCode = input.athleteLevel ?? "intermediario";
  const focus: PlanFocusCode = input.focus ?? "equilibrado";
  const durationPref = input.sessionDurationMin ?? (input.sandSport === "beach_volleyball" ? 35 : 30);
  const primaryPain = input.checkin ? findPrimaryPainRegion(input.checkin.painMap) : null;
  const stoppedOrSevere = input.checkin?.painImpact === "stopped" || primaryPain?.severity === 2;

  if (stoppedOrSevere) {
    const regionLabel = primaryPain ? PAIN_REGION_LABELS[primaryPain.region].toLowerCase() : "corpo";
    const exercises: ProgressiveExerciseStep[] = [
      { id: "rec_breath", namePt: "Respiração diafragmática deitado", prescriptionPt: "3 min", cuePt: "Inspira pelo nariz em 4s, solta devagar em 6s.", progressionPt: "Baixa tensão e ajuda a recuperar" },
      { id: "rec_hip_90", namePt: "Mobilidade de quadril 90/90", prescriptionPt: "2×8 trocas lentas", cuePt: "Gira os joelhos de um lado ao outro sem dor.", progressionPt: "Priorize fluidez e conforto" },
      { id: "rec_walk", namePt: "Caminhada leve", prescriptionPt: "10 min", cuePt: "Ritmo tranquilo só para soltar o corpo.", progressionPt: "Sem saltos nem carga hoje" },
    ];
    return {
      kind: "descanso", headlinePt: "Hoje pega leve", titlePt: "Mobilidade leve e descanso",
      subtitlePt: `Sugestão opcional: aliviar carga por incômodo em ${regionLabel}.`,
      durationMinutes: 15, exercises, blocks: toLegacyBlocks(exercises),
      adjustedByPain: true, adjustmentReasonPt: `Ajuste opcional sugerido para ${regionLabel}.`,
      professionalCareNotePt: "Dor que trava o treino pede avaliação de fisioterapeuta ou médico.",
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  if (input.phase.code === "campeonato" || input.phase.code === "vespera") {
    const isGameDay = input.phase.code === "campeonato";
    const exercises: ProgressiveExerciseStep[] = [
      { id: "act_ankle", namePt: "Mobilidade de tornozelo e quadril", prescriptionPt: "2×8 cada lado", cuePt: "Solte bem as articulações antes da quadra.", progressionPt: "Leve, sem cansar a perna" },
      { id: "act_shoulder", namePt: "Ativação de ombro com elástico", prescriptionPt: "2×10 reps", cuePt: "Acorda o manguito para o primeiro saque.", progressionPt: "Rápido e sem fadiga" },
      { id: "act_jump", namePt: "Saltos curtos de ativação", prescriptionPt: "2×3 saltos · 60s pausa", cuePt: "Sobe leve só para ligar a explosão.", progressionPt: "Pare bem descansado" },
    ];
    return {
      kind: "ativacao",
      headlinePt: isGameDay ? "Dia de campeonato. Bora voar" : "Véspera: corpo fresco ganha jogo",
      titlePt: isGameDay ? "Aquecimento rápido pré-quadra" : "Ativação leve e descanso",
      subtitlePt: isGameDay ? "Checklist pré-jogo para entrar solto e inteiro." : "Nada pesado hoje. Chegue inteiro amanhã.",
      durationMinutes: isGameDay ? 12 : 15, exercises, blocks: toLegacyBlocks(exercises),
      adjustedByPain: false, adjustmentReasonPt: null, professionalCareNotePt: null,
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  if (primaryPain) {
    const regionLabel = PAIN_REGION_LABELS[primaryPain.region].toLowerCase();
    const exercises = painExercisesForRegion(primaryPain.region);
    return {
      kind: "fisico", headlinePt: "Ritmo ajustado hoje", titlePt: `Adaptação opcional · protege ${regionLabel}`,
      subtitlePt: "Checklist leve para seguir ativo sem sobrecarregar.",
      durationMinutes: Math.min(25, durationPref), exercises, blocks: toLegacyBlocks(exercises),
      adjustedByPain: true, adjustmentReasonPt: `Ajuste opcional sugerido para ${regionLabel}.`,
      professionalCareNotePt: "Se o incômodo persistir por vários dias, procure um fisioterapeuta.",
      coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
    };
  }

  const avgScore = input.checkin ? (input.checkin.sleep + input.checkin.energy + input.checkin.body + input.checkin.focus) / 4 : 3.5;
  const headlinePt = avgScore <= 2.4 ? "Hoje pega leve" : avgScore >= 4.0 ? "Bora voar hoje" : "Ritmo bom hoje";
  const hasLinkedExercises = Boolean(input.linkedRoutineExercises && input.linkedRoutineExercises.length > 0);
  const exercises: ProgressiveExerciseStep[] = hasLinkedExercises
    ? (input.linkedRoutineExercises ?? []).map((ex) => ({
        id: `ficha_${ex.id}`,
        namePt: ex.namePt,
        prescriptionPt: formatRoutinePrescription(ex),
        cuePt: ex.notes?.trim() || "Exercício da sua ficha vinculada ao plano.",
        progressionPt: `Fase ${input.phase.labelPt}: ${input.phase.focusPt}`,
      }))
    : exercisesForFocus(focus, input.sandSport, level);
  const titlePt = input.linkedRoutineTitle
    ? input.linkedRoutineTitle
    : input.phase.code === "afinar"
      ? "Hora de afinar · checklist rápido"
      : input.phase.code === "potencia"
        ? "Potência e explosão · checklist"
        : "Base de força e salto · checklist";

  return {
    kind: "fisico", headlinePt, titlePt,
    subtitlePt: input.linkedRoutineTitle ? `Ficha vinculada ao seu plano · ${input.phase.labelPt}` : "Marque cada exercício feito para avançar no plano.",
    durationMinutes: input.phase.code === "afinar" ? Math.min(25, durationPref) : durationPref,
    exercises, blocks: toLegacyBlocks(exercises),
    adjustedByPain: false, adjustmentReasonPt: null, professionalCareNotePt: null,
    coachReviewDisclaimer: COACH_REVIEW_DISCLAIMER,
  };
}
