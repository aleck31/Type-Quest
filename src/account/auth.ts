import { Amplify } from 'aws-amplify'
import { fetchUserAttributes, getCurrentUser, signInWithRedirect, signOut } from 'aws-amplify/auth'
import { Hub } from 'aws-amplify/utils'
import { readonly, ref } from 'vue'
import outputs from '../../amplify_outputs.json'

Amplify.configure(outputs)

/** Guest play is on unless the deployment sets VITE_REQUIRE_SIGN_IN=1; then every page asks for sign-in first. */
export const requireSignIn = import.meta.env.VITE_REQUIRE_SIGN_IN === '1'

export interface Account {
  id: string
  name: string
}

const account = ref<Account | null>(null)
const ready = ref(false)
const listeners = new Set<(a: Account | null) => void>()

async function refresh(): Promise<void> {
  try {
    const user = await getCurrentUser()
    const attrs = await fetchUserAttributes().catch(() => ({}) as Record<string, string | undefined>)
    // Show a chosen name, never the email address.
    const name = attrs.preferred_username || attrs.name || user.username
    account.value = { id: user.userId, name }
  } catch {
    account.value = null
  }
  ready.value = true
  for (const listener of listeners) listener(account.value)
}

Hub.listen('auth', ({ payload }) => {
  if (payload.event === 'signedIn' || payload.event === 'signedOut' || payload.event === 'signInWithRedirect') void refresh()
})
void refresh()

export function useAccount() {
  return {
    account: readonly(account),
    ready: readonly(ready),
    /** Opens the Cognito managed login page; the app reloads signed in on return. */
    signIn: () => signInWithRedirect(),
    signOut: () => signOut(),
  }
}

/** Runs `listener` whenever the signed-in account changes, including the initial check. */
export function onAccountChange(listener: (a: Account | null) => void): void {
  listeners.add(listener)
  if (ready.value) listener(account.value)
}
