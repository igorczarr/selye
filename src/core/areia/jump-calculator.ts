const GRAVITY_M_S2 = 9.81;
const MIN_FLIGHT_SECONDS = 0.22;
const MAX_FLIGHT_SECONDS = 1.05;

export function calculateJumpHeightFromFlightTime(flightTimeSeconds: number): number {
  if (!Number.isFinite(flightTimeSeconds) || flightTimeSeconds <= 0) return 0;
  const heightMeters = (GRAVITY_M_S2 * flightTimeSeconds * flightTimeSeconds) / 8;
  return Math.round(heightMeters * 1000) / 10;
}

export type JumpMarkerEvaluation =
  | {
      ok: true;
      flightTimeSeconds: number;
      flightTimeMs: number;
      heightCm: number;
    }
  | {
      ok: false;
      errorPt: string;
    };

export function evaluateJumpVideoMarkers(
  takeoffSec: number,
  landingSec: number
): JumpMarkerEvaluation {
  if (!Number.isFinite(takeoffSec) || !Number.isFinite(landingSec)) {
    return {
      ok: false,
      errorPt: "Marque os dois instantes do vídeo antes de calcular.",
    };
  }

  const flightTimeSeconds = landingSec - takeoffSec;
  if (flightTimeSeconds <= 0) {
    return {
      ok: false,
      errorPt: "O pouso precisa ser depois da saída do chão.",
    };
  }

  if (flightTimeSeconds < MIN_FLIGHT_SECONDS) {
    return {
      ok: false,
      errorPt: "Tempo curto demais. Marque exatamente o último toque ao sair e o primeiro ao tocar a areia.",
    };
  }

  if (flightTimeSeconds > MAX_FLIGHT_SECONDS) {
    return {
      ok: false,
      errorPt: "Tempo alto demais para um salto. Confira se não pulou algum quadro no vídeo.",
    };
  }

  return {
    ok: true,
    flightTimeSeconds,
    flightTimeMs: Math.round(flightTimeSeconds * 1000),
    heightCm: calculateJumpHeightFromFlightTime(flightTimeSeconds),
  };
}

export interface JumpMeasurementSample {
  valueNumeric: number;
  measuredAt: string | Date;
}

export interface JumpEvolutionSummary {
  count: number;
  bestCm: number | null;
  latestCm: number | null;
  deltaCm: number | null;
}

export function summarizeJumpEvolution(
  measurements: readonly JumpMeasurementSample[]
): JumpEvolutionSummary {
  const valid = measurements
    .filter((m) => Number.isFinite(m.valueNumeric) && m.valueNumeric > 0)
    .map((m) => ({
      value: Math.round(m.valueNumeric * 10) / 10,
      time: new Date(m.measuredAt).getTime(),
    }))
    .sort((a, b) => a.time - b.time);

  if (valid.length === 0) {
    return { count: 0, bestCm: null, latestCm: null, deltaCm: null };
  }

  const bestCm = valid.reduce((max, item) => (item.value > max ? item.value : max), valid[0].value);
  const firstCm = valid[0].value;
  const latestCm = valid[valid.length - 1].value;
  const deltaCm = valid.length >= 2 ? Math.round((latestCm - firstCm) * 10) / 10 : null;

  return {
    count: valid.length,
    bestCm,
    latestCm,
    deltaCm,
  };
}
