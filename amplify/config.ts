// TypeQuest's client on the shared Myners user pool. The IDs come from the environment (Amplify app variables for branch builds, the shell for sandboxes) and stay out of this public repo.
function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

export const region = env('TQ_REGION')
export const userPoolId = env('TQ_USER_POOL_ID')
export const userPoolClientId = env('TQ_USER_POOL_CLIENT_ID')
export const oauthDomain = env('TQ_OAUTH_DOMAIN')

// Origins the app runs on, comma-separated (local dev server, the production domain, the Amplify default domain). They
// must be among the client's callback and sign-out URLs; Amplify picks one by hostname, so localhost keeps one port.
export const appOrigins = env('TQ_APP_ORIGINS').split(',').map((o) => o.trim()).filter(Boolean)
