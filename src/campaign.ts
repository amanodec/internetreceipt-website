// Shared by Pages Functions and the site. Only public, reusable marketing labels belong here.
export const campaigns = {
  utm_source: ['instagram', 'youtube'],
  utm_medium: ['organic_social', 'paid_social', 'social', 'organic', 'video', 'paid_video', 'shorts', 'reels'],
  utm_campaign: ['phase1', 'launch', 'night_owl_reel', 'night_owl_short', 'instagram_reel', 'youtube_short'],
}

export type Campaign = Record<keyof typeof campaigns, string>
export const campaignKeys = Object.keys(campaigns) as (keyof Campaign)[]

// Treat a campaign as one unit. Never assemble a partial or ambiguous attribution.
export function readCampaign(params: URLSearchParams): Campaign | undefined {
  const result = {} as Campaign
  for (const key of campaignKeys) {
    const values = params.getAll(key)
    if (values.length !== 1 || !campaigns[key].includes(values[0])) return
    result[key] = values[0]
  }
  return result
}

const entryPoints = [
  'home_hero', 'home_header', 'home_final', 'home_menu', 'editor_bridge', 'wrapped_bridge',
  'quiz_nav', 'quiz_result', 'handoff',
]

export function entryPoint(params: URLSearchParams) {
  const values = params.getAll('src')
  return values.length === 1 && entryPoints.includes(values[0]) ? values[0] : 'direct'
}

const actions = new Set([
  ...entryPoints, 'direct', 'home', 'friend_ref', 'fresh', 'card_caption_copy',
  'native_share', 'copy_link', 'quiz_bet', 'quiz_bet_copy', 'personality_desk_cws',
  'primary_share', 'share_fallback_copy', 'ics', 'get_desk', 'desk_other_copy',
  'get_desk_other', 'primary_copy', 'secondary_copy', 'get_mob_cws',
  'original', 'midnight', 'terminal',
  ...['share', 'hold', 'dl'].flatMap(action =>
    ['story', 'portrait', 'square'].map(format => action + '_' + format)),
])

export function isAction(value: unknown): value is string {
  return typeof value === 'string' && actions.has(value)
}
