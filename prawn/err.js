window.addEventListener('error',function(e){var d=document.getElementById('err');if(d)d.textContent+='\n'+(e.message||e)+' @'+(e.filename||'')+':'+(e.lineno||'')+':'+(e.colno||'');});
window.addEventListener('unhandledrejection',function(e){var d=document.getElementById('err');if(d)d.textContent+='\n'+(e.reason&&e.reason.stack||e.reason);});
