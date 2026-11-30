import { defineData } from '@aws-amplify/backend'
import { region, userPoolId } from '../config'
import { schema } from './schema'

// The shared pool uses alias attributes, which referenceAuth rejects, so AppSync validates the pool's access tokens as an OIDC issuer.
export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'oidc',
    oidcAuthorizationMode: {
      oidcProviderName: 'myners-pool',
      oidcIssuerUrl: `https://cognito-idp.${region}.amazonaws.com/${userPoolId}`,
      // auth_time survives token refresh, so allow the 30-day refresh-token lifetime; each access token lives 60 minutes.
      tokenExpiryFromAuthInSeconds: 30 * 24 * 3600,
      tokenExpireFromIssueInSeconds: 3600,
    },
  },
})
