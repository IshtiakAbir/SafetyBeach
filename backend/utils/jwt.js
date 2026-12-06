import jwt from 'jsonwebtoken';

/**
 * Build consistent HttpOnly cookie options for auth tokens.
 * Single-service same-origin architecture allows SameSite=Lax in production and localhost dev.
 */
const getCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction, // HTTPS in production
    sameSite: 'lax', // Strong CSRF protection for same-origin production & localhost dev
  };
};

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

  // HttpOnly Cookie prevents XSS attacks from reading auth tokens
  res.cookie('token', token, {
    ...getCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
  });

  return token;
};

/**
 * Clear authentication cookie
 */
export const clearToken = (res) => {
  res.cookie('token', '', {
    ...getCookieOptions(),
    expires: new Date(0)
  });
};
