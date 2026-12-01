package pe.culturaaccesible.modelo.cuentas;

import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import pe.culturaaccesible.modelo.puertos.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AccountServiceTest {
    private final AccountStore store=mock(AccountStore.class);
    private final CatalogStore catalog=mock(CatalogStore.class);
    private final PasswordHasher passwords=mock(PasswordHasher.class);
    private AccountService service(){when(passwords.hash(anyString())).thenReturn("protected-hash");return new AccountService(store,catalog,passwords);}
    @Test void normalizesEmailAndStoresOnlyTheHash(){
        var service=service();when(store.create(anyString(),anyString(),anyString())).thenReturn(4L);
        var account=service.register("  Persona de prueba  "," A@Example.test ","Frase de prueba larga");
        verify(store).create("Persona de prueba","a@example.test","protected-hash");assertNull(account.passwordHash());
    }
    @Test void unknownAccountsStillPerformAPasswordComparison(){
        var service=service();when(store.byEmail(anyString())).thenReturn(Optional.empty());
        assertThrows(ResponseStatusException.class,()->service.login("x@example.test","contraseña incorrecta"));
        verify(passwords).matches("contraseña incorrecta","protected-hash");
    }
    @Test void sessionTokensAreRandomAndOnlyTheirHashesReachTheStore(){
        var service=service();var account=new AccountRecord(8,"Ejemplo","a@example.test",null);
        String first=service.openSession(account,null),second=service.openSession(account,first);
        assertNotEquals(first,second);assertTrue(SessionTokens.valid(first));assertNotEquals(first,SessionTokens.hash(first));
        verify(store).endSession(SessionTokens.hash(first));
        verify(store,times(2)).openSession(eq(8L),argThat(hash->hash.length()==64),anyString());
    }
    @Test void csrfMustMatchTheAuthenticatedSession(){
        var service=service();String token=SessionTokens.create();var account=new AccountRecord(8,"Ejemplo","a@example.test",null);
        when(store.bySession(SessionTokens.hash(token))).thenReturn(Optional.of(account));
        assertEquals(account,service.require(token,SessionTokens.csrf(token)));
        assertEquals(403,assertThrows(ResponseStatusException.class,()->service.require(token,"forged")).getStatusCode().value());
        verify(store,never()).save(anyLong(),anyLong(),anyBoolean());
    }
    @Test void expiredOrMissingSessionsCannotAccessAnAccount(){
        var service=service();when(store.bySession(anyString())).thenReturn(Optional.empty());
        assertEquals(401,assertThrows(ResponseStatusException.class,()->service.require(SessionTokens.create(),"anything")).getStatusCode().value());
        assertTrue(service.current(null).isEmpty());assertTrue(service.current("malformed").isEmpty());
    }
    @Test void savingUsesTheServerResolvedUserAndDoesNotExposeSecrets(){
        var service=service();String token=SessionTokens.create();var account=new AccountRecord(8,"Ejemplo","a@example.test","never-public");
        when(catalog.functions()).thenReturn(List.of(Map.of("id",20L)));when(store.savedIds(8)).thenReturn(List.of(20L));
        var response=service.save(account,token,20,true);verify(store).save(8,20,true);
        assertEquals(List.of(20L),response.get("saved_ids"));assertFalse(response.toString().contains("never-public"));assertFalse(response.toString().contains(token));
    }
    @Test void invalidImportsNeverWrite(){
        var service=service();var account=new AccountRecord(8,"Ejemplo","a@example.test",null);
        assertThrows(IllegalArgumentException.class,()->service.merge(account,SessionTokens.create(),List.of(-1L)));
        verify(store,never()).merge(anyLong(),anyString());
    }
}
