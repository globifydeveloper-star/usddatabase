import { CrudTableConfig } from '@/lib/crud';

export const cfg: CrudTableConfig = {
  table: 'scorecard_data_vintage',
  pk: ["metric"],
  columns: ["metric","scorecard_field","data_year","db_location","notes"],
  searchColumns: ["metric","scorecard_field","db_location","notes"],
  joins: "",
  selectExtra: "",
  autoUpdatedAt: false,
};
