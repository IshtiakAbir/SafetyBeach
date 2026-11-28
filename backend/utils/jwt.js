import jwt from 'jsonwebtoken';

/**
 * Generate JWT token and attach it as a secure HttpOnly cookie
 */
export const generateToken = (res, userId) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured.');
  }
  
  const token = jwt.sign({ id: userId }, secret, {
    expiresIn: '7d'
  });

  const isProduction = process.env.NODE_ENV === 'production';

  // HttpOnly Cookie prevents XSS attacks from reading auth tokens
  res.cookie('token', token, {
    httpOnly: true,
    secure: isProduction, // HTTPS in production
    sameSite: isProduction ? 'strict' : 'lax', // Lax for localhost dev
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  return token;
};

/**
 * Clear authentication cookie
 */
export const clearToken = (res) => {
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('token', '', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'strict' : 'lax',
    expires: new Date(0)
  });
};
