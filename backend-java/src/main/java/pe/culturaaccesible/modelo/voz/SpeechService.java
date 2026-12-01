package pe.culturaaccesible.modelo.voz;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Adaptación de la voz: el servicio Python genera el audio, sin acceso a SQL. */
@Service
public class SpeechService {
    private final String base;
    private final ObjectMapper json;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
    public SpeechService(@Value("${cal.python-url}") String base, ObjectMapper json) { this.base=base; this.json=json; }
    public byte[] read(String text, String voice) {
        try {
            var body=json.writeValueAsString(Map.of("text",text,"voice",voice));
            var request=HttpRequest.newBuilder(URI.create(base+"/speech"))
                .timeout(Duration.ofSeconds(22)).header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body)).build();
            var response=client.send(request,HttpResponse.BodyHandlers.ofByteArray());
            if(response.statusCode()!=200 || response.body().length==0) throw new java.io.IOException();
            return response.body();
        } catch(InterruptedException exception) {
            Thread.currentThread().interrupt(); throw unavailable();
        } catch(Exception exception) { throw unavailable(); }
    }
    private ResponseStatusException unavailable() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"La voz en línea no está disponible. Puedes usar la voz del dispositivo.");
    }
}
