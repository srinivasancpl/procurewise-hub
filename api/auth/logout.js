export default function handler(req, res) {
  // Clear the session cookie
  res.setHeader('Set-Cookie', [
    'pw_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
  ]);
  res.redirect(302, '/api/auth/login');
}
