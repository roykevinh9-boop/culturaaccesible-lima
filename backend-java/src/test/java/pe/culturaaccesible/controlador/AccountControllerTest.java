package pe.culturaaccesible.controlador;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import pe.culturaaccesible.modelo.cuentas.*;
import java.util.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AccountControllerTest {
    @Test void registrationRejectsWeakPasswordsBeforeCallingTheService() throws Exception {
        var service=mock(AccountService.class);var mvc=MockMvcBuilders.standaloneSetup(new AccountController(service,"")).setControllerAdvice(new ApiErrors()).build();
        mvc.perform(post("/api/account/register").header("X-CAL-Request","account-v1").contentType("application/json").content("{\"name\":\"Prueba\",\"email\":\"a@example.test\",\"password\":\"short\"}"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.password").exists());verifyNoInteractions(service);
    }
    @Test void crossOriginLoginAndMissingCustomHeadersAreRejected() throws Exception {
        var service=mock(AccountService.class);var mvc=MockMvcBuilders.standaloneSetup(new AccountController(service,"")).setControllerAdvice(new ApiErrors()).build();
        String body="{\"email\":\"a@example.test\",\"password\":\"Una frase de prueba larga\"}";
        mvc.perform(post("/api/account/login").contentType("application/json").content(body)).andExpect(status().isForbidden());
        mvc.perform(post("/api/account/login").header("X-CAL-Request","account-v1").header("Origin","https://example.org").contentType("application/json").content(body)).andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }
    @Test void sessionCookieIsHttpOnlyAndAccountResponsesAreNotCached() throws Exception {
        var service=mock(AccountService.class);var account=new AccountRecord(1,"Prueba","a@example.test",null);String token=SessionTokens.create();
        when(service.login(anyString(),anyString())).thenReturn(account);when(service.openSession(account,null)).thenReturn(token);when(service.summary(account,token)).thenReturn(Map.of("authenticated",true));
        var mvc=MockMvcBuilders.standaloneSetup(new AccountController(service,"")).build();
        mvc.perform(post("/api/account/login").header("X-CAL-Request","account-v1").contentType("application/json").content("{\"email\":\"a@example.test\",\"password\":\"Una frase de prueba larga\"}"))
            .andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store"))
            .andExpect(header().string("Set-Cookie",org.hamcrest.Matchers.allOf(org.hamcrest.Matchers.containsString("HttpOnly"),org.hamcrest.Matchers.containsString("SameSite=Lax"))));
    }
}
