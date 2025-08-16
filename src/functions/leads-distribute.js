import { query } from '../db.js';
import { getUserFromRequest, requireRole } from '../utils/auth.js';

export async function handler(event) {
  const user = getUserFromRequest(event);
  try {
    requireRole(user, ['admin']);
  } catch (e) {
    return { statusCode: e.statusCode || 403, body: e.message };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const body = JSON.parse(event.body || '{}');
  const { leadId, companyIds = [], pricesCents = {}, creditDays } = body;
  if (!leadId || companyIds.length === 0) {
    return { statusCode: 400, body: 'leadId and companyIds required' };
  }

  const defaultCreditDays = Number(process.env.DEFAULT_CREDIT_DAYS || 14);

  try {
    const soldAt = new Date().toISOString();
    const promises = companyIds.map(async (cid) => {
      const price = Number(pricesCents[cid] ?? 0);
      const res = await query(
        `insert into lead_sales (lead_id, company_id, price_cents, sold_at, credit_deadline, status)
         values ($1, $2, $3, $4, (timestamp with time zone $4) + ($5 || ' days')::interval, 'active')
         on conflict (lead_id, company_id) do update set price_cents = excluded.price_cents
         returning id`,
        [leadId, cid, price, soldAt, creditDays ?? defaultCreditDays]
      );
      return res.rows[0].id;
    });

    await Promise.all(promises);

    // Mark lead distributed if has at least 1 sale
    await query(`update leads set status='distributed' where id=$1`, [leadId]);

    // Insert base commission if not already exists
    await query(
      `insert into commissions (seller_id, lead_id, component, amount_cents, earned_at)
       select l.seller_id, l.id, 'base', $1, now()
       from leads l
       where l.id=$2
         and not exists (
           select 1 from commissions c where c.lead_id=l.id and c.component='base'
         )`,
      [Number(process.env.BASE_COMMISSION_CENTS || 10000), leadId]
    );

    return { statusCode: 200, body: JSON.stringify({ status: 'ok' }) };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, body: 'Unexpected error' };
  }
}
