package pe.culturaaccesible.modelo.cuentas;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PasswordHasherTest {
    @Test void randomSaltAndUnicodePasswordsAreSupported(){
        var hasher=new PasswordHasher();String password="Una frase larga con ñ y espacios";
        String first=hasher.hash(password),second=hasher.hash(password);
        assertNotEquals(first,second);assertFalse(first.contains(password));assertTrue(hasher.matches(password,first));
        assertFalse(hasher.matches(password+"x",first));assertFalse(hasher.matches(password,"malformed"));
    }
}
