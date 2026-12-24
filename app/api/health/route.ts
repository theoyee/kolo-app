export const runtime = 'nodejs';

import { jsonResponse } from '../../../lib/api/http';

export async function GET() {
  return jsonResponse({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'kolo-backend-api',
  });
}
