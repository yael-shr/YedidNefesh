import * as authService from '../services/authService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

const getRefreshCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    path: '/',
  };
};

const setRefreshTokenCookie = (res, refreshToken) => {
  res.cookie('refreshToken', refreshToken, {
    ...getRefreshCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 ימים
  });
};

export const register = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await authService.registerUser(req.body);
    setRefreshTokenCookie(res, refreshToken);
    return sendSuccess(res, { accessToken, user }, 201);
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await authService.loginUser(req.body);
    setRefreshTokenCookie(res, refreshToken);
    return sendSuccess(res, { accessToken, user }, 200);
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) {
      return sendSuccess(res, { accessToken: null }, 200);
    }
    const { accessToken } = await authService.refreshUserToken(token);
    return sendSuccess(res, { accessToken }, 200);
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    res.clearCookie('refreshToken', getRefreshCookieOptions());
    return sendSuccess(res, { message: 'התנתקת בהצלחה מהמערכת' }, 200);
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    await authService.forgotPassword(req.body.email);
    return sendSuccess(res, { message: 'אם האימייל קיים במערכת, נשלח אליו קישור לאיפוס סיסמה' }, 200);
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    await authService.resetPassword(req.params.token, req.body.password);
    return sendSuccess(res, { message: 'הסיסמה עודכנה בהצלחה' }, 200);
  } catch (err) {
    next(err);
  }
};
