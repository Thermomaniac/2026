/**
 * Runs before the triggers are parsed. The plain page shows them before React is ready, and a click then would leave for
 * /sources. It listens on the window, going down, because a React that is halfway ready stops clicks at the document. It keeps
 * that click until the panel says "sources-ready". If it never does, the link is followed after all.
 */
export const HOLD_CLICKS = `(function(){var d=document,held,late;function hold(e){
if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button)return;var a=e.target.closest("[data-source]");if(!a)return;
e.preventDefault();held=a;clearTimeout(late);late=setTimeout(function(){location.href=a.href},4000)}
addEventListener("click",hold,true);d.addEventListener("sources-ready",function(){removeEventListener("click",hold,true);clearTimeout(late);if(held)held.click();held=null})})()`;
