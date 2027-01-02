// Best effort cross-process abort. Durable DB fencing remains the authority.
// Each probe opens a database connection, so the interval trades how soon a stop issued from
// another request is noticed against connections per answer. A stop on the answer's own stream
// still aborts at once.
export const RUN_MONITOR_INTERVAL_MS=3000;
export function startRunMonitor(probe:()=>Promise<boolean>,incoming:AbortSignal,deadlineAt:number,intervalMs=RUN_MONITOR_INTERVAL_MS) {
 const controller=new AbortController();let checking=false,stopped=false;
 const stop=()=>{stopped=true;clearInterval(timer);clearTimeout(deadline);};
 const timer=setInterval(()=>{
  if(checking||stopped||controller.signal.aborted||incoming.aborted)return;
  checking=true;
  void probe().then(active=>{if(!active&&!stopped)controller.abort();},()=>{if(!stopped)controller.abort();}).finally(()=>{checking=false;});
 },intervalMs);
 const deadline=setTimeout(()=>controller.abort(),Math.max(0,deadlineAt-Date.now()));
 timer.unref?.();deadline.unref?.();
 return {signal:AbortSignal.any([incoming,controller.signal]),stop};
}
