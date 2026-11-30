import { defineBackend } from '@aws-amplify/backend'
import { appOrigins, oauthDomain, region, userPoolClientId, userPoolId } from './config'
import { data } from './data/resource'

const backend = defineBackend({ data })

// Sign-in goes through the shared pool's managed login; the frontend reads this from amplify_outputs.json.
backend.addOutput({
  auth: {
    aws_region: region,
    user_pool_id: userPoolId,
    user_pool_client_id: userPoolClientId,
    oauth: {
      identity_providers: [],
      domain: oauthDomain,
      scopes: ['openid', 'profile'],
      redirect_sign_in_uri: appOrigins,
      redirect_sign_out_uri: appOrigins,
      response_type: 'code',
    },
  },
})
