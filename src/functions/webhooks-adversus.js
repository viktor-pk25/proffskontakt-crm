import { query } from '../db.js';
import { getUserFromRequest } from '../utils/auth.js';

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  // Optional: verify signature with ADVERSUS_WEBHOOK_SECRET

  const payload = JSON.parse(event.body || '{}');
  // Expecting something like: { adversusId, sellerEmail, contact, meta }
  const {
    adversusId,
    sellerEmail,
    contact = {},
    meta = {}
  } = payload;

  if (!adversusId) {
    return { statusCode: 400, body: 'Missing adversusId' };
  }

  try {
    // Upsert lead by adversus_id
    const res = await query(
      `insert into leads(adversus_id, seller_id, source, contact_name, contact_phone, contact_email, address, meta)
       values ($1,
         (select id from users where email = $2 limit 1),
         'adversus', $3, $4, $5, $6, $7)
       on conflict (adversus_id) do update set
         contact_name = excluded.contact_name,
         contact_phone = excluded.contact_phone,
         contact_email = excluded.contact_email,
         address = excluded.address,
         meta = excluded.meta
       returning id`,
      [adversusId, sellerEmail, contact.name || null, contact.phone || null, contact.email || null, contact.address || null, meta]
    );

    return {
      statusCode: 200,
      body: JSON.stringify({ status: 'ok', leadId: res.rows[0].id })
    };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, body: 'Unexpected error' };
  }
}
