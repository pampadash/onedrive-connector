import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { config } from './config.js';
import * as drive from './graph.js';

function result(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] };
}
function confirmed(value: boolean) {
  if (!value) throw new Error('Ação não executada. É necessária confirmação explícita do usuário nesta solicitação.');
}

export function createMcpServer() {
  const server = new McpServer({ name: 'onedrive-connector', version: '0.2.1' });

  server.registerTool('search_files', {
    description: 'Pesquisa arquivos e pastas no OneDrive pessoal pelo nome ou conteúdo indexado.',
    inputSchema: { query: z.string().min(1).max(200), top: z.number().int().min(1).max(50).default(20) }
  }, async ({ query, top }) => result(await drive.searchFiles(query, top)));

  server.registerTool('list_folder', {
    description: 'Lista os itens de uma pasta. Sem folder_id, lista a raiz do OneDrive.',
    inputSchema: { folder_id: z.string().optional() }
  }, async ({ folder_id }) => result(await drive.listFolder(folder_id)));

  server.registerTool('read_file', {
    description: 'Lê metadados e conteúdo de um arquivo. Arquivos binários retornam base64.',
    inputSchema: { item_id: z.string().min(1) }
  }, async ({ item_id }) => result(await drive.readFile(item_id)));

  server.registerTool('create_folder', {
    description: 'Cria uma pasta no OneDrive. Falha se já existir item com o mesmo nome.',
    inputSchema: { name: z.string().min(1).max(200), parent_id: z.string().optional() }
  }, async ({ name, parent_id }) => result(await drive.createFolder(name, parent_id)));

  server.registerTool('upload_file', {
    description: 'Envia um arquivo novo ao OneDrive. Forneça o conteúdo em base64; limite configurado pelo servidor.',
    inputSchema: { name: z.string().min(1).max(200), content_base64: z.string().min(1), parent_id: z.string().optional() }
  }, async ({ name, content_base64, parent_id }) => {
    const size = Buffer.from(content_base64, 'base64').length;
    if (size > config.MAX_UPLOAD_BYTES) throw new Error(`Arquivo excede o limite de ${config.MAX_UPLOAD_BYTES} bytes.`);
    return result(await drive.uploadFile(name, content_base64, parent_id));
  });

  server.registerTool('update_file', {
    description: 'Substitui o conteúdo integral de um arquivo existente. Exige confirmação explícita e eTag obtida por leitura recente.',
    inputSchema: { item_id: z.string().min(1), content_base64: z.string().min(1), expected_etag: z.string().min(1), confirm: z.boolean() }
  }, async ({ item_id, content_base64, expected_etag, confirm }) => {
    confirmed(confirm);
    const size = Buffer.from(content_base64, 'base64').length;
    if (size > config.MAX_UPLOAD_BYTES) throw new Error(`Arquivo excede o limite de ${config.MAX_UPLOAD_BYTES} bytes.`);
    return result(await drive.updateFile(item_id, content_base64, expected_etag));
  });

  server.registerTool('move_item', {
    description: 'Move ou renomeia um item. Exige confirmação explícita.',
    inputSchema: { item_id: z.string().min(1), destination_folder_id: z.string().min(1), new_name: z.string().max(200).optional(), confirm: z.boolean() }
  }, async ({ item_id, destination_folder_id, new_name, confirm }) => {
    confirmed(confirm);
    return result(await drive.moveItem(item_id, destination_folder_id, new_name));
  });

  server.registerTool('delete_item', {
    description: 'Exclui um item do OneDrive. Exige confirmação explícita; a recuperação depende da lixeira Microsoft.',
    inputSchema: { item_id: z.string().min(1), confirm: z.boolean() }
  }, async ({ item_id, confirm }) => {
    confirmed(confirm);
    return result(await drive.deleteItem(item_id));
  });

  server.registerTool('get_versions', {
    description: 'Lista versões disponíveis de um arquivo.',
    inputSchema: { item_id: z.string().min(1) }
  }, async ({ item_id }) => result(await drive.getVersions(item_id)));

  server.registerTool('restore_version', {
    description: 'Restaura uma versão anterior de um arquivo. Exige confirmação explícita.',
    inputSchema: { item_id: z.string().min(1), version_id: z.string().min(1), confirm: z.boolean() }
  }, async ({ item_id, version_id, confirm }) => {
    confirmed(confirm);
    return result(await drive.restoreVersion(item_id, version_id));
  });

  return server;
}
