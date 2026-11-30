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

// Must be among the client's callback and sign-out URLs. Amplify picks one by hostname, so localhost keeps only the dev server port.
export const appOrigins = [
  'http://localhost:5173/',
  'https://tq.myners.net/',
  'https://main.d2hmvjmh0yvge6.amplifyapp.com/',
]
