import { useEffect, useState } from 'react'

export type IabName = 'instagram' | 'tiktok' | 'facebook' | 'x' | 'other' | null

export type CoarseDeviceClass =
  | 'ig_ios'
  | 'ig_android'
  | 'tt_iab'
  | 'other_iab'
  | 'mob_safari'
  | 'mob_chrome'
  | 'mob_other'
  | 'desk_chromium'
  | 'desk_other'

export type DeviceInfo = {
  ready: boolean
  isMobile: boolean
  isIOS: boolean
  isAndroid: boolean
  isIAB: boolean
  iabName: IabName
  isDesktopChromium: boolean
  isMobileChrome: boolean
  canNativeShare: boolean
  canShareFiles: boolean
  coarseClass: CoarseDeviceClass
}

const initialDevice: DeviceInfo = {
  ready: false,
  isMobile: false,
  isIOS: false,
  isAndroid: false,
  isIAB: false,
  iabName: null,
  isDesktopChromium: true,
  isMobileChrome: false,
  canNativeShare: false,
  canShareFiles: false,
  coarseClass: 'desk_chromium',
}

export function detectDevice(): DeviceInfo {
  if (typeof navigator === 'undefined') return initialDevice
  const ua = navigator.userAgent || ''
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  const isIOS = /iPhone|iPod|iPad/i.test(ua) || isIPadOS
  const isAndroid = /Android/i.test(ua)
  const isMobile =
    isIOS || isAndroid || /webOS|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)

  let iabName: IabName = null
  if (/Instagram/i.test(ua)) iabName = 'instagram'
  else if (/BytedanceWebview|TikTok|musical_ly|trill/i.test(ua)) iabName = 'tiktok'
  else if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) iabName = 'facebook'
  else if (/Twitter/i.test(ua)) iabName = 'x'
  else if (/Line\/|Snapchat|LinkedInApp|Reddit|MicroMessenger/i.test(ua)) iabName = 'other'
  else if (isAndroid && /; wv\)/i.test(ua)) iabName = 'other'
  else if (isIOS && !/Safari/i.test(ua) && /AppleWebKit/i.test(ua)) iabName = 'other'

  const isIAB = iabName !== null
  const isFirefox = /Firefox|FxiOS/i.test(ua)
  const isEdge = /Edg\/|EdgiOS|EdgA/i.test(ua)
  const isOpera = /OPR\/|Opera|OPiOS/i.test(ua)
  const isChromeLike = /Chrome\/|Chromium\/|CriOS\/|Brave|Vivaldi|Arc/i.test(ua) || isEdge || isOpera
  const isMobileChrome = isMobile && !isIAB && !isFirefox && /CriOS\/|Chrome\//i.test(ua) && !isEdge && !isOpera
  const isDesktopChromium = !isMobile && !isIAB && !isFirefox && isChromeLike

  const canNativeShare = typeof navigator.share === 'function'
  // Avoid broken WKWebView file-share sheets inside embedded social browsers.
  const canShareFiles = canNativeShare && typeof navigator.canShare === 'function' && !isIAB

  let coarseClass: CoarseDeviceClass
  if (iabName === 'instagram') coarseClass = isIOS ? 'ig_ios' : 'ig_android'
  else if (iabName === 'tiktok') coarseClass = 'tt_iab'
  else if (isIAB) coarseClass = 'other_iab'
  else if (isMobileChrome) coarseClass = 'mob_chrome'
  else if (isMobile && isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua)) {
    coarseClass = 'mob_safari'
  } else if (isMobile) coarseClass = 'mob_other'
  else if (isDesktopChromium) coarseClass = 'desk_chromium'
  else coarseClass = 'desk_other'

  return {
    ready: true,
    isMobile,
    isIOS,
    isAndroid,
    isIAB,
    iabName,
    isDesktopChromium,
    isMobileChrome,
    canNativeShare,
    canShareFiles,
    coarseClass,
  }
}

export function useDevice(): DeviceInfo {
  const [device, setDevice] = useState<DeviceInfo>(initialDevice)
  useEffect(() => {
    setDevice(detectDevice())
  }, [])
  return device
}
