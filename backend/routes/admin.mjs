import { Router } from 'express';
import { db } from '../database.mjs';
import { authenticate } from '../middleware/auth.mjs';
import { allowRoles } from '../middleware/role.mjs';
const router=Router();
router.get('/dashboard',authenticate,allowRoles('admin'),(_req,res)=>{
  const counts=db.prepare(`SELECT
    (SELECT COUNT(*) FROM products WHERE is_active=1) AS active_products,
    (SELECT COUNT(*) FROM orders) AS total_orders,
    (SELECT COUNT(*) FROM orders WHERE order_status='Menunggu Konfirmasi') AS pending_orders,
    (SELECT COUNT(*) FROM products WHERE is_active=1 AND stock_qty<=10) AS low_stock_products`).get();
  const month=db.prepare(`SELECT COALESCE(SUM(total_amount),0) AS sales FROM orders WHERE order_status!='Dibatalkan' AND strftime('%Y-%m',created_at)=strftime('%Y-%m','now','localtime')`).get();
  const lowStock=db.prepare(`SELECT id,product_name,stock_qty,min_order_qty FROM products WHERE is_active=1 AND stock_qty<=10 ORDER BY stock_qty`).all();
  const weekly=db.prepare(`SELECT date(created_at) AS day,COALESCE(SUM(total_amount),0) AS sales FROM orders
    WHERE order_status!='Dibatalkan' AND date(created_at)>=date('now','-6 days') GROUP BY date(created_at) ORDER BY day`).all();
  res.json({...counts,monthly_sales:month.sales,low_stock:lowStock,weekly_sales:weekly});
});
export default router;
