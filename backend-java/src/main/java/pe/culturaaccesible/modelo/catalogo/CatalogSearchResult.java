package pe.culturaaccesible.modelo.catalogo;
import java.util.*;

public record CatalogSearchResult(List<Map<String,Object>> items,Map<String,Long> supportCounts,
                                  int baseCount,List<Map<String,Object>> relaxations) {}
