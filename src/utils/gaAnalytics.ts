/**
 * Lightweight GA4 automation flagging helper.
 * Flags obvious headless automation sessions via `traffic_type: 'suspected_bot'`
 * so they can be isolated in GA4 without blocking, delaying, or dropping real traffic.
 */

const BOT_FLAG_KEY = 'hh_suspected_bot';
const HEADLESS_UA_REGEX = /HeadlessChrome|PhantomJS|Playwright|Puppeteer|Selenium|WebDriver|Lighthouse|GTmetrix|Pingdom|UptimeRobot|Bytespider|Meta-ExternalAgent|curl\/|python-requests|Scrapy|Go-http-client/i;

export function isSuspectedBotSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.sessionStorage.getItem(BOT_FLAG_KEY) === '1') {
      return true;
    }
  } catch {
    // Ignore storage access errors in strict privacy modes
  }

  const isWebDriver = typeof navigator !== 'undefined' && navigator.webdriver === true;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isHeadlessUa = HEADLESS_UA_REGEX.test(ua);

  if (isWebDriver || isHeadlessUa) {
    try {
      window.sessionStorage.setItem(BOT_FLAG_KEY, '1');
    } catch {
      // Ignore storage access errors
    }
    return true;
  }

  return false;
}

export function trackGaEvent(
  eventName: string,
  params: Record<string, unknown> = {}
): void {
  if (typeof window === 'undefined') return;
  const gtagFn = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtagFn !== 'function') return;

  if (isSuspectedBotSession()) {
    gtagFn('event', eventName, { ...params, traffic_type: 'suspected_bot' });
    return;
  }

  gtagFn('event', eventName, params);
}
