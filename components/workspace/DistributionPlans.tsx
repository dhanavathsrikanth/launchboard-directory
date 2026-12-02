import Link from 'next/link';
import { ArrowRight, Check, Compass, Globe, Layers3 } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';

const plans=[
 {name:'Starter',key:'directories-starter',icon:Compass,description:'A focused first distribution pass.',features:['First campaign request','Focused distribution scope','Team review before payment']},
 {name:'Pro',key:'directories-pro',icon:Layers3,description:'A broader campaign for a growing product.',features:['Broader campaign request','Scope tailored to your product','Team review before payment']},
 {name:'Premium',key:'directories-premium',icon:Globe,description:'A tailored plan across relevant categories.',features:['Tailored distribution request','Relevant category planning','Team review before payment']},
];
export function DistributionPlans({selected}:{selected?:string}) {
 return <div className="workspace-service-grid">{plans.map(p=><Card key={p.key} className={'ws-plan '+(selected===p.key?'is-selected':'')}><div className="ws-plan-top"><span className="ws-plan-icon"><p.icon size={20} aria-hidden="true"/></span>{selected===p.key&&<Badge variant="secondary"><Check size={12}/>Selected</Badge>}</div><h2>{p.name}</h2><p>{p.description}</p><ul>{p.features.map(f=><li key={f}><Check size={13} aria-hidden="true"/>{f}</li>)}</ul><span className="ws-plan-pricing">Pricing confirmed after review</span><Button asChild variant={selected===p.key?'default':'outline'}><Link href={'/dashboard/directory-submissions?plan='+p.key+'#request'} aria-current={selected===p.key?'true':undefined}>{selected===p.key?'Continue with '+p.name:'Choose '+p.name}<ArrowRight size={14}/></Link></Button></Card>)}</div>;
}
