let headers = {
  'x-mock-role': 'admin',
  'x-mock-user': 'admin@example.com'
};

document.getElementById('apply').onclick = () => {
  const role = document.getElementById('role').value;
  const email = document.getElementById('email').value;
  const companyId = document.getElementById('companyId').value;
  headers = {
    'x-mock-role': role,
    'x-mock-user': email
  };
  if (role === 'company') {
    headers['x-mock-company-id'] = companyId;
  }
  alert('Headers applied for preview.');
};

document.getElementById('loadLeads').onclick = async () => {
  const res = await fetch('/.netlify/functions/leads', { headers });
  document.getElementById('leads').textContent = await res.text();
};

document.getElementById('distribute').onclick = async () => {
  const leadId = document.getElementById('leadId').value;
  const companyIds = document.getElementById('companyIds').value.split(',').map(s => s.trim()).filter(Boolean);
  const prices = JSON.parse(document.getElementById('prices').value || '{}');
  const body = JSON.stringify({ leadId, companyIds, pricesCents: prices });
  const res = await fetch('/.netlify/functions/leads-distribute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body
  });
  document.getElementById('distributeRes').textContent = await res.text();
};

document.getElementById('credit').onclick = async () => {
  const id = document.getElementById('leadSaleId').value;
  const reason = document.getElementById('reason').value;
  const body = JSON.stringify({ id, reason });
  const res = await fetch('/.netlify/functions/lead-sales-credit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body
  });
  document.getElementById('creditRes').textContent = await res.text();
};

document.getElementById('commissions').onclick = async () => {
  const res = await fetch('/.netlify/functions/me-commissions', { headers });
  document.getElementById('commissionsRes').textContent = await res.text();
};
