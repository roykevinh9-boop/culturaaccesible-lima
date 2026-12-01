package pe.culturaaccesible.modelo.cuentas;

import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public final class SessionTokens {
    private static final SecureRandom RANDOM=new SecureRandom();
    private SessionTokens() {}
    public static String create() {
        byte[] value=new byte[32];RANDOM.nextBytes(value);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(value);
    }
    public static boolean valid(String token) { return token!=null && token.matches("[A-Za-z0-9_-]{43}"); }
    public static String hash(String token) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8))); }
        catch(GeneralSecurityException exception) { throw new IllegalStateException(exception); }
    }
    public static String csrf(String token) {
        try {
            Mac mac=Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(token.getBytes(StandardCharsets.UTF_8),"HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(mac.doFinal("cal-csrf-v1".getBytes(StandardCharsets.UTF_8)));
        } catch(GeneralSecurityException exception) { throw new IllegalStateException(exception); }
    }
    public static boolean same(String expected,String actual) {
        return actual!=null && MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8),actual.getBytes(StandardCharsets.UTF_8));
    }
}
