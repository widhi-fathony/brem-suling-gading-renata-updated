import { useEffect,useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search,PackageCheck,Truck } from 'lucide-react';
import { api } from '../../api';
import Timeline from '../../components/Timeline';
import StatusBadge from '../../components/StatusBadge';
export default function Track() {
  const [params]=useSearchParams();const [code,setCode]=useState(params.get('kode')||''),[data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(false);
  async function lookup(value=code){if(!value.trim())return setError('Masukkan kode pesanan terlebih dahulu');setLoading(true);setError('');setData(null);try{setData(await api(`/tracking/${encodeURIComponent(value.trim())}`))}catch(e){setError(e.message)}finally{setLoading(false)}}
  useEffect(()=>{const initial=params.get('kode');if(initial)lookup(initial)},[]);
  return <main className="container page-section narrow-page"><div className="page-heading centered"><div className="section-kicker">INFORMASI PENGIRIMAN</div><h1>Lacak perjalanan<br/><em>pesanan Anda.</em></h1><p>Masukkan kode pesanan untuk melihat status terbaru pengiriman.</p></div><form className="track-search" onSubmit={e=>{e.preventDefault();lookup()}}><label htmlFor="order-code">Kode Pesanan</label><div><input id="order-code" value={code} onChange={e=>setCode(e.target.value)} placeholder="Contoh: BRM-20261215-ABC123"/><button className="btn btn-primary" disabled={loading}><Search size={17}/>{loading?'Mencari':'Lacak'}</button></div></form>{error&&<div className="notice error">{error}</div>}{data&&<section className="tracking-result"><div className="tracking-head"><div><small>KODE PESANAN</small><h2>{data.order_code}</h2></div><StatusBadge status={data.order_status}/></div><div className="tracking-ship"><div><Truck/><span>Kurir<strong>{data.courier_name||'Belum ditentukan'}</strong></span></div><div><PackageCheck/><span>Nomor Resi<strong>{data.tracking_number||'Belum tersedia'}</strong></span></div></div><h3>Perjalanan Pesanan</h3><Timeline items={data.timeline}/></section>}<div className="privacy-note">Demi keamanan, halaman publik hanya menampilkan status pengiriman dan tidak menampilkan nama, alamat, atau total pembayaran.</div></main>;
}
