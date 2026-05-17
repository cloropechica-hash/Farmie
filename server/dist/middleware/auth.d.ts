import { Request, Response, NextFunction } from 'express';
export interface AuthRequest extends Request {
    playerId?: number;
    username?: string;
}
export declare function generateToken(playerId: number, username: string): string;
export declare function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void;
