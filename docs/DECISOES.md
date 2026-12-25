# Decisões técnicas 0.2.0

1. Netlify Functions + Netlify Blobs para reduzir infraestrutura e eliminar dependência de disco persistente local em produção.
2. Store Blobs site-wide para que cache OAuth sobreviva a novos deploys.
3. AES-256-GCM para confidencialidade e integridade do cache MSAL.
4. Um endpoint MCP stateless e protegido por Bearer token; sem estado de sessão em memória.
5. OAuth Authorization Code para conta Microsoft Personal.
6. Acesso Graph delegado `Files.ReadWrite`; sem senha Microsoft no servidor.
7. Confirmação explícita em substituição, movimentação, exclusão e restauração.
8. Não criar `mcp.json` com URL fictícia: o endpoint só pode ser declarado após deploy e verificação.
