# SDD ledger — plan: docs/superpowers/plans/2026-11-29-ux-polish-ficha-paciente.md

Ambiente: NÃO é repositório Git — ledger manual (ruling da Fase 1). Gates por task:
npm run typecheck → npm run lint → navegação Playwright/SQL. Lint: 2 pré-existentes.

Ruling: spec = plano de polimento aprovado em CHAT (sem arquivo de spec — caminho bounded
do brainstorming). Achados A1–A3 (P0), B1–B5 (P1), C1–C5 (P2) descritos no plano; auditoria
com screenshots (audit-ficha-desktop-full.png, audit-ficha-mobile-full.png) na raiz do repo.

Ruling: dev server do C: na porta 3000 (owner conferido); disco C: ~98,5% cheio — vigiar ENOSPC.

Pre-flight (interfaces entre tasks):
- Task 1 → 2: consultaAtendivelHoje(sessao, pacienteId) → { id } | null ✓
- Task 2 → 3: SecaoProntuario perde o FichaClinicaCard (página passa a renderizá-lo); AnotacaoCard ganha podeAnotar ✓
- Task 4 → 5: EstadoVazio({ compacto?: boolean }) ✓
Nenhum conflito de interface encontrado.

Task 0: complete (tests: n/a — criação do ledger)
Task 1: complete (tests: typecheck PASS; consultaAtendivelHoje em data/prontuario.ts — escopo rede+paciente+profissional, janela do dia, status agendado/confirmado)
Task 2: complete (tests: typecheck PASS; lint só os 2 pré-existentes; página reordenada — FichaClinicaCard na posição 2 (sai da SecaoProntuario), card de contatos só para quem tem ver_contato, CPF na descrição do header para médico, badge convênio → descrição, ação primária "Iniciar atendimento" condicional, statusAgendamentoRotulo nas futuras, rodapé sem "Buscar outro paciente")
Task 3: complete (tests: typecheck PASS; lint só os 2 pré-existentes; AnotacaoCard reescrito — data relativa (tituloDoDia), badge "N versões", ações no header (Editar ml-auto + Ver consulta), correção contextual com NovaAnotacaoDialog(consultaId), grid sm:2/lg:3; secao-prontuario passa podeAnotar)
Task 4: complete (tests: typecheck PASS; lint só os 2 pré-existentes; EstadoVazio compacto + aplicado em anexos/documentos; chips rounded-full na ficha clínica)
Task 5: complete (tests: typecheck PASS; lint só os 2 pré-existentes; rows de consultas/histórico/documentos responsivas — coluna sm:w-32/28 com wrap no mobile, badges shrink-0, título de documento wrapa no mobile/trunca no desktop)
Task 6: complete (tests: typecheck PASS; lint só os 2 pré-existentes; suíte navegacional → médico: ordem nova (ficha 1º card), header CPF sem badge, Iniciar atendimento aparece p/ consulta de hoje (SQL fixture + clique → /atendimento ✓, fixture descartada), contatos ausente; gestor: contatos completos + ficha clínica em leitura sem escrita; Ana: sem seções clínicas + card bloqueado; mobile ok (screenshot); regressão: edição de anotação → v1 snapshot no SQL ✓). Ruling (execução): regex de refs do Playwright quebra com atributo [active] entre label e ref — usar .*? em vez de [^\[]*.

Task 7 (iteração do parceiro + revisão final):
Final: fixed "Ver consulta/correção renderizam para anotação de OUTRO médico" (Important I1 do review) — link e dialog gateados por `podeEditar` (podeAnotar + autorId === sessao.id); anotação alheia mantém só o texto informativo "Janela de 24h encerrada." typecheck PASS, lint 2 pré-existentes, navegado ✓ (screenshot audit-ficha-desktop-final.png).
Ruling: pedido do parceiro em chat — botões dos headers da ficha alinhados à direita no topo com ícone. Implementado: FormDialog ganha prop `icone?: ReactNode`; Pencil no Editar (ficha/anotação), Plus na Nova anotação/correção, Paperclip no Anexar, Pill na Receita, ClipboardCheck no Atestado (todos conferidos no lucide instalado); wrappers `ml-auto` nos 4 CardHeaders. Verificado navegado (screenshot final). — custo se errado: nenhum funcional; ícones são apresentação.
Final: minor (deferred): M1 — ternário morto no badge de versões (totalVersoes ≥ 2 sempre) — veio do snippet do próprio plano.
Final: minor (deferred): M2 — anotação avulsa fora da janela é dead-end sem ação (conforme spec: correção só existe vinculada a consulta).
Final: minor (deferred): M3 — médico perdeu a data de nascimento exata (só idade no header); decisão do parceiro se devolve como entrada na descrição.
Final: fixed M3 (decisão do parceiro: "resolva m3") — dataCompleta() em format.ts (dia/mês/ANO, formato que não existia no repo) + nascimento na descrição do header para TODOS os perfis ("48 anos · nasc. 12/04/1978"), T12:00:00Z e guard de null. Verificado navegado ✓.
Final: minor (deferred): M4 — rows de ANEXOS sem tratamento mobile (única lista remanescente; lista vazia no screenshot).
Final: minor (deferred): M5 — N+1 versoesDasAnotacoes + podeVerProntuarioPaciente ~5×/render (pré-existente, não é regressão).
Final: minor (deferred): M6 — mascaraCpf(null) → "CPF —" no header para paciente sem CPF.
Final: fixed (iteração do parceiro): "Abrir" em Receitas e atestados abre em NOVA ABA — Link → <a target="_blank" rel="noopener noreferrer"> (mesmo padrão dos Anexos); import Link removido. Verificado no DOM: 3 links com target/rel corretos ✓.
Final: fixed (iteração do parceiro): FONTE PADRÃO GEIST — next/font/google (Geist + Geist_Mono, subsets latin, display swap) no layout raiz com variáveis --font-geist-sans/mono no <html>; @theme inline no globals.css mapeia --font-sans/--font-mono; body ganha font-sans. Verificado: computed font-family de body e h1 = "Geist, Geist Fallback" ✓ (download do Google OK — se a rede falhar num ambiente sem internet, trocar pelo pacote `geist`, que embute os arquivos). Screenshot: audit-ficha-desktop-geist.png.
Final: minor (deferred): C4 tratado como excluído pelo spec aprovado (nenhum task o referenciava — confiado pela revisão).
UX-POLISH FINALIZADA (verdict do revisor: Ready with fixes → I1 corrigido; minors em ledger). UX-POLISH COMPLETA.
