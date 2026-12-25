import { getGraphAccessToken } from './microsoft-auth.js';
import { config } from './config.js';

const GRAPH = 'https://graph.microsoft.com/v1.0';

export type GraphItem = {
  id: string; name: string; size?: number; webUrl?: string;
  file?: { mimeType?: string }; folder?: { childCount?: number };
  lastModifiedDateTime?: string; eTag?: string; parentReference?: { path?: string };
};

export function decodeBase64(contentBase64: string): Buffer<ArrayBuffer> {
  const validBase64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
  if (!validBase64.test(contentBase64)) throw new Error('Conteúdo base64 inválido.');
  const bytes = Buffer.from(contentBase64, 'base64') as Buffer<ArrayBuffer>;
  if (bytes.toString('base64') !== contentBase64) throw new Error('Conteúdo base64 inválido.');
  return bytes;
}

export async function graph<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getGraphAccessToken();
  const response = await fetch(`${GRAPH}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers
    }
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Microsoft Graph ${response.status}: ${detail.slice(0, 1200)}`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function searchFiles(query: string, top: number) {
  const params = new URLSearchParams({ '$top': String(top), '$select': 'id,name,size,webUrl,file,folder,lastModifiedDateTime,eTag,parentReference' });
  return graph<{ value: GraphItem[] }>(`/me/drive/root/search(q='${encodeURIComponent(query).replaceAll("'", "''")}')?${params}`);
}

export async function listFolder(itemId?: string) {
  const target = itemId ? `/me/drive/items/${encodeURIComponent(itemId)}/children` : '/me/drive/root/children';
  return graph<{ value: GraphItem[] }>(`${target}?$top=100&$select=id,name,size,webUrl,file,folder,lastModifiedDateTime,eTag,parentReference`);
}

export async function readFile(itemId: string) {
  const metadata = await graph<GraphItem>(`/me/drive/items/${encodeURIComponent(itemId)}?$select=id,name,size,webUrl,file,eTag,lastModifiedDateTime`);
  if ((metadata.size ?? 0) > config.MAX_UPLOAD_BYTES) throw new Error(`Arquivo excede o limite de leitura de ${config.MAX_UPLOAD_BYTES} bytes.`);
  const token = await getGraphAccessToken();
  const response = await fetch(`${GRAPH}/me/drive/items/${encodeURIComponent(itemId)}/content`, { headers: { Authorization: `Bearer ${token}` }, redirect: 'follow' });
  if (!response.ok) throw new Error(`Falha ao baixar arquivo: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > config.MAX_UPLOAD_BYTES) throw new Error(`Arquivo excede o limite de leitura de ${config.MAX_UPLOAD_BYTES} bytes.`);
  const mime = response.headers.get('content-type') ?? metadata.file?.mimeType ?? 'application/octet-stream';
  const isText = mime.startsWith('text/') || /json|xml|javascript|csv/.test(mime);
  return {
    metadata,
    mimeType: mime,
    size: bytes.length,
    truncated: isText && bytes.length > 200_000,
    content: isText ? bytes.toString('utf8').slice(0, 200_000) : undefined,
    base64: isText ? undefined : bytes.toString('base64')
  };
}

export async function createFolder(name: string, parentId?: string) {
  const parent = parentId ? `/me/drive/items/${encodeURIComponent(parentId)}` : '/me/drive/root';
  return graph<GraphItem>(`${parent}/children`, { method: 'POST', body: JSON.stringify({ name, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }) });
}

export async function uploadFile(name: string, contentBase64: string, parentId?: string) {
  const parent = parentId ? `/me/drive/items/${encodeURIComponent(parentId)}` : '/me/drive/root';
  const bytes = decodeBase64(contentBase64);
  if (bytes.length > config.MAX_UPLOAD_BYTES) throw new Error(`Arquivo excede o limite de envio de ${config.MAX_UPLOAD_BYTES} bytes.`);
  const token = await getGraphAccessToken();
  const response = await fetch(`${GRAPH}${parent}:/${encodeURIComponent(name)}:/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' }, body: bytes });
  if (!response.ok) throw new Error(`Falha no envio: HTTP ${response.status} ${(await response.text()).slice(0, 800)}`);
  return response.json() as Promise<GraphItem>;
}

export async function updateFile(itemId: string, contentBase64: string, expectedETag: string) {
  const bytes = decodeBase64(contentBase64);
  if (bytes.length > config.MAX_UPLOAD_BYTES) throw new Error(`Arquivo excede o limite de atualização de ${config.MAX_UPLOAD_BYTES} bytes.`);
  const current = await graph<GraphItem>(`/me/drive/items/${encodeURIComponent(itemId)}?$select=id,eTag,size`);
  if (!current.eTag || current.eTag !== expectedETag) throw new Error('Conflito: o arquivo mudou desde a leitura. Releia antes de tentar atualizar.');
  const token = await getGraphAccessToken();
  const response = await fetch(`${GRAPH}/me/drive/items/${encodeURIComponent(itemId)}/content`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' }, body: bytes });
  if (response.status === 412) throw new Error('Conflito: o arquivo mudou desde a leitura. Releia antes de tentar atualizar.');
  if (!response.ok) throw new Error(`Falha na atualização: HTTP ${response.status} ${(await response.text()).slice(0, 800)}`);
  return response.json() as Promise<GraphItem>;
}

export async function moveItem(itemId: string, parentId: string, newName?: string) {
  const body: Record<string, unknown> = { parentReference: { id: parentId } };
  if (newName) body.name = newName;
  return graph<GraphItem>(`/me/drive/items/${encodeURIComponent(itemId)}`, { method: 'PATCH', body: JSON.stringify(body) });
}

export async function deleteItem(itemId: string) {
  await graph<void>(`/me/drive/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
  return { deleted: true, note: 'O Microsoft Graph removeu o item do drive; a recuperação depende da lixeira e das políticas da conta.' };
}

export async function getVersions(itemId: string) {
  return graph<{ value: Array<{ id: string; lastModifiedDateTime?: string; size?: number; lastModifiedBy?: unknown }> }>(`/me/drive/items/${encodeURIComponent(itemId)}/versions`);
}

export async function restoreVersion(itemId: string, versionId: string) {
  await graph<void>(`/me/drive/items/${encodeURIComponent(itemId)}/versions/${encodeURIComponent(versionId)}/restoreVersion`, { method: 'POST' });
  return { restored: true };
}
