import { CrudTableConfig } from '@/lib/crud';

export const cfg: CrudTableConfig = {
  table: 'scorecard_release',
  pk: ["id"],
  columns: ["id","release_date","retrieved_on","verified_on","source_url","release_summary"],
  searchColumns: ["release_summary","source_url"],
  joins: "",
  selectExtra: "",
  autoUpdatedAt: false,
};
