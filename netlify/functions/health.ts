export const config = { path: '/health' };
export default async function handler(): Promise<Response> {
  return Response.json({ status: 'ok', service: 'onedrive-connector', version: '0.2.1' });
}
