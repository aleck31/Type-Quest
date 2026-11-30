// The frontend imports this file for its types, so it must not read the build environment.
import { a, type ClientSchema } from '@aws-amplify/backend'

export const schema = a.schema({
  // One record per player holding the versioned progress document described in src/progress/progress.ts.
  // Looked up through the owner index: a filtered list scan can miss the record once the table outgrows one page.
  Progress: a
    .model({
      owner: a.string().authorization((allow) => [allow.owner('oidc').identityClaim('sub').to(['read', 'delete'])]),
      data: a.json().required(),
    })
    .secondaryIndexes((index) => [index('owner')])
    .authorization((allow) => [allow.owner('oidc').identityClaim('sub')]),

  // Leaderboard entries: written by their owner, readable by every signed-in player.
  Score: a
    .model({
      mode: a.string().required(),
      levelId: a.string(),
      displayName: a.string().required(),
      wpm: a.float(),
      accuracy: a.float(),
    })
    .authorization((allow) => [allow.owner('oidc').identityClaim('sub'), allow.authenticated('oidc').to(['read'])]),
})

export type Schema = ClientSchema<typeof schema>
