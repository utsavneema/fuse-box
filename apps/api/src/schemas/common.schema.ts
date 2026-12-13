import type { SchemaObject } from 'ajv'

// Reusable fragments; request and response schemas are composed from these.
export const uuid = { type: 'string', format: 'uuid' }
export const money = { type: 'integer', minimum: 0, maximum: Number.MAX_SAFE_INTEGER }
export const stake = { type: 'integer', minimum: 1, maximum: 100000000 }
export const isoDate = { type: 'string', format: 'date-time' }
export const hex64 = { type: 'string', pattern: '^[0-9a-f]{64}$' }
export const clientSeed = { type: 'string', pattern: '^[A-Za-z0-9_-]{1,64}$' }

export const object = (properties: Record<string, SchemaObject>, required: string[] = Object.keys(properties)): SchemaObject => ({ type: 'object', properties, required, additionalProperties: false })
export const arrayOf = (items: SchemaObject, extra: SchemaObject = {}): SchemaObject => ({ type: 'array', items, ...extra })
export const emptyBody = object({})

export const paginationQuery = object({
  limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
  beforeId: { type: 'integer', minimum: 1 }
}, [])

export const user = object({ id: uuid, username: { type: 'string' }, role: { type: 'string', enum: ['player', 'admin'] } })
