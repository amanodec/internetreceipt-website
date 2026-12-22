import { useSyncExternalStore } from 'react'
import { readCampaign } from './campaign'

export const chromeStoreUrl =
  'https://chromewebstore.google.com/detail/internetreceipt/hcdfeccpnkgknjkcbpjaojkdndnohlmn'

export function storeUrl(source: string, medium: string) {
  const url = new URL(chromeStoreUrl)
  url.searchParams.set('utm_source', source)
  url.searchParams.set('utm_medium', medium)
  url.searchParams.set('utm_campaign', 'direct')
  return url.href
}

// Each route is a full document navigation. Use an empty snapshot during prerender/hydration.
const subscribe = () => () => {}
export function useCampaignLink() {
  const search = useSyncExternalStore(subscribe, () => location.search, () => '')
  const campaign = readCampaign(new URLSearchParams(search))
  return (href: string) => {
    if (!campaign) return href
    const url = new URL(href, location.origin)
    if (url.origin !== location.origin && url.origin + url.pathname !== chromeStoreUrl) return href
    for (const [key, value] of Object.entries(campaign)) url.searchParams.set(key, value)
    return href.startsWith('/') ? url.pathname + url.search + url.hash : url.href
  }
}
