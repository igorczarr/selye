"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Activity,
  Bell,
  Check,
  Download,
  Lock,
  Moon,
  Sun,
  Monitor,
  Trophy,
} from "lucide-react";
import {
  getAccountSettingsSnapshot,
  updateAccountSettingsAction,
} from "@/actions/areia-settings";
import { exportUserData } from "@/actions/profile";
import { SAND_SPORT_LABELS, type SandSportCode } from "@/core/areia/types";
import type { PrivatePainHistoryItem } from "@/actions/areia-types";
import { MobileAccessCard } from "@/components/profile/mobile-access-card";
import { PushNotificationsCard } from "@/components/profile/push-notifications-card";

type ThemeChoice = "light" | "dark" | "system";

const QUIET_PRESETS = [
  { id: "22-7", label: "22h–07h", start: 22, end: 7 },
  { id: "23-7", label: "23h–07h", start: 23, end: 7 },
  { id: "21-6", label: "21h–06h", start: 21, end: 6 },
  { id: "off", label: "Desligado", start: 7, end: 7 },
] as const;

const REMINDER_HOURS = [7, 8, 12, 18] as const;

function ToggleRow({
  title,
  description,
  checked,
  onToggle,
}: {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-line last:border-b-0">
      <div className="min-w-0">
        <p className="text-xs font-bold text-foreground">{title}</p>
        <p className="text-[11px] text-muted leading-snug mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={checked}
        className={`h-8 px-3.5 rounded-full text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
          checked ? "bg-lima text-grafite" : "border border-line bg-background text-muted"
        }`}
      >
        {checked ? "Ligado" : "Desligado"}
      </button>
    </div>
  );
}

