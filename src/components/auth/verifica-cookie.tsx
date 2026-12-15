"use client";

import { useEffect, useState } from "react";

import { Aviso } from "@/components/ui/feedback";

/**
 * Descobre se o navegador aceita cookies aqui e, se não aceita, diz o que
 * fazer — em vez de deixar a pessoa clicando no mesmo botão sem entender.
 */
export function VerificaCookie() {
  const [situacao, setSituacao] = useState<"verificando" | "ok" | "bloqueado">(
    "verificando",
  );

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        await fetch("/api/auth/ping", { cache: "no-store" });
        const resposta = await fetch("/api/auth/ping?verificar=1", {
          cache: "no-store",
        });
        const dados = (await resposta.json()) as { cookieRecebido?: boolean };
        if (!vivo) return;
        setSituacao(dados.cookieRecebido ? "ok" : "bloqueado");
      } catch {
        if (vivo) setSituacao("ok");
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);

  if (situacao !== "bloqueado") return null;

  return (
    <Aviso tom="alerta" titulo="Seu navegador está bloqueando cookies aqui">
      Este sistema abre dentro de uma janela incorporada, e alguns navegadores
      recusam cookies nesse formato. Para entrar, abra o painel em uma nova aba
      (botão direito sobre o link → “Abrir em nova aba”) ou allow cookies para
      este site. Depois volte e toque no seu nome.
    </Aviso>
  );
}
