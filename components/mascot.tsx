import Image from "next/image";
import './mascot.css';
export type MascotExpression='happy'|'thinking'|'working'|'success'|'error';
const positions={thinking:'0% 0%',working:'100% 0%',success:'0% 100%',error:'100% 100%'};
const labels={happy:'Lella, assistente AI',thinking:'Lella sta pensando',working:'Lella sta lavorando',success:'Lella, operazione confermata',error:'Lella, attività non riuscita'};
export function Mascot({className='',decorative=false,expression='happy'}:{className?:string;decorative?:boolean;expression?:MascotExpression}){
 if(expression==='happy')return <Image className={`cloud-mascot ${className}`} src="/images/master/mascot.webp" width={600} height={600} sizes="(max-width: 600px) 120px, 220px" alt={decorative?'':labels.happy} aria-hidden={decorative||undefined}/>;
 return <span className={`cloud-mascot lella-expression ${className}`} data-expression={expression} role={decorative?undefined:'img'} aria-label={decorative?undefined:labels[expression]} aria-hidden={decorative||undefined} style={{backgroundPosition:positions[expression]}}/>;
}
