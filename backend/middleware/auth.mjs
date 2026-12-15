import jwt from 'jsonwebtoken';

export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Silakan masuk terlebih dahulu' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-ganti-di-env');
    next();
  } catch {
    return res.status(401).json({ message: 'Sesi tidak valid atau telah berakhir' });
  }
}
