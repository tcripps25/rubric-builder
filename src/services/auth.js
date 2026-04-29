// src/services/auth.js
// NOTE: OAuth2 endpoint paths are provisional — confirm with UoP IT before deployment.
// Moodle requires a custom plugin or university SSO to act as an OAuth2 provider.

const BASE_URL = import.meta.env.VITE_MOODLE_BASE_URL
const CLIENT_ID = import.meta.env.VITE_MOODLE_CLIENT_ID
const REDIRECT_URI = import.meta.env.VITE_MOODLE_REDIRECT_URI

const TOKEN_ENDPOINT = `${BASE_URL}/admin/oauth2/token.php`
const USERINFO_ENDPOINT = `${BASE_URL}/admin/oauth2/userinfo.php`
const AUTH_ENDPOINT = `${BASE_URL}/admin/oauth2/auth.php`

export function redirectToMoodle(intendedPath = '/') {
  localStorage.setItem('redirectAfterLogin', intendedPath)
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'openid profile email',
  })
  window.location.href = `${AUTH_ENDPOINT}?${params.toString()}`
}

export async function handleCallback(code) {
  const tokenRes = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      grant_type: 'authorization_code',
    }),
  })

  if (!tokenRes.ok) throw new Error(`Token exchange failed: ${tokenRes.status}`)
  const tokenData = await tokenRes.json()
  const token = tokenData.access_token

  const userRes = await fetch(USERINFO_ENDPOINT, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const userInfo = await userRes.json()

  return {
    token,
    user: {
      name: userInfo.name,
      email: userInfo.email,
      moodleId: userInfo.sub,
    },
  }
}

export function logout() {
  localStorage.removeItem('redirectAfterLogin')
}
