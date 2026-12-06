// Budget summary: estimated transit costs (day passes) + entry prices vs the
// trip budget. Pure calculation — the plan itself is never re-ordered by
// money; exceeding the budget surfaces as an honest conflict instead.

import type { PlanResult, Trip } from '../types'
import { dayPassAdvice } from './advice'

export interface BudgetSummary {
  /** day-pass costs across all days (0 when not in transit mode) */
  transitEur: number
  /** sum of entry prices of planned stops (known costs only) */
  stopsEur: number
  totalEur: number
  /** trip budget; undefined/0 = unlimited */
  budgetEur: number | undefined
  /** amount by which the plan exceeds the budget; 0 when within */
  overBudgetEur: number
}

export function budgetSummary(trip: Trip, plan: PlanResult): BudgetSummary {
  let transitEur = 0
  if (trip.transport.includes('transit')) {
    for (const day of plan.days) {
      const advice = dayPassAdvice(trip, day)
      const rides = advice.rides
      if (rides === 0) continue
      const spend = advice.recommended
        ? (advice.dayPassEur ?? 0)
        : rides * advice.singleEur
      transitEur += Math.round(spend * 100) / 100
    }
  }
  const plannedIds = new Set(plan.days.flatMap((d) => d.stops.map((s) => s.poiId)))
  const stopsEur =
    Math.round(
      trip.pois
        .filter((p) => plannedIds.has(p.id) && p.costEur != null)
        .reduce((sum, p) => sum + (p.costEur ?? 0), 0) * 100,
    ) / 100
  const totalEur = Math.round((transitEur + stopsEur) * 100) / 100
  const budgetEur = trip.budgetEur && trip.budgetEur > 0 ? trip.budgetEur : undefined
  const overBudgetEur =
    budgetEur != null && totalEur > budgetEur
      ? Math.round((totalEur - budgetEur) * 100) / 100
      : 0
  return { transitEur, stopsEur, totalEur, budgetEur, overBudgetEur }
}
