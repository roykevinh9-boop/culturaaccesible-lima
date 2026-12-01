package pe.culturaaccesible.controlador;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pe.culturaaccesible.modelo.voz.SpeechService;

@RestController
@RequestMapping("/api/speech")
public class SpeechController {
    private final SpeechService speech;
    public SpeechController(SpeechService speech) { this.speech=speech; }
    public record SpeechInput(@NotBlank @Size(max=1200) String text, @NotNull @Pattern(regexp="camila|alex") String voice) {}
    @PostMapping(produces="audio/mpeg")
    public ResponseEntity<byte[]> read(@Valid @RequestBody SpeechInput input) {
        return ResponseEntity.ok().header("Cache-Control","no-store").header("Content-Type","audio/mpeg")
            .body(speech.read(input.text(),input.voice()));
    }
}
