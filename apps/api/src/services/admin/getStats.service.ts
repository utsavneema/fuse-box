import { ServiceBase } from '#src/libs/serviceBase.ts'
import { MODEL_STATS } from '#src/helpers/slots.helpers.ts'

export interface Stats {
  spins: number
  players: number
  wagered: number
  paidOut: number
  actualRtp: number | null
  theoreticalRtp: number
  hitRate: number | null
  biggestWin: { username: string, multiplier: number, payout: number } | null
}

export class GetStatsService extends ServiceBase<Record<string, never>, Stats> {
  async run () {
    const { db } = this.ctx
    const [totals, players, biggest] = await Promise.all([
      db.query<{ spins: number, wagered: number, paid_out: number, hits: number }>(`SELECT COUNT(*)::int AS spins, COALESCE(SUM(amount), 0)::bigint AS wagered,
                       COALESCE(SUM(payout), 0)::bigint AS paid_out, COUNT(*) FILTER (WHERE payout > 0)::int AS hits
                FROM spins`),
      db.query<{ players: number }>(`SELECT COUNT(*)::int AS players FROM users WHERE role = 'player'`),
      db.query<{ username: string, total_multiplier: number, payout: number }>(`SELECT u.username, s.total_multiplier, s.payout FROM spins s JOIN users u ON u.id = s.user_id
                WHERE s.payout > 0 ORDER BY s.payout DESC, s.id LIMIT 1`)
    ])
    const t = totals.rows[0]
    const top = biggest.rows[0]
    return {
      spins: t.spins,
      players: players.rows[0].players,
      wagered: t.wagered,
      paidOut: t.paid_out,
      actualRtp: t.wagered > 0 ? Number((t.paid_out / t.wagered).toFixed(4)) : null,
      theoreticalRtp: MODEL_STATS.rtp,
      hitRate: t.spins > 0 ? Number((t.hits / t.spins).toFixed(4)) : null,
      biggestWin: top ? { username: top.username, multiplier: top.total_multiplier, payout: top.payout } : null
    }
  }
}
