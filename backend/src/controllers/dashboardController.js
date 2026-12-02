import * as dashboardService from '../services/dashboardService.js';

export async function index(req, res) {
  const data = await dashboardService.getDashboard(req.user);
  return res.json({ data });
}
