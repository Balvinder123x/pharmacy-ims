import * as reportModel from '../models/report.model.js';

/** One call powers the whole dashboard; the four queries run in parallel. */
export const getDashboard = async () => {
  const [summary, monthlySales, categoryDistribution, topSelling] = await Promise.all([
    reportModel.getSummary(),
    reportModel.getMonthlySales(),
    reportModel.getCategoryDistribution(),
    reportModel.getTopSellingMedicines(5),
  ]);

  return { summary, monthlySales, categoryDistribution, topSelling };
};
