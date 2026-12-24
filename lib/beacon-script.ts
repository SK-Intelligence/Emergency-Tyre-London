import { CONSENT_KEY } from './google-measurement';
import { OPTOUT_COOKIE, OPTOUT_HASH } from './measurement-gate';

// Server-only: inlined by app/layout.tsx, so it never enters a JS bundle.
/**
 * Inline visit source: sets window.__etlFrom to one word (see VISIT_SOURCES) when a document loads. It lives in page
 * memory, so it survives in-page navigation and is never stored. An ad click id on this address, or on the
 * same-site page that led here, means 'ad'; a later full page load without one is 'site'.
 */
export const VISIT_SOURCE_SCRIPT =
  "try{window.__etlFrom=function(){var c=/[?&](gclid|gbraid|wbraid|gad_source)=/,r=document.referrer,h='',o='';try{var u=new URL(r);h=u.hostname.replace(/^www\\./,'');o=u.origin}catch(x){}var own=o&&o==location.origin;if(c.test(location.search)||own&&c.test(r))return'ad';if(own)return'site';if(!h)return'direct';if(/^(chatgpt\\.com|chat\\.openai\\.com|perplexity\\.ai|copilot\\.microsoft\\.com|gemini\\.google\\.com|claude\\.ai)$/.test(h))return'ai';if(/(^|\\.)(google\\.[a-z.]+|bing\\.com|duckduckgo\\.com|yahoo\\.com|ecosia\\.org)$/.test(h))return'search';if(/(^|\\.)(facebook\\.com|instagram\\.com|tiktok\\.com|x\\.com|t\\.co|linkedin\\.com|youtube\\.com|nextdoor\\.co\\.uk)$/.test(h))return'social';return'referral'}()}catch(x){}";

/**
 * Inline delegated click listener (kept out of the JS bundle): tel: (never 999) -> call_click, wa.me /
 * api.whatsapp.com -> whatsapp_click, mailto: -> email_click, the /call-me-back launcher -> message_click.
 * Private /q/, /drive/ and /track/ pages are skipped. Never touches the link.
 */
export const CLICK_BEACON_SCRIPT =
  "document.addEventListener('click',function(e){try{var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'',t=/^tel:(?!999$)/i.test(h)?'call_click':/^https?:\\/\\/(wa\\.me|api\\.whatsapp\\.com)\\//i.test(h)?'whatsapp_click':/^mailto:/i.test(h)?'email_click':/^\\/call-me-back([?#]|$)/.test(h)?'message_click':'';var p=location.pathname;if(t&&!/^\\/(q|drive|track)\\//.test(p))navigator.sendBeacon('/api/event',JSON.stringify({type:t,path:p,from:window.__etlFrom}))}catch(x){}},{capture:true,passive:true})";

/**
 * Inline AI-referral landing beacon (plan L3.1). Fires only on a fresh navigation (navigation timing type
 * 'navigate'; if the API is missing it still fires), so reloads and back/forward are not re-counted.
 * Exact-host match against a space-delimited list (no suffix matching, so chatgpt.com.evil.io and
 * evilchatgpt.com never match). The bucket is the listed host minus "www." up to its first dot;
 * replace('t.o','tgpt.o') turns chat.openai.com into chatgpt.openai.com (no other listed host has "t.o"). utm_source=chatgpt.com is the only tagged source (others need a cited
 * vendor source). Sends just {type, path, src}: the raw referrer and user agent never leave the
 * browser. No match -> no network call. /q/ pages skipped (/drive and /track are only ever opened from
 * dispatch links, never from an AI referrer, and the beacon carries no coordinates either way). Blind spots: bing.com (Copilot-in-Bing)
 * and google.com (AI Overviews / AI Mode) look like organic search.
 */
export const AI_REFERRAL_SCRIPT =
  "try{var n,s,h,p=location.pathname;try{n=performance.getEntriesByType('navigation')[0]}catch(x){}try{h=new URL(document.referrer).hostname}catch(x){}if(~' chatgpt.com www.chatgpt.com chat.openai.com perplexity.ai www.perplexity.ai copilot.microsoft.com gemini.google.com claude.ai www.claude.ai '.indexOf(' '+h+' '))s=h.replace('www.','').replace('t.o','tgpt.o').split('.')[0];else if(/[?&]utm_source=chatgpt\\.com(&|$)/.test(location.search))s='chatgpt';if(s&&(!n||n.type=='navigate')&&p.indexOf('/q/'))navigator.sendBeacon('/api/event',JSON.stringify({type:'ai_landing',path:p,src:s}))}catch(x){}";

/**
 * Inline <head> script: a returning visitor (stored choice, opt-out cookie or opt-out hash; same rules as
 * readStoredConsent) gets html[data-consent=set], and globals.css hides the first-visit banner before first paint,
 * so the hero never jumps when the banner unmounts after hydration.
 */
export const CONSENT_SEEN_SCRIPT =
  `(function(){var d=document.documentElement,s=0;try{s=location.hash==${JSON.stringify(OPTOUT_HASH)}||(';'+document.cookie.replace(/ /g,'')+';').indexOf(${JSON.stringify(';' + OPTOUT_COOKIE + '=1;')})>-1}catch(x){}if(!s)try{var v=localStorage.getItem(${JSON.stringify(CONSENT_KEY)});s=v=='accepted'||v=='rejected'}catch(x){}if(s)d.dataset.consent='set'})()`;
