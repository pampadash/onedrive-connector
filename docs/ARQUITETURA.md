# Arquitetura 0.2.1

- Hospedagem: Netlify Functions.
- Transporte MCP: Streamable HTTP Web Standard, stateless, endpoint POST `/mcp`.
- Persistência: Netlify Blobs site-wide, store `onedrive-connector-private`.
- Cache MSAL: JSON serializado, criptografado AES-256-GCM antes de persistir.
- OAuth state: registro aleatório com expiração de 10 minutos e remoção após callback.
- Autenticação do MCP: Bearer token compartilhado e comparação em tempo constante.
- Administração OAuth: HTTP Basic com usuário e senha configurados como secrets.
- Microsoft: authority `consumers`, scopes `User.Read`, `Files.ReadWrite`, `offline_access`.
- Ferramentas: chamadas delegadas ao Microsoft Graph v1.0.
- Variáveis de ambiente: leitura por `Netlify.env.get()` em produção, com fallback para `process.env` no desenvolvimento local.
- Transferências: limite padrão de 4 MiB para respeitar o limite de 6 MB de payload buffered da Netlify após serialização JSON/base64.

O armazenamento Blobs é chave/valor, sem transações gerais. As leituras do cache pedem consistência forte; gravações concorrentes no mesmo objeto seguem política last-write-wins. Não tratar Blobs como banco relacional ou lock distribuído.
