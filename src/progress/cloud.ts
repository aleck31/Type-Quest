import { generateClient } from 'aws-amplify/data'
import type { Schema } from '../../amplify/data/schema'
import { boardKey, isoWeek, RANK_MIN_ACCURACY } from './leaderboard'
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

export interface BoardRow {
  id: string
  displayName: string
  wpm: number
  accuracy: number
  updatedAt: string
}

const ROW_FIELDS = ['id', 'displayName', 'wpm', 'accuracy', 'updatedAt'] as const

async function ownScore(ownerId: string, board: string) {
  const { data, errors } = await client.models.Score.listScoresByOwner({ owner: ownerId, board: { eq: board } }, { selectionSet: ROW_FIELDS })
  if (errors?.length) throw new Error(errors[0].message)
  return data[0]
}

/** Keeps the player's best qualifying speed for this mode and week. */
export async function submitScore(
  ownerId: string,
  score: { mode: string; displayName: string; wpm: number; accuracy: number },
): Promise<void> {
  if (score.accuracy < RANK_MIN_ACCURACY || score.wpm <= 0) return
  const week = isoWeek(new Date())
  const board = boardKey(score.mode, week)
  const own = await ownScore(ownerId, board)
  if (own && own.wpm >= score.wpm && own.displayName === score.displayName) return
  const best = own && own.wpm >= score.wpm ? { wpm: own.wpm, accuracy: own.accuracy } : { wpm: score.wpm, accuracy: score.accuracy }
  const { errors } = own
    ? await client.models.Score.update({ id: own.id, displayName: score.displayName, ...best })
    : await client.models.Score.create({ board, mode: score.mode, week, displayName: score.displayName, ...best })
  if (errors?.length) throw new Error(errors[0].message)
}

export interface Board {
  rows: BoardRow[]
  own?: BoardRow
  /** The player's place when they have a qualifying score this week. */
  place?: number
}

/** This week's top players for a mode, plus the signed-in player's own entry and place. */
export async function loadBoard(mode: string, ownerId: string, limit = 20): Promise<Board> {
  const board = boardKey(mode, isoWeek(new Date()))
  const [top, own] = await Promise.all([
    client.models.Score.listScoresByBoard({ board }, { sortDirection: 'DESC', limit, selectionSet: ROW_FIELDS }),
    ownScore(ownerId, board),
  ])
  if (top.errors?.length) throw new Error(top.errors[0].message)
  let place: number | undefined
  if (own) {
    const i = top.data.findIndex((r) => r.id === own.id)
    if (i >= 0) place = i + 1
    else {
      const ahead = await client.models.Score.listScoresByBoard({ board, wpm: { gt: own.wpm } }, { limit: 1000, selectionSet: ['id'] })
      place = ahead.data.length + 1
    }
  }
  return { rows: top.data as BoardRow[], own: own as BoardRow | undefined, place }
}
