import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Headers de segurança básicos (P0-5/§4 do relatório). X-Frame-Options e
  // CSP (frame-ancestors) ficam de fora DE PROPÓSITO: o preview roda em
  // iframe de outro domínio — ver docs/deploy/PRODUCAO.md (decisão de deploy).
  async headers() {
    return [
      {
        source: "/:caminho*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  // O Playwright MCP grava os console logs DENTRO do projeto
  // (.playwright-mcp/console-*.log, cresce a cada log do browser). O watcher
  // do webpack não os ignora → cada append invalida o build → "[Fast Refresh]
  // rebuilding" em loop (~2/s) → o dev overlay refresca o router (_rsc) → a
  // árvore re-renderiza → menus/dropdowns morrem (sintoma "P0-2"). Quebra o
  // ciclo ignorando a pasta (e qualquer *.log) no watcher. Apenas dev.
  webpack: (config, { dev }) => {
    if (dev) {
      // O default do Next é um RegExp (node_modules/.git/.next) e o schema do
      // webpack NÃO aceita RegExp dentro do array de `ignored` — por isso o
      // default é reproduzido aqui como globs (mesma semântica).
      config.watchOptions = {
        ...config.watchOptions,
        ignored: [
          "**/node_modules/**",
          "**/.git/**",
          "**/.next/**",
          "**/.playwright-mcp/**",
          "**/*.log",
        ],
      };
    }
    return config;
  },
  experimental: {
    agentUpgrade: "security",
    // Anexos do prontuário até 10 MB (spec §2) + folga para o overhead do
    // multipart/form-data. Default das server actions é 1 MB — ver docs
    // locais: node_modules/next/dist/docs/…/serverActions.md#bodysizelimit.
    serverActions: {
      bodySizeLimit: "12mb",
    },
    // O middleware/proxy do Next 16 corta o body da requisição em 10 MB
    // (log: "Request body exceeded 10MB … middlewareClientMaxBodySize") —
    // sem esta chave, arquivos >10 MB falham genérico antes de chegar à
    // validação amigável da action. Mesma folga do bodySizeLimit.
    middlewareClientMaxBodySize: "12mb",
  },
};

export default nextConfig;
