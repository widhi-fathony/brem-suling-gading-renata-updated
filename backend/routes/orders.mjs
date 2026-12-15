import { Router } from 'express';
import { db } from '../database.mjs';
import { authenticate } from '../middleware/auth.mjs';
import { allowRoles } from '../middleware/role.mjs';
import { createOrder, cancelOrder, updateOrderStatus } from '../rules/orders.mjs';
const router = Router();
const auth = [authenticate, allowRoles('admin','distributor')];
const admin = [authenticate, allowRoles('admin')];
const details = `SELECT o.*, u.full_name AS distributor_name, u.business_name FROM orders o JOIN users u ON u.id=o.distributor_id`;

router.post('/', ...auth, allowDistributor, (req,res) => {
  try {
    const result=createOrder(req.user.id,req.body.shipping_address,req.body.items);
    res.status(201).json({message:'Pesanan berhasil dibuat',...result});
  } catch(e) { res.status(e.status||400).json({message:e.message}); }
});
function allowDistributor(req,res,next) {
  if(req.user.role!=='distributor') return res.status(403).json({message:'Pemesanan hanya dapat dilakukan oleh distributor'});
  next();
}

router.get('/', ...auth, (req,res) => {
  const {status,q}=req.query; let sql=`${details} WHERE 1=1`; const args=[];
  if(req.user.role==='distributor'){sql+=' AND o.distributor_id=?';args.push(req.user.id);}
  if(status){sql+=' AND o.order_status=?';args.push(status);}
  if(q){sql+=' AND o.order_code LIKE ?';args.push(`%${q}%`);}
  sql+=' ORDER BY o.created_at DESC';
  res.json(db.prepare(sql).all(...args));
});
router.get('/:id', ...auth, (req,res) => {
  const id=Number(req.params.id); let sql=`${details} WHERE o.id=?`; const args=[id];
  if(req.user.role==='distributor'){sql+=' AND o.distributor_id=?';args.push(req.user.id);}
  const order=db.prepare(sql).get(...args);
  if(!order) return res.status(404).json({message:'Pesanan tidak ditemukan'});
  const items=db.prepare(`SELECT oi.*,p.product_name,p.image_url FROM order_items oi JOIN products p ON p.id=oi.product_id WHERE oi.order_id=?`).all(id);
  const tracking=db.prepare('SELECT * FROM shipment_tracking WHERE order_id=? ORDER BY created_at,id').all(id);
  res.json({...order,items,tracking});
});
router.put('/:id/cancel', ...auth, (req,res) => {
  try { res.json(cancelOrder(Number(req.params.id),req.user.id,req.user.role==='admin')); }
  catch(e) { res.status(e.status||400).json({message:e.message}); }
});
router.put('/:id/status', ...admin, (req,res) => {
  try { res.json(updateOrderStatus(Number(req.params.id),req.body,req.user.id)); }
  catch(e) { res.status(e.status||400).json({message:e.message}); }
});
export default router;
