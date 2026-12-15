import { criarUsuario } from "@/lib/actions/usuarios";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Select } from "@/components/ui/form";

type Opcao = { id: string; nome: string };

export function NovoUsuarioDialog({
  unidades,
  unidadeFixa,
  podeCriarAdminRede,
  variante = "primary",
  rotulo = "Convidar usuário",
}: {
  unidades: Opcao[];
  unidadeFixa: string | null;
  podeCriarAdminRede: boolean;
  variante?: "primary" | "secondary";
  rotulo?: string;
}) {
  return (
    <FormDialog
      acao={criarUsuario}
      rotuloBotao={rotulo}
      titulo="Convidar usuário"
      descricao="Crie o acesso e copie o link para a pessoa definir a própria senha."
      manterAbertoNoSucesso
      variant={variante}
      rotuloSubmit="Enviar convite"
      largura="max-w-xl"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome" htmlFor="nome" className="sm:col-span-2">
          <Input id="nome" name="nome" required placeholder="Ex.: Ana Souza" />
        </Field>

        <Field label="E-mail de acesso" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            required
            placeholder="ana.souza@vitaliacare.com.br"
          />
        </Field>

        <Field label="Telefone" htmlFor="telefone">
          <Input id="telefone" name="telefone" type="tel" placeholder="(11) 90000-0000" />
        </Field>

        <Field label="Perfil" htmlFor="perfil" className="sm:col-span-2">
          <Select id="perfil" name="perfil" required defaultValue="recepcao">
            <option value="recepcao">Recepção — agenda e pacientes da unidade</option>
            <option value="gestor_unidade">Gestor da unidade — indicadores e equipe</option>
            <option value="medico">Profissional — própria agenda</option>
            {podeCriarAdminRede ? (
              <option value="admin_rede">Administrador da rede — todas as unidades</option>
            ) : null}
          </Select>
        </Field>

        <Field
          label="Especialidade (para profissionais)"
          htmlFor="especialidade"
          className="sm:col-span-2"
        >
          <Input
            id="especialidade"
            name="especialidade"
            placeholder="Ex.: Clínico geral"
          />
        </Field>

        {unidadeFixa ? (
          <input type="hidden" name="unidadeId" value={unidadeFixa} />
        ) : (
          <Field label="Unidade" htmlFor="unidadeId" className="sm:col-span-2">
            <Select id="unidadeId" name="unidadeId" required defaultValue="">
              <option value="" disabled>
                Escolha a unidade
              </option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
    </FormDialog>
  );
}
