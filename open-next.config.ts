import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Cache incremental (ISR) não configurado por enquanto: o app é todo dinâmico
// (sessão por request) — o aviso do migrate é inofensivo. Se um dia precisar,
// ver https://opennext.js.org/cloudflare/caching (exige binding R2/KV/DO).
export default defineCloudflareConfig({});
