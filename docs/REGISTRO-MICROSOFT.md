# Registro Microsoft Entra — checklist

- [ ] Criar App Registration dedicado ao OneDrive Connector.
- [ ] Supported account types: **Personal Microsoft accounts only**.
- [ ] Platform: Web.
- [ ] Redirect URI: valor exato de `MICROSOFT_REDIRECT_URI`.
- [ ] Criar client secret e guardar somente no gerenciador de segredos do host.
- [ ] Adicionar Microsoft Graph delegated permissions: `User.Read`, `Files.ReadWrite`.
- [ ] Solicitar `offline_access` no fluxo de autorização.
- [ ] Não adicionar permissões de aplicação nem acesso tenant-wide.
- [ ] Confirmar que a conta autenticada é a conta pessoal pretendida.
- [ ] Validar consentimento, renovação e revogação.

Não registrar nem colar client secret, access token ou refresh token em conversas, arquivos públicos ou repositórios.
