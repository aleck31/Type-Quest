import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/schema'
import { migrate, type Progress } from './progress'

const client = generateClient<Schema>({ authMode: 'oidc' })

export interface CloudProgress {
  recordId?: string
  progress: Progress
}

/** The signed-in player's progress record, found by their user ID (the token's `sub`, which owner authorization stores). */
export async function loadCloudProgress(ownerId: string): Promise<CloudProgress> {
  const { data, errors } = await client.models.Progress.listProgressByOwner({ owner: ownerId })
  if (errors?.length) throw new Error(errors[0].message)
  const record = data[0]
  if (!record) return { progress: migrate(undefined) }
  const raw = typeof record.data === 'string' ? JSON.parse(record.data) : record.data
  return { recordId: record.id, progress: migrate(raw) }
}

export async function saveCloudProgress(recordId: string | undefined, progress: Progress): Promise<string> {
  const payload = { data: JSON.stringify(progress) }
  const { data, errors } = recordId
    ? await client.models.Progress.update({ id: recordId, ...payload })
    : await client.models.Progress.create(payload)
  if (errors?.length || !data) throw new Error(errors?.[0]?.message ?? 'Progress was not saved')
  return data.id
}

export async function submitScore(score: {
  mode: string
  levelId?: string
  displayName: string
  wpm?: number
  accuracy?: number
}): Promise<void> {
  const { errors } = await client.models.Score.create(score)
  if (errors?.length) throw new Error(errors[0].message)
}
