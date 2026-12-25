# Changelog

## 0.2.1
- Lê variáveis de ambiente pelo runtime `Netlify.env.get()`, mantendo fallback local.
- Reduz o limite padrão de transferência para 4 MiB, compatível com payloads JSON/base64 nas Functions.
- Valida base64 estritamente antes de enviar arquivos.
- Confere o tamanho efetivo do arquivo baixado, além dos metadados do Graph.
- Indica quando o conteúdo textual retornado foi truncado.
- Inicializa Netlify Blobs sob demanda e reconhece `SITE_ID` no runtime das Functions.
- Corrige a tipagem do buffer binário para compatibilidade com `RequestInit`.
- Atualiza documentação para refletir o deploy real e os limites da plataforma.

## 0.2.0
- Migração do servidor HTTP para Netlify Functions.
- Transporte MCP Web Standard stateless e rate limit por IP.
- Persistência do cache MSAL cifrado e estado OAuth em Netlify Blobs.
- Rotas separadas para login, callback e health.
- Documentação e variáveis de ambiente atualizadas para Netlify.

## 0.1.0
- Primeira implementação do servidor MCP para OneDrive Personal.
