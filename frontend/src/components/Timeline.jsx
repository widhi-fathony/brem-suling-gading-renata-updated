import { Check } from 'lucide-react';
import { dateTime } from '../api';
export default function Timeline({items=[]}) { return <div className="timeline">{items.map((item,index)=><div className="timeline-item" key={item.id||`${item.tracking_status}-${index}`}><div className={`timeline-dot ${index===items.length-1?'active':'done'}`}><Check size={12}/></div><div className="timeline-content"><strong>{item.tracking_status}</strong><p>{item.status_note||'Status pesanan diperbarui.'}</p><small>{dateTime(item.created_at)}</small></div></div>)}</div>; }
