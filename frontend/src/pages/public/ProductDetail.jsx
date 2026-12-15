import { useEffect,useState } from 'react';
import { Link,useNavigate,useParams } from 'react-router-dom';
import { ArrowLeft,ShoppingCart,Store } from 'lucide-react';
import { api,money } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { StockLabel } from '../../components/ProductCard';
import { useDocumentMeta } from '../../useDocumentMeta';
export default function ProductDetail() {
  const {id}=useParams(),[product,setProduct]=useState(null),[quantity,setQuantity]=useState(1),[error,setError]=useState(''),[shopeeUrl,setShopeeUrl]=useState('https://shopee.co.id/bremsulinggading_renata#product_list');
  const {user}=useAuth();const cart=useCart();const notify=useToast();const navigate=useNavigate();
  useEffect(()=>{api(`/products/${id}`).then(p=>{setProduct(p);setQuantity(p.min_order_qty)}).catch(e=>setError(e.message));api('/company-profile').then(p=>setShopeeUrl((p.shopee_url && p.shopee_url !== 'https://shopee.co.id/' ? p.shopee_url : 'https://shopee.co.id/bremsulinggading_renata#product_list'))).catch(()=>{})},[id]);
  useDocumentMeta(product ? `${product.product_name} | Brem Suling Gading Renata` : 'Detail Produk | Brem Suling Gading Renata', product?.description || 'Brem padat original khas Madiun.', 'brem madiun, brem original');
  if(error)return <main className="container page-section"><div className="empty-state"><h2>{error}</h2><Link to="/katalog" className="btn btn-outline">Kembali ke Katalog</Link></div></main>;
  if(!product)return <main className="container page-section"><div className="skeleton detail-skeleton"/></main>;
  function add(){if(!user){navigate('/masuk');return}if(user.role!=='distributor'){notify('Pemesanan hanya tersedia untuk akun distributor','error');return}if(quantity<product.min_order_qty||quantity>product.stock_qty){notify('Periksa batas minimal dan stok produk','error');return}cart.add(product,quantity);notify('Produk ditambahkan ke keranjang');navigate('/keranjang')}
  return <main className="container page-section"><Link to="/katalog" className="back-link"><ArrowLeft size={16}/> Kembali ke Katalog</Link><div className="detail-grid"><div className="detail-image">{product.image_url?<img src={product.image_url} alt={product.product_name}/>:<div className="product-placeholder large"><span>SR</span><small>Brem Original · Madiun</small></div>}</div><div className="detail-copy"><div className="section-kicker">{product.category_name}</div><h1>{product.product_name}</h1><p>{product.description||'Brem padat original khas Madiun, diproduksi dengan menjaga cita rasa tradisional.'}</p><div className="detail-stock"><StockLabel stock={product.stock_qty}/><span>Stok tersedia: <b>{product.stock_qty}</b></span></div><div className="detail-price"><small>Harga grosir / unit</small><strong>{money(product.distributor_price)}</strong><span>Minimal pemesanan {product.min_order_qty} pcs</span></div>{product.stock_qty>0&&<div className="purchase-row"><label>Jumlah<input type="number" min={product.min_order_qty} max={product.stock_qty} value={quantity} onChange={e=>setQuantity(Number(e.target.value))}/></label><button className="btn btn-primary" onClick={add}><ShoppingCart size={17}/> Tambah ke Keranjang</button></div>}{product.stock_qty===0&&<div className="notice warning">Stok sedang habis. Produk belum dapat dipesan.</div>}{!user&&<p className="login-hint">Sudah menjadi mitra? <Link to="/masuk">Masuk untuk memesan</Link></p>}{user?.role==='admin'&&<p className="login-hint">Akun admin tidak dapat melakukan pemesanan distributor.</p>}<a href={shopeeUrl} target="_blank" rel="noreferrer" className="shopee-link"><Store size={16}/> Beli Eceran di Shopee ↗</a></div></div></main>;
}
