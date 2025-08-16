import { query } from '../db.js';
import { getUserFromRequest, requireRole } from '../utils/auth.js';

export async function handler(event) {
  const user = getUserFromRequest(event);
  try {
    requireRole(user, ['seller', 'admin']);
  } catch (e) {
    return { statusCode: e.statusCode || 403, body: e.message };
  }

  const url = new URL(event.rawUrl);
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');

  try {
    const res = await query(
      `with base as (
         select sum(amount_cents) base_cents
         from commissions c
         where c.seller_id = (select id from users where email=$1 limit 1)
           and c.component='base'
           and ($2::timestamptz is null or c.earned_at >= $2::timestamptz)
           and ($3::timestamptz is null or c.earned_at <  $3::timestamptz)
       ),
       perco as (
         select sum(amount_cents) per_company_cents
         from commissions c
         where c.seller_id = (select id from users where email=$1 limit 1)
           and c.component='per_company'
           and ($2::timestamptz is null or c.earned_at >= $2::timestamptz)
           and ($3::timestamptz is null or c.earned_at <  $3::timestamptz)
       )
       select coalesce(base_cents,0) as base_cents, coalesce(per_company_cents,0) as per_company_cents`,
      [user.email, from, to]
    );
    return { statusCode: 200, body: JSON.stringify(res.rows[0]) };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, body: 'Unexpected error' };
  }
}
