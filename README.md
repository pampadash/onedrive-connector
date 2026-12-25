# OneDrive Connector

Servidor MCP privado para **OneDrive Personal**, com Microsoft Graph e OAuth 2.0 delegado. Arquitetura 0.2.0: Netlify Functions + Netlify Blobs.

**Estado:** código adaptado para implantação no Netlify; ainda não publicado nem conectado ao ChatGPT. A implantação depende de acesso autenticado à conta Netlify e de credenciais criadas no Microsoft Entra.

## Arquitetura

- `POST /mcp`: MCP remoto stateless via `WebStandardStreamableHTTPServerTransport`, protegido por Bearer token e rate limit do Netlify.
- `GET /auth/login`: início OAuth protegido por HTTP Basic administrativo.
- `GET /auth/callback`: callback OAuth Microsoft.
- `GET /health`: verificação simples de disponibilidade.
- Netlify Blobs (store `onedrive-connector-private`): cache MSAL cifrado AES-256-GCM e estados OAuth temporários. Leituras do cache solicitam consistência forte.
- Em execução local, `src/storage.ts` usa arquivo `.data/msal-cache.enc` para facilitar desenvolvimento.

## Ferramentas MCP

`search_files`, `list_folder`, `read_file`, `create_folder`, `upload_file`, `update_file`, `move_item`, `delete_item`, `get_versions`, `restore_version`.

`update_file`, `move_item`, `delete_item` e `restore_version` exigem `confirm: true`. Atualização verifica o eTag antes de gravar, mas o endpoint de conteúdo do Graph não documenta `If-Match`; portanto permanece uma pequena janela de concorrência.

## Limites e ressalvas

- Upload/leitura: 10 MiB por padrão; texto retornado até 200 KB; binários em base64.
- `list_folder` retorna até 100 itens da primeira página.
- OAuth usa uma conta pessoal Microsoft por instalação.
- O cache é criptografado, mas Netlify Blobs é armazenamento chave/valor, não banco transacional. O fluxo de estado OAuth remove o estado após leitura; callbacks concorrentes devem ser considerados uma limitação residual.
- Rate limit de MCP configurado em 90 solicitações por IP por minuto; pode exigir ajuste após teste de uso real.
- Netlify Functions e Blobs têm limites e comportamento de plano; monitorar créditos e execução. O plano Free não é uma garantia de capacidade ilimitada.
- A resposta de `GET /mcp` é recusada com 405: o endpoint foi desenhado para requisições POST stateless e não depende de conexão SSE persistente.

## Configuração no Netlify

1. Crie um site/projeto Netlify a partir deste repositório ou envie o diretório pelo fluxo autenticado do Netlify.
2. Configure as variáveis secretas listadas em `.env.example` nas variáveis de ambiente do site. Não as adicione ao repositório.
3. No Microsoft Entra, registre um aplicativo com suporte a **Personal Microsoft accounts only**, adicione plataforma Web e o redirect URI exato `https://SEU-SITE.netlify.app/auth/callback`.
4. Adicione permissões delegadas `User.Read` e `Files.ReadWrite`. O escopo `offline_access` é solicitado no fluxo OAuth.
5. Preencha `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MCP_ACCESS_TOKEN`, `SETUP_USERNAME`, `SETUP_PASSWORD` e `TOKEN_CACHE_ENCRYPTION_KEY` diretamente nos secrets do Netlify.
6. Faça deploy. Abra `/auth/login` no navegador; autentique com as credenciais Basic de setup e depois entre na conta Microsoft pessoal para conceder consentimento.
7. Verifique `/health` e teste `/mcp` com MCP Inspector, usando Bearer token e cabeçalho `Accept: application/json, text/event-stream`.

Geração de segredos (Node.js):

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Use um primeiro resultado para `MCP_ACCESS_TOKEN`, outro segredo independente para `SETUP_PASSWORD`, e o resultado hexadecimal para `TOKEN_CACHE_ENCRYPTION_KEY`.

## Desenvolvimento local

```powershell
Copy-Item .env.example .env
# Preencha .env com credenciais de teste e URLs localhost compatíveis com o registro Microsoft.
npm install
npm run dev
```

`netlify dev` executa as funções localmente. O armazenamento local de desenvolvimento usa arquivo; o Netlify Blobs real só deve ser validado em deploy de teste.

## Verificação antes de uso real

- Build TypeScript e testes automatizados.
- Deploy de teste no Netlify e persistência do cache após novo deploy.
- OAuth completo e renovação silenciosa do token Microsoft.
- MCP `initialize`, `tools/list` e `tools/call`.
- Leitura e escrita controladas em uma pasta de teste do OneDrive.
- Confirmação de que tokens, cache e dados sensíveis não aparecem nos logs.

Nenhuma operação no OneDrive é realizada automaticamente pela instalação.
