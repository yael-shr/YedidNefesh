import * as adminService from '../services/adminService.js';
import { sendSuccess } from '../utils/responseEnvelope.js';

export const updateUserStatusHandler = async (req, res, next) => {
  try {
    const user = await adminService.updateUserBlockStatus(
      req.params.id,
      req.user._id,
      {
        isAccountBlocked: req.body.isAccountBlocked,
        blockReasonDetails: req.body.blockReasonDetails,
      }
    );

    return sendSuccess(res, { user }, 200);
  } catch (err) {
    next(err);
  }
};