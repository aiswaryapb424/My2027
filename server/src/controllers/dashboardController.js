import { asyncHandler } from '../utils/apiError.js';
import { getDashboardSummary, searchUserContent } from '../services/dashboardService.js';

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary(req.user);
  res.status(200).json({
    success: true,
    data: summary,
  });
});

export const searchDashboard = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const results = await searchUserContent(req.user._id, q);
  res.status(200).json({
    success: true,
    data: results,
  });
});
