// Calls back when the person returns to the tab, at most once every fifteen seconds. Use this
// instead of a timer for anything that reaches the database: an idle open tab must cost nothing.
export function onReturn(callback:()=>void,minimumMs=15_000){
  let last=Date.now();
  const check=()=>{
    if(document.visibilityState!=='visible'||Date.now()-last<minimumMs)return;
    last=Date.now();callback();
  };
  window.addEventListener('focus',check);document.addEventListener('visibilitychange',check);
  return()=>{window.removeEventListener('focus',check);document.removeEventListener('visibilitychange',check);};
}
