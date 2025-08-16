import { query } from '../db.js';
import { getUserFromRequest, requireRole } from '../utils/auth.js';

export async function handler(event) {
  const user = getUserFromRequest(event);
  try {
    requireRole(user, ['company', 'admin']);
  } catch (e) {
    return { statusCode: e.statusCode || 403, body: e.message };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const { id, reason, note, evidenceUrl } = JSON.parse(event.body || '{}');
  if (!id || !reason) return { statusCode: 400, body: 'id and reason required' };

  try {
    // Only allow credit if within window and status active
    const res = await query(
      `update lead_sales
       set status='credited', credited_at=now(), credit_reason=$2, credit_note=$3, credit_evidence_url=$4
       where id=$1 and status='active' and now() <= credit_deadline
       returning id`,
      [id, reason, note || null, evidenceUrl || null]
    );
    if (res.rowCount === 0) return { statusCode: 400, body: 'Not creditable (outside window or already processed)' };

    return { statusCode: 200, body: JSON.stringify({ status: 'ok' }) };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, body: 'Unexpected error' };
  }
}
