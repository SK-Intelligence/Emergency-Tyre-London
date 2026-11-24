// Server-only: inlined by app/layout.tsx, so it never enters a JS bundle.
/**
 * Inline delegated click listener (kept out of the JS bundle). Mirrors trackEvent(): tel: -> call_click,
 * wa.me / api.whatsapp.com -> whatsapp_click; private /q/ pages are skipped. Never touches the link.
 */
export const CLICK_BEACON_SCRIPT =
  "document.addEventListener('click',function(e){try{var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'',t=/^tel:/i.test(h)?'call_click':/^https?:\\/\\/(wa\\.me|api\\.whatsapp\\.com)\\//i.test(h)?'whatsapp_click':'';var p=location.pathname;if(t&&p.indexOf('/q/')!==0)navigator.sendBeacon('/api/event',JSON.stringify({type:t,path:p}))}catch(x){}},{capture:true,passive:true})";

/**
 * Inline AI-referral landing beacon (plan L3.1). Runs once per page load. Exact-host map only (no
 * suffix matching, so chatgpt.com.evil.io and evilchatgpt.com never match); utm_source=chatgpt.com is
 * the only tagged source (others need a cited vendor source). Sends just {type, path, src}: the raw
 * referrer and user agent never leave the browser. No match -> no network call. /q/ pages skipped.
 * Blind spots: bing.com (Copilot-in-Bing) and google.com (AI Overviews / AI Mode) look like organic search.
 */
export const AI_REFERRAL_SCRIPT =
  "try{var m={'chatgpt.com':'chatgpt','www.chatgpt.com':'chatgpt','chat.openai.com':'chatgpt','perplexity.ai':'perplexity','www.perplexity.ai':'perplexity','copilot.microsoft.com':'copilot','gemini.google.com':'gemini','claude.ai':'claude','www.claude.ai':'claude'},h='',p=location.pathname;try{h=new URL(document.referrer).hostname}catch(x){}var s={}.hasOwnProperty.call(m,h)?m[h]:new URLSearchParams(location.search).get('utm_source')==='chatgpt.com'?'chatgpt':'';if(s&&p.indexOf('/q/')!==0)navigator.sendBeacon('/api/event',JSON.stringify({type:'ai_landing',path:p,src:s}))}catch(x){}";
