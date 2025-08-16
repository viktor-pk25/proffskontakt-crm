// Very light mock auth for preview. Replace with real JWT-based auth in production.
export function getUserFromRequest(req) {
  // In Netlify Functions, headers are lowercase.
  const role = req.headers['x-mock-role'] || 'admin';
  const email = req.headers['x-mock-user'] || 'admin@example.com';
  const companyId = req.headers['x-mock-company-id'] || null;

  return {
    id: email, // use email as temp id for preview
    email,
    role,
    companyId
  };
}

export function requireRole(user, roles) {
  if (!roles.includes(user.role)) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }
}
