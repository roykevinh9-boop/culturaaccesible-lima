package pe.culturaaccesible.infraestructura.jdbc;

import java.sql.Types;
import org.springframework.jdbc.core.SqlParameter;

/** Contratos de entrada de las rutinas; sus sentencias están en database/procedures. */
enum CatalogProcedure {
    LIST_FUNCTIONS("cal_list_functions"),
    CATALOG_CONDITIONS("cal_catalog_conditions"),
    FUNCTION_CONDITIONS("cal_function_conditions", new SqlParameter("p_function_id", Types.BIGINT)),
    SUPPORT_TYPES("cal_support_types"),
    HEALTH("cal_health"),
    CREATE_REPORT("cal_create_report",
        new SqlParameter("p_function_id", Types.BIGINT),
        new SqlParameter("p_condition_id", Types.BIGINT),
        new SqlParameter("p_comment", Types.LONGVARCHAR)),
    ACCOUNT_BY_EMAIL("cal_account_by_email",new SqlParameter("p_email",Types.VARCHAR)),
    CREATE_ACCOUNT("cal_create_account",new SqlParameter("p_name",Types.VARCHAR),new SqlParameter("p_email",Types.VARCHAR),new SqlParameter("p_password_hash",Types.VARCHAR)),
    OPEN_SESSION("cal_open_session",new SqlParameter("p_user_id",Types.BIGINT),new SqlParameter("p_token_hash",Types.VARCHAR),new SqlParameter("p_expires_utc",Types.VARCHAR)),
    ACCOUNT_BY_SESSION("cal_account_by_session",new SqlParameter("p_token_hash",Types.VARCHAR)),
    END_SESSION("cal_end_session",new SqlParameter("p_token_hash",Types.VARCHAR)),
    SAVED_IDS("cal_saved_ids",new SqlParameter("p_user_id",Types.BIGINT)),
    SAVE_FUNCTION("cal_save_function",new SqlParameter("p_user_id",Types.BIGINT),new SqlParameter("p_function_id",Types.BIGINT),new SqlParameter("p_saved",Types.INTEGER)),
    MERGE_VISITS("cal_merge_visits",new SqlParameter("p_user_id",Types.BIGINT),new SqlParameter("p_ids",Types.LONGVARCHAR));

    private final String routineName;
    private final SqlParameter[] parameters;

    CatalogProcedure(String routineName, SqlParameter... parameters) {
        this.routineName = routineName;
        this.parameters = parameters.clone();
    }

    String routineName() { return routineName; }
    SqlParameter[] parameters() { return parameters.clone(); }
}
