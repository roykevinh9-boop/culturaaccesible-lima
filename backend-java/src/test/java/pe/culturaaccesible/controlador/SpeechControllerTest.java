package pe.culturaaccesible.controlador;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import pe.culturaaccesible.modelo.voz.SpeechService;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class SpeechControllerTest {
    @Test void rejectsUnexpectedVoicesBeforeCallingTheProvider() throws Exception {
        var speech=mock(SpeechService.class);
        var mvc=MockMvcBuilders.standaloneSetup(new SpeechController(speech)).setControllerAdvice(new ApiErrors()).build();
        mvc.perform(post("/api/speech").contentType("application/json").content("{\"text\":\"hola\",\"voice\":\"unknown\"}"))
            .andExpect(status().isBadRequest());
        verifyNoInteractions(speech);
    }
    @Test void servesAudioWithoutPuttingItInTheBrowserCache() throws Exception {
        var speech=mock(SpeechService.class);
        when(speech.read("Información del evento.","camila")).thenReturn(new byte[]{73,68,51});
        var mvc=MockMvcBuilders.standaloneSetup(new SpeechController(speech)).build();
        mvc.perform(post("/api/speech").contentType("application/json").content("{\"text\":\"Información del evento.\",\"voice\":\"camila\"}"))
            .andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store"))
            .andExpect(content().contentType("audio/mpeg")).andExpect(content().bytes(new byte[]{73,68,51}));
    }
}
