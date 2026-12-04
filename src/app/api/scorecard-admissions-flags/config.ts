import { CrudTableConfig } from '@/lib/crud';

export const cfg: CrudTableConfig = {
  table: 'scorecard_admissions_flags',
  pk: ["unitid"],
  columns: ["unitid","open_admissions_policy","test_requirements_api","admission_rate_api","fetched_on"],
  searchColumns: ["unitid"],
  joins: "LEFT JOIN schools s ON s.unitid::text = t.unitid::text",
  selectExtra: ", s.name AS school_name",
  autoUpdatedAt: false,
};
