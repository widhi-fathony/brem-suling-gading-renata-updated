import { Router } from 'express';
import { db } from '../database.mjs';
const router=Router();
router.get('/:order_code',(req,res)=>{
  const order=db.prepare('SELECT id,order_code,order_status,courier_name,tracking_number,created_at,updated_at FROM orders WHERE order_code=?').get(String(req.params.order_code).trim());
  if(!order) return res.status(404).json({message:'Kode pesanan tidak ditemukan'});
  const timeline=db.prepare(`SELECT tracking_status,status_note,courier_name,tracking_number,created_at FROM shipment_tracking WHERE order_id=? ORDER BY created_at,id`).all(order.id);
  res.json({order_code:order.order_code,order_status:order.order_status,courier_name:order.courier_name,tracking_number:order.tracking_number,timeline});
});
export default router;
