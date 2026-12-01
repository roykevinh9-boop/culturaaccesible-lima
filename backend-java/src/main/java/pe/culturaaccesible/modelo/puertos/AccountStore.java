package pe.culturaaccesible.modelo.puertos;

import java.util.List;
import java.util.Optional;
import pe.culturaaccesible.modelo.cuentas.AccountRecord;

public interface AccountStore {
    Optional<AccountRecord> byEmail(String email);
    long create(String name,String email,String passwordHash);
    void openSession(long userId,String tokenHash,String expiresUtc);
    Optional<AccountRecord> bySession(String tokenHash);
    void endSession(String tokenHash);
    List<Long> savedIds(long userId);
    void save(long userId,long functionId,boolean saved);
    void merge(long userId,String idsJson);
}
