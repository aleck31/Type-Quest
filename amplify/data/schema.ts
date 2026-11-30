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

  // Weekly leaderboard: one record per player, mode and ISO week, holding that week's best qualifying speed.
  // `board` is "<mode>#<week>"; the owner field stays private so other players never see a user's ID.
  Score: a
    .model({
      owner: a.string().authorization((allow) => [allow.owner('oidc').identityClaim('sub').to(['read', 'delete'])]),
      board: a.string().required(),
      mode: a.string().required(),
      week: a.string().required(),
      displayName: a.string().required(),
      wpm: a.float().required(),
      accuracy: a.float().required(),
    })
    .secondaryIndexes((index) => [
      index('board').sortKeys(['wpm']).queryField('listScoresByBoard'),
      index('owner').sortKeys(['board']).queryField('listScoresByOwner'),
    ])
    .authorization((allow) => [allow.owner('oidc').identityClaim('sub'), allow.authenticated('oidc').to(['read'])]),
})

export type Schema = ClientSchema<typeof schema>
