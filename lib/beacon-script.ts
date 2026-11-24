// Server-only: inlined by app/layout.tsx, so it never enters a JS bundle.
/**
 * Inline delegated click listener (kept out of the JS bundle). Mirrors trackEvent(): tel: -> call_click,
 * wa.me / api.whatsapp.com -> whatsapp_click; private /q/ pages are skipped. Never touches the link.
 */
export const CLICK_BEACON_SCRIPT =
  "document.addEventListener('click',function(e){try{var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'',t=/^tel:/i.test(h)?'call_click':/^https?:\\/\\/(wa\\.me|api\\.whatsapp\\.com)\\//i.test(h)?'whatsapp_click':'';var p=location.pathname;if(t&&p.indexOf('/q/')!==0)navigator.sendBeacon('/api/event',JSON.stringify({type:t,path:p}))}catch(x){}},{capture:true,passive:true})";
