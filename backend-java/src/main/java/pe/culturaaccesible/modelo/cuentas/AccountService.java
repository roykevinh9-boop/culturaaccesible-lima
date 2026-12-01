package pe.culturaaccesible.modelo.cuentas;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import pe.culturaaccesible.modelo.puertos.AccountStore;
import pe.culturaaccesible.modelo.puertos.CatalogStore;

@Service
public class AccountService {
    private final AccountStore store;
    private final CatalogStore catalog;
    private final PasswordHasher passwords;
    private final String dummyHash;
    public AccountService(AccountStore store,CatalogStore catalog,PasswordHasher passwords) {
        this.store=store;this.catalog=catalog;this.passwords=passwords;
        this.dummyHash=passwords.hash(SessionTokens.create());
    }
    public AccountRecord register(String name,String email,String password) {
        String display=name.strip();
        if(display.length()<2 || display.length()>80)throw new IllegalArgumentException("Escribe un nombre de 2 a 80 caracteres.");
        if(password.length()<15 || password.length()>128)throw new IllegalArgumentException("Usa una contraseña de 15 a 128 caracteres.");
        try {
            long id=store.create(display,normalizeEmail(email),passwords.hash(password));
            return new AccountRecord(id,display,normalizeEmail(email),null);
        } catch(DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Este correo ya tiene una cuenta. Puedes iniciar sesión.");
        }
    }
    public AccountRecord login(String email,String password) {
        AccountRecord account=store.byEmail(normalizeEmail(email)).orElse(null);
        boolean valid=passwords.matches(password,account==null?dummyHash:account.passwordHash());
        if(account==null || !valid)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Correo o contraseña incorrectos.");
        return account;
    }
    public String openSession(AccountRecord account,String oldToken) {
        String token=SessionTokens.create();
        String expires=LocalDateTime.now(ZoneOffset.UTC).plusHours(8).format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
        store.openSession(account.id(),SessionTokens.hash(token),expires);
        logout(oldToken);
        return token;
    }
    public Optional<AccountRecord> current(String token) {
        return SessionTokens.valid(token)?store.bySession(SessionTokens.hash(token)):Optional.empty();
    }
    public AccountRecord require(String token,String csrf) {
        AccountRecord account=current(token).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Tu sesión venció. Inicia sesión para continuar."));
        if(!SessionTokens.same(SessionTokens.csrf(token),csrf))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Actualiza la página y vuelve a intentarlo.");
        return account;
    }
    public Map<String,Object> summary(AccountRecord account,String token) {
        return Map.of("authenticated",true,"user",Map.of("id",account.id(),"name",account.name(),"email",account.email()),
            "saved_ids",store.savedIds(account.id()),"csrf_token",SessionTokens.csrf(token));
    }
    public Map<String,Object> guest() { return Map.of("authenticated",false,"saved_ids",List.of()); }
    public void logout(String token) { if(SessionTokens.valid(token))store.endSession(SessionTokens.hash(token)); }
    public Map<String,Object> save(AccountRecord account,String token,long functionId,boolean saved) {
        if(catalog.functions().stream().noneMatch(item->((Number)item.get("id")).longValue()==functionId))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"La función ya no está en el catálogo.");
        store.save(account.id(),functionId,saved);return summary(account,token);
    }
    public Map<String,Object> merge(AccountRecord account,String token,List<Long> ids) {
        if(ids.size()>100 || ids.stream().anyMatch(id->id==null || id<=0))throw new IllegalArgumentException("Revisa la lista de funciones guardadas.");
        String value=ids.stream().distinct().map(String::valueOf).collect(java.util.stream.Collectors.joining(",","[","]"));
        store.merge(account.id(),value);return summary(account,token);
    }
    private static String normalizeEmail(String value) { return value.strip().toLowerCase(Locale.ROOT); }
}
