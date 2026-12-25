# Implantação no Netlify Free

## 1. Projeto publicado

- Projeto: `onedrive-connector`.
- URL: `https://onedrive-connector.netlify.app/`.
- Build command: `npm run build`.
- Publish directory: `public`.
- Functions directory: `netlify/functions` (declarada em `netlify.toml`).
- Runtime de build: Node 20.

## 2. Registrar aplicativo Microsoft

No Microsoft Entra:

1. Registre um aplicativo com tipo de conta **Personal Microsoft accounts only**.
2. Adicione plataforma **Web**.
3. Configure o redirect URI como `https://onedrive-connector.netlify.app/auth/callback`.
4. Crie um client secret e copie-o uma única vez para o gerenciador de secrets do Netlify.
5. Adicione permissões delegadas Microsoft Graph `User.Read` e `Files.ReadWrite`.

Se o portal exigir cartão ou uma assinatura Azure para concluir o registro, não crie uma assinatura paga apenas para este projeto. A integração Microsoft permanece pendente; o restante da auditoria e dos testes sem conta pode continuar.

## 3. Configurar variáveis de ambiente

Configure no painel Netlify os valores abaixo. Os escopos devem incluir **Functions** e o contexto deve incluir **Production**.

| Variável | Valor |
|---|---|
| `PUBLIC_BASE_URL` | `https://onedrive-connector.netlify.app` |
| `MCP_ACCESS_TOKEN` | Segredo aleatório forte com pelo menos 32 caracteres |
| `SETUP_USERNAME` | Usuário administrativo não padrão |
| `SETUP_PASSWORD` | Senha administrativa forte com pelo menos 24 caracteres |
| `MICROSOFT_CLIENT_ID` | ID do aplicativo Entra |
| `MICROSOFT_CLIENT_SECRET` | Secret do aplicativo Entra |
| `MICROSOFT_REDIRECT_URI` | `https://onedrive-connector.netlify.app/auth/callback` |
| `TOKEN_CACHE_ENCRYPTION_KEY` | 32 bytes aleatórios em hexadecimal (64 caracteres) |
| `MAX_UPLOAD_BYTES` | `4194304` (4 MiB) |

A Netlify limita requisições/respostas buffered de Functions a 6 MB. Como o MCP transporta arquivos em JSON/base64, o limite padrão de 4 MiB mantém margem para a expansão do conteúdo e os metadados.

Gere segredos no seu computador com Node.js:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Nunca cole credenciais no chat, no repositório ou no ZIP.

## 4. Implantar e autorizar

1. Faça deploy pelo painel Netlify ou pelo fluxo Git conectado.
2. Acesse `https://onedrive-connector.netlify.app/health`; espere JSON com `status: ok`.
3. Abra `https://onedrive-connector.netlify.app/auth/login`; o navegador solicitará usuário e senha Basic.
4. Conclua o login Microsoft e o consentimento.
5. O cache MSAL criptografado será persistido em Netlify Blobs.

Qualquer alteração de variável de ambiente exige novo deploy para entrar em vigor nas Functions.

## 5. Testar MCP

Endpoint: `https://onedrive-connector.netlify.app/mcp`.

Use MCP Inspector com transporte Streamable HTTP, método POST, `Authorization: Bearer <MCP_ACCESS_TOKEN>` e `Accept: application/json, text/event-stream`. Execute `initialize`, `tools/list` e depois testes não destrutivos em uma pasta de validação.

Não teste exclusão, movimentação ou substituição em arquivos reais até revisar os parâmetros e confirmar o comportamento.

## 6. Limitações a acompanhar

- O store Blobs é compartilhado entre deploys e usa consistência forte nas leituras do cache, mas não oferece transação/lock distribuído geral; escritas concorrentes do cache são last-write-wins.
- Estados OAuth expiram em dez minutos e são removidos após callback, mas a leitura e remoção não formam uma transação atômica.
- O plano Free usa créditos e limites da plataforma; monitore o painel de uso.
- O endpoint MCP é stateless e só aceita POST. Não há sessão persistente ou SSE GET.
