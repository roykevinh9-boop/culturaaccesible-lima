package pe.culturaaccesible.vista;

import java.util.List;
import java.util.Map;
import pe.culturaaccesible.modelo.catalogo.CatalogSearchResult;

/** Representaciones JSON de la API. Las pantallas HTML viven en frontend/views. */
public final class ApiView {
    private ApiView() {}

    public record CatalogResponse(List<Map<String, Object>> items, int total,
                                  boolean demo, String source, String consulted_at,
                                  Map<String,Long> support_counts,int base_count,List<Map<String,Object>> relaxations) {}
    public record HealthResponse(String status, String database, String application) {}
    public record MessageResponse(String message) {}
    public record ValidationResponse(String message, Map<String,String> fields) {}

    public static CatalogResponse catalog(List<Map<String, Object>> items, String source) {
        List<Map<String, Object>> snapshot = List.copyOf(items);
        String latest = snapshot.stream().map(item->java.util.Objects.toString(item.get("consulted_at"),"")).max(String::compareTo).orElse("");
        return new CatalogResponse(snapshot, snapshot.size(), "demo".equals(source), source, latest,Map.of(),snapshot.size(),List.of());
    }
    public static CatalogResponse catalog(CatalogSearchResult result,String source){
        var base=catalog(result.items(),source);
        return new CatalogResponse(base.items(),base.total(),base.demo(),base.source(),base.consulted_at(),Map.copyOf(result.supportCounts()),result.baseCount(),List.copyOf(result.relaxations()));
    }

    public static HealthResponse health(boolean healthy) {
        return new HealthResponse(healthy ? "ok" : "error", "mysql", "CulturaAccesible Lima");
    }

    public static MessageResponse message(String text) {
        return new MessageResponse(text);
    }
}
