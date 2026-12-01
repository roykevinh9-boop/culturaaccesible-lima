package pe.culturaaccesible.controlador;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.net.URI;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import pe.culturaaccesible.modelo.cuentas.*;

@RestController
@RequestMapping("/api/account")
public class AccountController {
    private static final String COOKIE="cal_session";
    private final AccountService accounts;
    private final String webOrigin;
    private final Map<String,AttemptWindow> attempts=new HashMap<>();
    private record AttemptWindow(long started,int count) {}
    public AccountController(AccountService accounts,@Value("${cal.web-origin:}") String webOrigin) {
        this.accounts=accounts;
        this.webOrigin=webOrigin;
    }
    public record Registration(@NotBlank @Size(min=2,max=80) String name,@NotBlank @Email @Size(max=254) String email,@NotNull @Size(min=15,max=128) String password) {}
    public record Login(@NotBlank @Email @Size(max=254) String email,@NotNull @Size(min=1,max=128) String password) {}
    public record MergeInput(@NotNull @Size(max=100) List<@NotNull @Positive Long> ids) {}
    @GetMapping public ResponseEntity<?> current(@CookieValue(name=COOKIE,required=false) String token) {
        return result(accounts.current(token).map(account->accounts.summary(account,token)).orElseGet(accounts::guest));
    }
    @PostMapping("/register") public ResponseEntity<?> register(@Valid @RequestBody Registration input,@CookieValue(name=COOKIE,required=false) String oldToken,HttpServletRequest request) {
        checkRequest(request);limit("register:"+request.getRemoteAddr(),12,3600);
        var account=accounts.register(input.name(),input.email(),input.password());
        String token=accounts.openSession(account,oldToken);
        return authenticated(accounts.summary(account,token),token,request);
    }
    @PostMapping("/login") public ResponseEntity<?> login(@Valid @RequestBody Login input,@CookieValue(name=COOKIE,required=false) String oldToken,HttpServletRequest request) {
        checkRequest(request);limit("auth:"+request.getRemoteAddr(),60,900);
        String key=request.getRemoteAddr()+":"+input.email().strip().toLowerCase(Locale.ROOT);
        limit(key,8,900);
        var account=accounts.login(input.email(),input.password());
        synchronized(attempts){attempts.remove(key);}
        String token=accounts.openSession(account,oldToken);
        return authenticated(accounts.summary(account,token),token,request);
    }
    @PostMapping("/logout") public ResponseEntity<?> logout(@CookieValue(name=COOKIE,required=false) String token,@RequestHeader(name="X-CSRF-Token",required=false) String csrf,HttpServletRequest request) {
        checkRequest(request);accounts.require(token,csrf);accounts.logout(token);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header(HttpHeaders.SET_COOKIE,cookie("",request,0)).body(accounts.guest());
    }
    @PutMapping("/visits/{id}") public ResponseEntity<?> save(@PathVariable @Positive long id,@CookieValue(name=COOKIE,required=false) String token,@RequestHeader(name="X-CSRF-Token",required=false) String csrf,HttpServletRequest request) {
        checkRequest(request);return result(accounts.save(accounts.require(token,csrf),token,id,true));
    }
    @DeleteMapping("/visits/{id}") public ResponseEntity<?> remove(@PathVariable @Positive long id,@CookieValue(name=COOKIE,required=false) String token,@RequestHeader(name="X-CSRF-Token",required=false) String csrf,HttpServletRequest request) {
        checkRequest(request);return result(accounts.save(accounts.require(token,csrf),token,id,false));
    }
    @PostMapping("/visits/import") public ResponseEntity<?> merge(@Valid @RequestBody MergeInput input,@CookieValue(name=COOKIE,required=false) String token,@RequestHeader(name="X-CSRF-Token",required=false) String csrf,HttpServletRequest request) {
        checkRequest(request);return result(accounts.merge(accounts.require(token,csrf),token,input.ids()));
    }
    private ResponseEntity<?> result(Map<String,Object> body) { return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body); }
    private ResponseEntity<?> authenticated(Map<String,Object> body,String token,HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header(HttpHeaders.SET_COOKIE,cookie(token,request,8*3600)).body(body);
    }
    private String cookie(String token,HttpServletRequest request,long maxAge) {
        return ResponseCookie.from(COOKIE,token).httpOnly(true).secure(request.isSecure()).sameSite("Lax").path("/").maxAge(maxAge).build().toString();
    }
    private void checkRequest(HttpServletRequest request) {
        if(!"account-v1".equals(request.getHeader("X-CAL-Request")))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Actualiza la página y vuelve a intentarlo.");
        if(!request.isSecure() && !Set.of("127.0.0.1","localhost","::1","[::1]").contains(request.getServerName()))throw new ResponseStatusException(HttpStatus.UPGRADE_REQUIRED,"Para usar cuentas en un servidor público se necesita HTTPS.");
        String origin=request.getHeader("Origin");
        if(origin!=null){
            if(request.isSecure() && origin.startsWith("https://") && origin.equals(webOrigin))return;
            try {
                URI uri=URI.create(origin);int port=uri.getPort()<0?("https".equals(uri.getScheme())?443:80):uri.getPort();
                if(!request.getScheme().equals(uri.getScheme()) || !request.getServerName().equalsIgnoreCase(Objects.toString(uri.getHost(),"")) || request.getServerPort()!=port || uri.getRawUserInfo()!=null)throw new IllegalArgumentException();
            } catch(IllegalArgumentException exception) { throw new ResponseStatusException(HttpStatus.FORBIDDEN,"La solicitud debe proceder de esta página."); }
        }
    }
    private void limit(String key,int maximum,int seconds) {
        synchronized(attempts){
            long now=System.currentTimeMillis();attempts.entrySet().removeIf(entry->now-entry.getValue().started()>3_600_000);
            if(attempts.size()>5000)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Intenta de nuevo más tarde.");
            AttemptWindow previous=attempts.get(key);
            if(previous==null || now-previous.started()>seconds*1000L)previous=new AttemptWindow(now,0);
            if(previous.count()>=maximum)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Demasiados intentos. Espera unos minutos para volver a intentar.");
            attempts.put(key,new AttemptWindow(previous.started(),previous.count()+1));
        }
    }
}
