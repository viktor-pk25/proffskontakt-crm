import { query } from '../db.js';
import { getUserFromRequest } from '../utils/auth.js';

export async function handler(event) {
  const user = getUserFromRequest(event);
  if (event.httpMethod !== 'GET') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    if (user.role === 'admin') {
      const res = await query(
        `select l.id, l.adversus_id, l.status, l.contact_name, l.contact_phone, l.contact_email,
                json_agg(json_build_object(
                  'lead_sale_id', ls.id,
                  'company_id', ls.company_id,
                  'price_cents', ls.price_cents,
                  'status', ls.status,
                  'credit_deadline', ls.credit_deadline
                ) order by ls.sold_at) as sales
         from leads l
         left join lead_sales ls on ls.lead_id=l.id
         group by l.id
         order by l.created_at desc
         limit 100`
      );
      return { statusCode: 200, body: JSON.stringify(res.rows) };
    }

    if (user.role === 'company') {
      const res = await query(
        `select l.id, l.contact_name, l.contact_phone, l.contact_email,
                ls.id as lead_sale_id, ls.price_cents, ls.status, ls.credit_deadline
         from lead_sales ls
         join leads l on l.id=ls.lead_id
         where ls.company_id = $1
         order by ls.sold_at desc
         limit 100`,
        [user.companyId]
      );
      return { statusCode: 200, body: JSON.stringify(res.rows) };
    }

    if (user.role === 'seller') {
      const res = await query(
        `select l.id, l.contact_name, l.contact_phone, l.contact_email,
                coalesce(count(ls.*),0) as sold_to_companies
         from leads l
         left join lead_sales ls on ls.lead_id=l.id
         where l.seller_id = (select id from users where email=$1 limit 1)
         group by l.id
         order by l.created_at desc
         limit 100`,
        [user.email]
      );
      return { statusCode: 200, body: JSON.stringify(res.rows) };
    }

    return { statusCode: 403, body: 'Unknown role' };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, body: 'Unexpected error' };
  }
}
