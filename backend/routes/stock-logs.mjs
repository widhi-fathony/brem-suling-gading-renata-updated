import { Router } from 'express';
import { db } from '../database.mjs';
import { authenticate } from '../middleware/auth.mjs';
import { allowRoles } from '../middleware/role.mjs';
const router=Router();
router.get('/',authenticate,allowRoles('admin'),(req,res)=>{
  let sql=`SELECT sl.*,p.product_name,u.full_name AS admin_name FROM stock_logs sl JOIN products p ON p.id=sl.product_id LEFT JOIN users u ON u.id=sl.admin_id WHERE 1=1`;
  const args=[];
  if(req.query.product_id){sql+=' AND sl.product_id=?';args.push(Number(req.query.product_id));}
  if(req.query.from){sql+=' AND date(sl.created_at)>=date(?)';args.push(req.query.from);}
  if(req.query.to){sql+=' AND date(sl.created_at)<=date(?)';args.push(req.query.to);}
  sql+=' ORDER BY sl.created_at DESC,sl.id DESC LIMIT 300';res.json(db.prepare(sql).all(...args));
});
export default router;
