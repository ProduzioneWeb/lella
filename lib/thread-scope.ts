/** Legacy unscoped activity belongs only in the original main conversation. */
export function inThread(item:{threadId?:string},threadId:string){return (item.threadId||'main')===threadId;}
