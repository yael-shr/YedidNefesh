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

export const listUsersHandler = async (req, res, next) => {
  try {
    const result = await adminService.listUsersForAdmin({
      email: req.query.email,
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
    });

    return sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
};

export const listCampaignsHandler = async (req, res, next) => {
  try {
    const campaigns = await adminService.listCampaignsForAdmin({
      status: req.query.status,
    });
    return sendSuccess(res, { campaigns }, 200);
  } catch (err) {
    next(err);
  }
};

export const reviewCampaignHandler = async (req, res, next) => {
  try {
    const campaign = await adminService.reviewCampaign(
      req.params.id,
      req.user._id,
      {
        status: req.body.status,
        rejectionReason: req.body.rejectionReason,
        reason: req.body.reason,
      }
    );
    return sendSuccess(res, { campaign }, 200);
  } catch (err) {
    next(err);
  }
};

export const listReportsHandler = async (req, res, next) => {
  try {
    const reports = await adminService.listReportsForAdmin({
      status: req.query.status,
    });
    return sendSuccess(res, { reports }, 200);
  } catch (err) {
    next(err);
  }
};

export const resolveReportHandler = async (req, res, next) => {
  try {
    const report = await adminService.resolveReport(
      req.params.id,
      req.user._id,
      { action: req.body.action }
    );
    return sendSuccess(res, { report }, 200);
  } catch (err) {
    next(err);
  }
};

export const listChannelsHandler = async (req, res, next) => {
  try {
    const result = await adminService.listChannelsForAdmin({
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
    });
    return sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
};

export const updateChannelStatusHandler = async (req, res, next) => {
  try {
    const channel = await adminService.updateChannelBlockStatus(
      req.params.id,
      req.user._id,
      {
        isBlocked: req.body.isBlocked,
        blockedReason: req.body.blockedReason,
      }
    );
    return sendSuccess(res, { channel }, 200);
  } catch (err) {
    next(err);
  }
};