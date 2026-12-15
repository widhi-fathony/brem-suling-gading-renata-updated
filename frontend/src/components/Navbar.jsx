import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, Menu, X, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
export default function Navbar() {
  const { user, logout } = useAuth(); const { count } = useCart(); const [open,setOpen]=useState(false); const navigate=useNavigate();
  const dashboard=user?.role==='admin'?'/admin':'/distributor';
  return <header className="site-header"><div className="container nav-inner">
    <Link to="/" className="brand" onClick={()=>setOpen(false)}><img className="brand-logo" src="/img/logo%20brem.png" alt="Logo Brem Suling Gading Renata"/><span>Brem Suling<small>Gading Renata · Madiun</small></span></Link>
    <button className="icon-btn mobile-menu" aria-label="Buka menu" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    <nav className={open?'nav-links open':'nav-links'}>
      <NavLink to="/" onClick={()=>setOpen(false)}>Beranda</NavLink><NavLink to="/katalog" onClick={()=>setOpen(false)}>Katalog</NavLink><NavLink to="/tentang" onClick={()=>setOpen(false)}>Tentang Kami</NavLink><NavLink to="/lacak" onClick={()=>setOpen(false)}>Lacak Pesanan</NavLink>
      {user ? <><Link to={dashboard} className="nav-account"><UserRound size={16}/>{user.full_name.split(' ')[0]}</Link><button className="btn btn-outline btn-small" onClick={()=>{logout();setOpen(false);navigate('/')}}>Keluar</button></> : <><Link to="/masuk" className="nav-login">Masuk</Link><Link to="/daftar" className="btn btn-primary btn-small">Daftar Distributor</Link></>}
      {user?.role==='distributor'&&<Link to="/keranjang" className="cart-link"><ShoppingBag size={17}/> Keranjang <b>{count}</b></Link>}
    </nav>
  </div></header>;
}