export function AccountSettingsPanel() {
  const [loading, setLoading] = useState(true);
  const [isPending, startTransition] = useTransition();
  const [savedBadge, setSavedBadge] = useState(false);

  const [themeChoice, setThemeChoice] = useState<ThemeChoice>("system");
  const [sandSports, setSandSports] = useState<SandSportCode[]>(["beach_volleyball"]);
  const [weeklyGoalDays, setWeeklyGoalDays] = useState(3);
  const [duplaPush, setDuplaPush] = useState(true);
  const [championshipPush, setChampionshipPush] = useState(true);
  const [ctPush, setCtPush] = useState(true);
  const [isPrivate, setIsPrivate] = useState(false);
  const [quietStart, setQuietStart] = useState(22);
  const [quietEnd, setQuietEnd] = useState(7);
  const [reminderHour, setReminderHour] = useState(8);
  const [physicalHistory, setPhysicalHistory] = useState<PrivatePainHistoryItem[]>([]);

  const flashSaved = () => {
    setSavedBadge(true);
    setTimeout(() => setSavedBadge(false), 1800);
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("selye-theme");
      if (stored === "dark" || stored === "light") setThemeChoice(stored);
      else setThemeChoice("system");
    } catch {
      setThemeChoice("system");
    }

    let active = true;
    Promise.all([
      getAccountSettingsSnapshot(),
      fetch("/api/push/subscribe", { signal: AbortSignal.timeout(10000) })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ])
      .then(([snap, push]) => {
        if (!active) return;
        setSandSports(snap.sandSports);
        setWeeklyGoalDays(snap.weeklyGoalDays);
        setDuplaPush(snap.duplaNotificationsEnabled);
        setChampionshipPush(snap.championshipRemindersEnabled);
        setCtPush(snap.ctNoticesEnabled);
        setIsPrivate(snap.isProfilePrivate);
        setPhysicalHistory(snap.physicalHistory);
        if (push && typeof push.quietStartHour === "number") {
          setQuietStart(push.quietStartHour);
          setQuietEnd(push.quietEndHour);
          setReminderHour(typeof push.reminderHour === "number" ? push.reminderHour : 8);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const applyTheme = (choice: ThemeChoice) => {
    setThemeChoice(choice);
    const root = document.documentElement;
    if (choice === "dark") {
      root.setAttribute("data-theme", "dark");
    } else if (choice === "light") {
      root.removeAttribute("data-theme");
    } else {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (prefersDark) root.setAttribute("data-theme", "dark");
      else root.removeAttribute("data-theme");
    }
    try {
      if (choice === "system") localStorage.removeItem("selye-theme");
      else localStorage.setItem("selye-theme", choice);
    } catch (err: unknown) {
      document.documentElement.dataset.themeStorage =
        err instanceof Error ? "unavailable" : "error";
    }
    flashSaved();
  };

  const persistSetting = (payload: Parameters<typeof updateAccountSettingsAction>[0]) => {
    startTransition(async () => {
      await updateAccountSettingsAction(payload);
      flashSaved();
    });
  };

  const toggleSport = (code: SandSportCode) => {
    const exists = sandSports.includes(code);
    if (exists && sandSports.length === 1) return;
    const next = exists ? sandSports.filter((s) => s !== code) : [...sandSports, code];
    setSandSports(next);
    persistSetting({ sandSports: next });
  };

  const patchPushHours = async (patch: { quietStartHour?: number; quietEndHour?: number; reminderHour?: number }) => {
    await fetch("/api/push/subscribe", {
      method: "PATCH",
      signal: AbortSignal.timeout(10000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).catch((err: unknown) => {
      return err instanceof Error ? err.message : "patch_skipped";
    });
    flashSaved();
  };

  const handleExport = async () => {
    const exported = await exportUserData();
    const blob = new Blob([JSON.stringify(exported, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `selye-dados-${new Date().toISOString().split("T")[0]}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-3 py-2">
        <div className="skeleton h-16 w-full rounded-2xl" />
        <div className="skeleton h-28 w-full rounded-2xl" />
        <div className="skeleton h-28 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 py-1 text-foreground">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-foreground">Ajustes do Selye</h2>
          <p className="text-xs text-muted mt-0.5">
            Tudo da sua conta, esportes, metas, push e privacidade em um só lugar.
          </p>
        </div>
        {savedBadge && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-lima text-grafite text-[10px] font-bold shrink-0">
            <Check size={11} strokeWidth={3} />
            Salvo
          </span>
        )}
      </div>

      {/* 1. Aparência */}
      <section className="rounded-2xl border border-line bg-surface p-4 flex flex-col gap-2.5">
        <span className="text-xs font-bold text-foreground">Aparência</span>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: "light", label: "Claro", icon: Sun },
              { id: "dark", label: "Escuro", icon: Moon },
              { id: "system", label: "Sistema", icon: Monitor },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const active = themeChoice === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => applyTheme(opt.id)}
                className={`min-h-[40px] rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  active ? "bg-lima text-grafite border-lima" : "bg-background border-line text-foreground"
                }`}
              >
                <Icon size={13} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Esportes (interno) */}
      <section className="rounded-2xl border border-line bg-surface p-4 flex flex-col gap-2.5">
        <div>
          <span className="text-xs font-bold text-foreground">Esportes</span>
          <p className="text-[11px] text-muted mt-0.5">
            Selecione um ou os dois. Fica salvo só aqui para não poluir as outras telas.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(["footvolley", "beach_volleyball"] as const).map((code) => {
            const active = sandSports.includes(code);
            return (
              <button
                key={code}
                type="button"
                disabled={isPending}
                onClick={() => toggleSport(code)}
                className={`min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                  active ? "bg-lima text-grafite border-lima" : "bg-background border-line text-foreground"
                }`}
              >
                {SAND_SPORT_LABELS[code]}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Meta semanal de constância */}
      <section className="rounded-2xl border border-line bg-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-center gap-1.5">
          <Trophy size={14} className="text-accent-text" />
          <span className="text-xs font-bold text-foreground">Meta semanal de dias ativos</span>
        </div>
        <p className="text-[11px] text-muted">
          Define quantos dias por semana mantêm sua sequência semanal viva.
        </p>
        <div className="grid grid-cols-6 gap-1.5">
          {[2, 3, 4, 5, 6, 7].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setWeeklyGoalDays(d);
                persistSetting({ weeklyGoalDays: d });
              }}
              className={`min-h-[38px] rounded-xl border t-data text-xs font-bold cursor-pointer ${
                weeklyGoalDays === d
                  ? "bg-foreground text-background border-foreground"
                  : "bg-background border-line text-muted"
              }`}
            >
              {d}x
            </button>
          ))}
        </div>
      </section>

      {/* 4. Notificações Push (zero e-mail) */}
      <section className="rounded-2xl border border-line bg-surface p-4 flex flex-col gap-2">
        <div className="flex items-center gap-1.5 pb-1">
          <Bell size={14} className="text-accent-text" />
          <span className="text-xs font-bold text-foreground">Notificações (apenas Push)</span>
        </div>

        <ToggleRow
          title="Toques da dupla e amigos"
          description="Receber convites, respostas e marcações de jogos."
          checked={duplaPush}
          onToggle={() => {
            const next = !duplaPush;
            setDuplaPush(next);
            persistSetting({ duplaNotificationsEnabled: next });
          }}
        />
        <ToggleRow
          title="Marcos do campeonato e treino"
          description="Lembrete leve, no máximo 1 automático por dia."
          checked={championshipPush}
          onToggle={() => {
            const next = !championshipPush;
            setChampionshipPush(next);
            persistSetting({ championshipRemindersEnabled: next });
          }}
        />
        <ToggleRow
          title="Avisos do professor do CT"
          description="Somente avisos oficiais publicados no Mural."
          checked={ctPush}
          onToggle={() => {
            const next = !ctPush;
            setCtPush(next);
            persistSetting({ ctNoticesEnabled: next });
          }}
        />

        <div className="pt-2 flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-muted">Horário silencioso</span>
          <div className="grid grid-cols-4 gap-1.5">
            {QUIET_PRESETS.map((p) => {
              const active = quietStart === p.start && quietEnd === p.end;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setQuietStart(p.start);
                    setQuietEnd(p.end);
                    void patchPushHours({ quietStartHour: p.start, quietEndHour: p.end });
                  }}
                  className={`min-h-[34px] rounded-lg border text-[10px] font-bold t-data cursor-pointer ${
                    active ? "bg-lima text-grafite border-lima" : "bg-background border-line text-muted"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-1 flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-muted">Horário preferido do lembrete</span>
          <div className="grid grid-cols-4 gap-1.5">
            {REMINDER_HOURS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => {
                  setReminderHour(h);
                  void patchPushHours({ reminderHour: h });
                }}
                className={`min-h-[34px] rounded-lg border text-[11px] font-bold t-data cursor-pointer ${
                  reminderHour === h ? "bg-foreground text-background border-foreground" : "bg-background border-line text-muted"
                }`}
              >
                {String(h).padStart(2, "0")}h
              </button>
            ))}
          </div>
        </div>
      </section>

      <PushNotificationsCard />

      {/* 5. Privacidade e Rede */}
      <section className="rounded-2xl border border-line bg-surface p-4 flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <Lock size={14} className="text-accent-text" />
          <span className="text-xs font-bold text-foreground">Privacidade e rede</span>
        </div>
        <ToggleRow
          title="Aparecer na busca de amigos"
          description="Permite que amigos te encontrem pelo @ e marquem jogos com você."
          checked={!isPrivate}
          onToggle={() => {
            const nextPrivate = !isPrivate;
            setIsPrivate(nextPrivate);
            persistSetting({ isProfilePrivate: nextPrivate });
          }}
        />
      </section>

      {/* 6. Biometria */}
      <MobileAccessCard />

      {/* 7. Histórico físico */}
      <section className="rounded-2xl border border-line bg-surface p-4 flex flex-col gap-2">
        <h3 className="text-sm font-bold text-foreground inline-flex items-center gap-1.5">
          <Activity size={14} className="text-accent-text" />
          <span>Histórico físico</span>
        </h3>
        <p className="text-[11px] text-muted">
          Registros visíveis só para você levar ao preparador ou fisioterapeuta. Não é diagnóstico médico.
        </p>
        {physicalHistory.length === 0 ? (
          <p className="text-xs text-muted pt-1">Nenhum registro recente.</p>
        ) : (
          physicalHistory.map((item, idx) => (
            <div key={`${item.dateStr}-${idx}`} className="flex flex-col gap-0.5 text-xs py-1.5 border-b border-line last:border-b-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{item.regionsPt.join(", ")}</span>
                <span className="text-muted shrink-0">{item.impactPt} · {item.dateStr}</span>
              </div>
              {item.note && <span className="text-muted">{item.note}</span>}
            </div>
          ))
        )}
      </section>

      {/* 8. Portabilidade LGPD */}
      <button
        type="button"
        onClick={handleExport}
        className="btn btn-ghost h-11 rounded-full border border-line text-xs font-semibold inline-flex items-center justify-center gap-2"
      >
        <Download size={14} />
        <span>Exportar meus dados (LGPD)</span>
      </button>
    </div>
  );
}
