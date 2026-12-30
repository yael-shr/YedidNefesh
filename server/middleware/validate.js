import mongoose from 'mongoose';
import { AppError } from '../utils/responseEnvelope.js';

const getValue = (source, key) =>
  typeof key === 'string' && key.includes('.')
    ? key.split('.').reduce((value, segment) => value?.[segment], source)
    : source?.[key];

export const validateRequest = ({
  body = {},
  params = {},
  query = {},
} = {}) => (req, res, next) => {
  const rules = { body, params, query };

  for (const [sourceName, sourceRules] of Object.entries(rules)) {
    for (const [key, rule] of Object.entries(sourceRules)) {
      const value = getValue(req[sourceName], key);

      if (rule.required && (value === undefined || value === null || value === '')) {
        return next(new AppError(`חסר שדה חובה: ${key}`, 400, 'VALIDATION_ERROR'));
      }

      if (value !== undefined && value !== null && rule.objectId) {
        if (!mongoose.Types.ObjectId.isValid(String(value))) {
          return next(new AppError(`מזהה לא תקין: ${key}`, 400, 'VALIDATION_ERROR'));
        }
      }

      if (value !== undefined && value !== null && rule.type) {
        const typeMatches =
          rule.type === 'string' ? typeof value === 'string'
            : rule.type === 'number' ? !Number.isNaN(Number(value))
              : rule.type === 'boolean'
                ? typeof value === 'boolean' || ['true', 'false'].includes(String(value))
                : true;

        if (!typeMatches) {
          return next(new AppError(`סוג קלט לא תקין: ${key}`, 400, 'VALIDATION_ERROR'));
        }
      }

      if (typeof value === 'string' && rule.maxLength && value.length > rule.maxLength) {
        return next(new AppError(`אורך קלט חורג: ${key}`, 400, 'VALIDATION_ERROR'));
      }

      if (
        rule.email &&
        typeof value === 'string' &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      ) {
        return next(new AppError(`כתובת דוא"ל לא תקינה: ${key}`, 400, 'VALIDATION_ERROR'));
      }
    }
  }

  return next();
};
