import { CrudTableConfig } from '@/lib/crud';

export const cfg: CrudTableConfig = {
  table: 'school_federal_aid_status',
  pk: ["unitid"],
  columns: ["unitid","title_iv_eligibility_type","pell_grant_rate","ftft_federal_loan_rate","federal_aid_status","fetched_on"],
  searchColumns: ["unitid","federal_aid_status"],
  joins: "LEFT JOIN schools s ON s.unitid::text = t.unitid::text",
  selectExtra: ", s.name AS school_name",
  autoUpdatedAt: false,
};
