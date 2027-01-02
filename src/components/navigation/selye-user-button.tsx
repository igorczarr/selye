"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import { Bell, HeartPulse, Moon, SlidersHorizontal, Sun, TrendingUp, User, Users } from "lucide-react";
import { getCleanNotificationsFeed } from "@/actions/areia-notifications";
import { AccountSettingsPanel } from "@/components/areia/account-settings-panel";
import { AccountHabitsPanel } from "@/components/areia/account-habits-panel";
import { AccountNotificationsPanel } from "@/components/areia/account-notifications-panel";
import { AccountProgressPanel } from "@/components/areia/account-progress-panel";

export function SelyeUserButton({
  theme,
  onToggleTheme,
}: {
  theme?: "light" | "dark";
  onToggleTheme?: () => void;
}) {
  const router = useRouter();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      getCleanNotificationsFeed()
        .then((feed) => {
          if (active) setUnreadCount(feed.unreadCount);
        })
        .catch((err: unknown) => {
          if (active && err instanceof Error) setUnreadCount(0);
        });
    };

    refresh();
    window.addEventListener("selye:notifications-updated", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("selye:notifications-updated", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  return (
    <div className="relative inline-flex items-center">
      <UserButton
        appearance={{
          elements: {
            userButtonAvatarBox: "w-9 h-9 rounded-full border border-line shadow-sm",
            userButtonPopoverFooter: "hidden",
          },
        }}
      >
        <UserButton.UserProfilePage
          label="Notificações"
          labelIcon={<Bell size={14} />}
          url="notificacoes"
        >
          <AccountNotificationsPanel />
        </UserButton.UserProfilePage>

        <UserButton.UserProfilePage
          label="Ajustes"
          labelIcon={<SlidersHorizontal size={14} />}
          url="ajustes"
        >
          <AccountSettingsPanel />
        </UserButton.UserProfilePage>

        <UserButton.UserProfilePage
          label="Progresso"
          labelIcon={<TrendingUp size={14} />}
          url="progresso"
        >
          <AccountProgressPanel />
        </UserButton.UserProfilePage>

        <UserButton.UserProfilePage
          label="Hábitos"
          labelIcon={<HeartPulse size={14} />}
          url="habitos"
        >
          <AccountHabitsPanel />
        </UserButton.UserProfilePage>

        <UserButton.MenuItems>
          <UserButton.Action
            label="Meu perfil"
            labelIcon={<User size={14} className="text-accent-text" />}
            onClick={() => router.push("/perfil")}
          />
          <UserButton.Action
            label="Turma e amigos"
            labelIcon={<Users size={14} className="text-accent-text" />}
            onClick={() => router.push("/turma")}
          />
          {onToggleTheme && (
            <UserButton.Action
              label={theme === "dark" ? "Tema claro" : "Tema escuro"}
              labelIcon={theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
              onClick={onToggleTheme}
            />
          )}
        </UserButton.MenuItems>
      </UserButton>

      {unreadCount > 0 && (
        <span
          aria-label={`${unreadCount} notificações não lidas`}
          title={`${unreadCount} aviso(s) novo(s) — abra sua conta para ver`}
          className="pointer-events-none absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-lima ring-2 ring-background z-10"
        />
      )}
    </div>
  );
}
