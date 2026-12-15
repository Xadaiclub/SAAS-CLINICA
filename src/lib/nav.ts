import {
  CalendarDays,
  ClipboardList,
  Home,
  Settings,
  Stethoscope,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import type { Acao } from "@/lib/permissions";

export type ItemMenu = {
  href: string;
  rotulo: string;
  acao: Acao;
  icone: LucideIcon;
  descricao: string;
};

/**
 * Menu único do produto. A sidebar filtra por `can(usuario, item.acao)`:
 * o item que o perfil não pode usar nem aparece.
 */
export const ITENS_MENU: ItemMenu[] = [
  {
    href: "/inicio",
    rotulo: "Início",
    acao: "inicio.ver",
    icone: Home,
    descricao: "Resumo do dia",
  },
  {
    href: "/agenda",
    rotulo: "Agenda",
    acao: "agenda.ver",
    icone: CalendarDays,
    descricao: "Consultas do dia e da semana",
  },
  {
    href: "/pacientes",
    rotulo: "Pacientes",
    acao: "pacientes.ver",
    icone: Users,
    descricao: "Cadastro e contatos",
  },
  {
    href: "/profissionais",
    rotulo: "Profissionais",
    acao: "profissionais.ver",
    icone: Stethoscope,
    descricao: "Equipe clínica",
  },
  {
    href: "/unidades",
    rotulo: "Unidades",
    acao: "unidades.ver",
    icone: ClipboardList,
    descricao: "Rede de clínicas",
  },
  {
    href: "/usuarios",
    rotulo: "Usuários e perfis",
    acao: "usuarios.ver",
    icone: UsersRound,
    descricao: "Acessos do time",
  },
  {
    href: "/configuracoes",
    rotulo: "Configurações",
    acao: "configuracoes.ver",
    icone: Settings,
    descricao: "Sua conta",
  },
];
