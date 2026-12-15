import { useEffect,useState } from 'react';
import { BrowserRouter,Routes,Route,Navigate,Outlet,useLocation } from 'react-router-dom';
import { api } from './api';
import { useDocumentMeta } from './useDocumentMeta';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/public/Home';
import Catalog from './pages/public/Catalog';
import ProductDetail from './pages/public/ProductDetail';
import Track from './pages/public/Track';
import About from './pages/public/About';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import DistributorLayout from './pages/distributor/DistributorLayout';
import { DistributorDashboard,CartPage,CheckoutPage,OrderHistory,OrderDetail } from './pages/distributor/DistributorPages';
import AdminLayout from './pages/admin/AdminLayout';
import { AdminDashboard,AdminProducts,AdminCategories,AdminStock,AdminOrders,AdminOrderDetail,AdminProfile } from './pages/admin/AdminPages';

function PublicLayout(){const [profile,setProfile]=useState(null);useEffect(()=>{api('/company-profile').then(setProfile).catch(()=>{})},[]);const location=useLocation();useEffect(()=>{window.scrollTo(0,0)},[location.pathname]);const pageTitles={'/':'Beranda','/katalog':'Katalog Produk','/lacak':'Lacak Pesanan','/tentang':'Tentang Kami'};const isProductPage=location.pathname.startsWith('/produk/');useDocumentMeta(isProductPage?'':`${pageTitles[location.pathname]||'Brem Suling Gading Renata'} | ${profile?.company_name||'Brem Suling Gading Renata'}`,isProductPage?'':(profile?.seo_description||profile?.about_text),isProductPage?'':(profile?.seo_keywords||'brem madiun, brem suling gading, oleh-oleh madiun'));return <><Navbar/><Outlet/><Footer profile={profile}/></>}
function RequireAuth({roles}){const {user,loading}=useAuth();if(loading)return <div className="route-loading">Memuat akun...</div>;if(!user)return <Navigate to="/masuk" replace/>;if(roles&&!roles.includes(user.role))return <Navigate to={user.role==='admin'?'/admin':'/distributor'} replace/>;return <Outlet/>}
function AuthOnly(){const {user}=useAuth();return user?<Navigate to={user.role==='admin'?'/admin':'/distributor'} replace/>:<Outlet/>}
export default function App(){return <BrowserRouter><Routes><Route element={<PublicLayout/>}><Route path="/" element={<Home/>}/><Route path="/katalog" element={<Catalog/>}/><Route path="/produk/:id" element={<ProductDetail/>}/><Route path="/lacak" element={<Track/>}/><Route path="/tentang" element={<About/>}/></Route><Route element={<AuthOnly/>}><Route path="/masuk" element={<Login/>}/><Route path="/daftar" element={<Register/>}/></Route><Route element={<RequireAuth roles={['distributor','admin']}/>}><Route element={<DistributorLayout/>}><Route path="/distributor" element={<DistributorDashboard/>}/><Route path="/keranjang" element={<CartPage/>}/><Route path="/checkout" element={<CheckoutPage/>}/><Route path="/distributor/pesanan" element={<OrderHistory/>}/><Route path="/distributor/pesanan/:id" element={<OrderDetail/>}/></Route></Route><Route element={<RequireAuth roles={['admin']}/>}><Route path="/admin" element={<AdminLayout/>}><Route index element={<AdminDashboard/>}/><Route path="produk" element={<AdminProducts/>}/><Route path="kategori" element={<AdminCategories/>}/><Route path="stok" element={<AdminStock/>}/><Route path="pesanan" element={<AdminOrders/>}/><Route path="pesanan/:id" element={<AdminOrderDetail/>}/><Route path="profil" element={<AdminProfile/>}/></Route></Route><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter>}
