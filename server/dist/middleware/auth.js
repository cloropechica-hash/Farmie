import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'farm-game-secret';
export function generateToken(playerId, username) {
    return jwt.sign({ playerId, username }, JWT_SECRET, { expiresIn: '7d' });
}
export function authMiddleware(req, res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        res.status(401).json({ error: 'No token provided' });
        return;
    }
    const token = header.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.playerId = decoded.playerId;
        req.username = decoded.username;
        next();
    }
    catch {
        res.status(401).json({ error: 'Invalid token' });
    }
}
//# sourceMappingURL=auth.js.map