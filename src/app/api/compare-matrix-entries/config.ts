import { CrudTableConfig } from '@/lib/crud';

export const cfg: CrudTableConfig = {
  table: 'compare_matrix_entries',
  pk: ["id"],
  columns: ["user_id","unitid","cip_code","credential_level","program_name","credential_title"],
  searchColumns: ["user_id","unitid","cip_code","program_name","credential_title"],
  joins: "LEFT JOIN usdusers u ON u.id = t.user_id LEFT JOIN schools s ON s.unitid::text = t.unitid::text",
  selectExtra: ", u.display_name AS user_name, s.name AS school_name",
  autoUpdatedAt: false,
};
