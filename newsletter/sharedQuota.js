import { OC_DAILY_EMAIL_LIMIT } from './manualLimits.js'
import { campaignOutcomes } from './campaignOutcomes.js'

export function manualSendCount(draftCount, campaigns, day) {
  const start = Date.parse(day + 'T00:00:00Z'), end = start + 86400000
  return draftCount + campaigns.reduce((total, campaign) => {
    if (campaign.segment?.source === 'newsletter') return total
    return total + [...campaignOutcomes(campaign.sent).values()].filter(value => {
      const time = Date.parse(value)
      return time >= start && time < end
    }).length
  }, 0)
}

export const dailyEmailLimitMessage = `OC’s ${OC_DAILY_EMAIL_LIMIT}-per-day email limit has been reached. The allowance resets at midnight UTC.`
