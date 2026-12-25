# Implantação no Netlify Free

## 1. Criar projeto

- Crie um projeto/site Netlify usando o repositório Git que contém este código.
- Build command: `npm run build`.
- Publish directory: `public`.
- Functions directory: `netlify/functions` (já declarada em `netlify.toml`).
- Runtime Node: 20.

## 2. Registrar aplicativo Microsoft

No Microsoft Entra:

1. Registre um aplicativo com tipo de conta **Personal Microsoft accounts only**.
2. Adicione plataforma **Web**.
3. Configure o redirect URI como `https://SEU-SITE.netlify.app/auth/callback`.
4. Crie um client secret e copie-o uma única vez para o gerenciador de secrets do Netlify.
5. Adicione permissões delegadas Microsoft Graph `User.Read` e `Files.ReadWrite`.

## 3. Configurar variáveis secretas

Configure no painel Netlify, no contexto Production:

| Variável | Valor |
|---|---|
| `PUBLIC_BASE_URL` | URL HTTPS real do site |
| `MCP_ACCESS_TOKEN` | Segredo aleatório forte com pelo menos 32 caracteres |
| `SETUP_USERNAME` | Usuário administrativo não padrão |
| `SETUP_PASSWORD` | Senha administrativa forte com pelo menos 24 caracteres |
| `MICROSOFT_CLIENT_ID` | ID do aplicativo Entra |
| `MICROSOFT_CLIENT_SECRET` | Secret do aplicativo Entra |
| `MICROSOFT_REDIRECT_URI` | URL real `.../auth/callback` |
| `TOKEN_CACHE_ENCRYPTION_KEY` | 32 bytes aleatórios em hexadecimal (64 caracteres) |
| `MAX_UPLOAD_BYTES` | `10485760` (10 MiB) |

Gere segredos no seu computador com Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Nunca cole credenciais no chat, no repositório ou no ZIP.

## 4. Implantar e autorizar

1. Faça deploy pelo painel Netlify.
2. Acesse `https://SEU-SITE.netlify.app/health`; espere JSON com `status: ok`.
3. Abra `https://SEU-SITE.netlify.app/auth/login`; o navegador solicitará usuário e senha Basic.
4. Conclua o login Microsoft e o consentimento.
5. O cache MSAL criptografado será persistido em Netlify Blobs.

## 5. Testar MCP

Endpoint: `https://SEU-SITE.netlify.app/mcp`.

Use MCP Inspector com transporte Streamable HTTP, método POST, `Authorization: Bearer <MCP_ACCESS_TOKEN>` e `Accept: application/json, text/event-stream`. Execute `initialize`, `tools/list` e depois testes não destrutivos em uma pasta de validação.

Não teste exclusão, movimentação ou substituição em arquivos reais até revisar os parâmetros e confirmar o comportamento.

## 6. Limitações a acompanhar

- O store Blobs é compartilhado entre deploys e usa consistência forte nas leituras do cache, mas não oferece transação/lock distribuído geral; escritas concorrentes do cache são last-write-wins.
- Estados OAuth expiram em dez minutos e são removidos após callback, mas a leitura e remoção não formam uma transação atômica.
- O plano Free usa créditos e limites da plataforma; monitore o painel de uso.
- O endpoint MCP é stateless e só aceita POST. Não há sessão persistente ou SSE GET.
