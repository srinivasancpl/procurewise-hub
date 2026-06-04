export default function handler(req, res) {
  const { redirect = '/' } = req.query;

  // Google OAuth URL
  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID);
  googleAuthUrl.searchParams.set('redirect_uri', `${process.env.SITE_URL}/api/auth/callback`);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('state', Buffer.from(redirect).toString('base64'));
  googleAuthUrl.searchParams.set('hd', 'ceipal.com'); // CRITICAL: restricts to ceipal.com Google accounts
  googleAuthUrl.searchParams.set('prompt', 'select_account');

  res.redirect(302, googleAuthUrl.toString());
}
