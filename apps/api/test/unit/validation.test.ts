import { describe, expect, it } from 'vitest'
import { ServiceBase } from '#src/libs/serviceBase.ts'
import type { Context } from '#src/libs/context.ts'
import { send } from '#src/helpers/response.helpers.ts'
import { loadConfig } from '#src/config/env.ts'

class EchoService extends ServiceBase<{ n: unknown, tag?: string }, { n: unknown, tag?: string }> {
  static schema = { type: 'object', required: ['n'], properties: { n: { type: 'integer' }, tag: { type: 'string', default: 'none' } }, additionalProperties: false }
  async run () { return this.args }
}

const ctx = {} as Context

interface FakeRes { statusCode?: number, body?: unknown, status: (code: number) => FakeRes, json: (body: unknown) => FakeRes }
const fakeRes = (): FakeRes => ({ status (code) { this.statusCode = code; return this }, json (body) { this.body = body; return this } })

describe('ServiceBase', () => {
  it('validates input, applies defaults and leaves the caller untouched', async () => {
    const input = { n: 1 }
    expect(await EchoService.run(input, ctx)).toEqual({ n: 1, tag: 'none' })
    expect(input).toEqual({ n: 1 })
    await expect(EchoService.run({ n: 'one' }, ctx)).rejects.toMatchObject({ code: 'VALIDATION_ERROR' })
  })
})

describe('send() response whitelist', () => {
  const schema = { type: 'object', required: ['id'], properties: { id: { type: 'integer' } }, additionalProperties: false }
  it('strips undeclared fields such as an unrevealed seed', () => {
    const res = fakeRes()
    send(res, 200, { id: 7, server_seed: 'secret' }, schema)
    expect(res.body).toEqual({ id: 7 })
  })
  it('fails closed when the payload breaks the contract', () => {
    expect(() => send(fakeRes(), 200, { id: 'seven' }, schema)).toThrow(/Response did not match/)
  })
})

describe('env config', () => {
  it('lists every problem at boot', () => {
    expect(() => loadConfig({ DATABASE_URL: 'mysql://x', JWT_SECRET: 'short' })).toThrow(/DATABASE_URL[\s\S]*JWT_SECRET/)
  })
  it('coerces and defaults', () => {
    const cfg = loadConfig({ DATABASE_URL: 'postgres://a', JWT_SECRET: 'x'.repeat(16), PORT: '8080' })
    expect(cfg).toMatchObject({ PORT: 8080, NODE_ENV: 'development' })
  })
})
