export default async function handler(req, res) {
  const { code, state, error } = req.query;

  // If Google returned an error (e.g. wrong domain)
  if (error) {
    return res.redirect(302, '/blocked?reason=google_error');
  }

  if (!code) {
    return res.redirect(302, '/api/auth/login');
  }

  try {
    // Exchange code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${process.env.SITE_URL}/api/auth/callback`,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = await tokenRes.json();

    if (!tokens.id_token) {
      return res.redirect(302, '/blocked?reason=no_token');
    }

    // Decode the ID token to get user info (no need to verify for this use case)
    const payload = JSON.parse(
      Buffer.from(tokens.id_token.split('.')[1], 'base64').toString('utf-8')
    );

    const email = payload.email || '';
    const name = payload.name || email;

    // Double-check domain (belt and suspenders — hd param already does this)
    if (!email.endsWith('@ceipal.com')) {
      return res.redirect(302, `/blocked?reason=wrong_domain&email=${encodeURIComponent(email)}`);
    }

    // Create session token (24 hour expiry)
    const session = {
      email,
      name,
      exp: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
    };
    const sessionToken = Buffer.from(JSON.stringify(session)).toString('base64');

    // Decode the redirect path from state
    let redirectPath = '/';
    try {
      redirectPath = Buffer.from(state, 'base64').toString('utf-8') || '/';
      // Safety check - only allow relative paths
      if (!redirectPath.startsWith('/')) redirectPath = '/';
    } catch {
      redirectPath = '/';
    }

    // Set session cookie and redirect
    res.setHeader('Set-Cookie', [
      `pw_session=${sessionToken}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${24 * 60 * 60}`,
    ]);

    return res.redirect(302, redirectPath);

  } catch (err) {
    console.error('Auth callback error:', err);
    return res.redirect(302, '/blocked?reason=server_error');
  }
}
