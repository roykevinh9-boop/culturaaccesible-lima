package pe.culturaaccesible.infraestructura.jdbc;

import java.util.*;
import org.springframework.stereotype.Repository;
import pe.culturaaccesible.modelo.cuentas.AccountRecord;
import pe.culturaaccesible.modelo.puertos.AccountStore;

@Repository
public class AccountRepository implements AccountStore {
    private final StoredProcedureExecutor procedures;
    public AccountRepository(StoredProcedureExecutor procedures){this.procedures=procedures;}
    private AccountRecord account(Map<String,Object> row){return new AccountRecord(((Number)row.get("id")).longValue(),row.get("name").toString(),row.get("email").toString(),Objects.toString(row.get("password_hash"),null));}
    public Optional<AccountRecord> byEmail(String email){return procedures.execute(CatalogProcedure.ACCOUNT_BY_EMAIL,Map.of("p_email",email)).stream().findFirst().map(this::account);}
    public long create(String name,String email,String hash){return ((Number)procedures.execute(CatalogProcedure.CREATE_ACCOUNT,Map.of("p_name",name,"p_email",email,"p_password_hash",hash)).get(0).get("id")).longValue();}
    public void openSession(long userId,String hash,String expires){procedures.execute(CatalogProcedure.OPEN_SESSION,Map.of("p_user_id",userId,"p_token_hash",hash,"p_expires_utc",expires));}
    public Optional<AccountRecord> bySession(String hash){return procedures.execute(CatalogProcedure.ACCOUNT_BY_SESSION,Map.of("p_token_hash",hash)).stream().findFirst().map(this::account);}
    public void endSession(String hash){procedures.execute(CatalogProcedure.END_SESSION,Map.of("p_token_hash",hash));}
    public List<Long> savedIds(long userId){return procedures.execute(CatalogProcedure.SAVED_IDS,Map.of("p_user_id",userId)).stream().map(row->((Number)row.get("function_id")).longValue()).toList();}
    public void save(long userId,long functionId,boolean saved){procedures.execute(CatalogProcedure.SAVE_FUNCTION,Map.of("p_user_id",userId,"p_function_id",functionId,"p_saved",saved?1:0));}
    public void merge(long userId,String ids){procedures.execute(CatalogProcedure.MERGE_VISITS,Map.of("p_user_id",userId,"p_ids",ids));}
}
