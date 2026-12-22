export const chromeStoreUrl =
  'https://chromewebstore.google.com/detail/internetreceipt/hcdfeccpnkgknjkcbpjaojkdndnohlmn'

export function storeUrl(source: string, medium: string, campaign = 'direct') {
  const url = new URL(chromeStoreUrl)
  url.searchParams.set('utm_source', source)
  url.searchParams.set('utm_medium', medium)
  url.searchParams.set('utm_campaign', campaign)
  return url.href
}
