export interface NavItem {
  label: string;
  href: string;
  iconName: string;
  badge?: string | number;
}

export const MAIN_NAV_ITEMS: NavItem[] = [
  { label: "Hoje", href: "/", iconName: "Sun" },
  { label: "Plano", href: "/plano", iconName: "CalendarDays" },
  { label: "Turma", href: "/turma", iconName: "Users" },
  { label: "Eu", href: "/perfil", iconName: "User" },
];

export const SECONDARY_NAV_ITEMS: NavItem[] = [
  { label: "Painel do Coach", href: "/coach", iconName: "ShieldAlert" },
  { label: "Administração", href: "/admin", iconName: "Settings" },
];
