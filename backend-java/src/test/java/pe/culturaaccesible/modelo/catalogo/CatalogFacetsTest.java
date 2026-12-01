package pe.culturaaccesible.modelo.catalogo;

import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import pe.culturaaccesible.modelo.puertos.CatalogStore;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class CatalogFacetsTest {
    private final CatalogStore store=mock(CatalogStore.class);
    private CatalogService catalog(){
        when(store.supportTypes()).thenReturn(List.of(Map.of("code","lsp","label","LSP"),Map.of("code","audiodescripcion","label","Audiodescripción")));
        when(store.functions()).thenReturn(List.of(row(1,"2026-11-26"),row(2,"2026-11-24")));
        when(store.catalogConditions()).thenReturn(List.of(condition(1,"lsp"),condition(2,"audiodescripcion")));
        return new CatalogService(store,Clock.fixed(Instant.parse("2026-11-25T12:00:00Z"),ZoneId.of("America/Lima")));
    }
    private Map<String,Object> row(long id,String date){var row=new HashMap<String,Object>();row.put("id",id);row.put("title","Función "+id);row.put("category","Cine");row.put("district","Lince");row.put("venue","Sala");row.put("demo",0);row.put("event_date",date);return row;}
    private Map<String,Object> condition(long id,String code){return Map.of("id",id,"function_id",id,"code",code,"label",code,"state","DISPONIBLE","scope","FUNCION","source","Fuente de prueba","reviewed_at","2026-11-25");}
    @Test void upcomingAndArchiveDoNotMixDates(){
        var catalog=catalog();assertEquals(1L,catalog.search("","","","upcoming","all",List.of()).get(0).get("id"));
        assertEquals(2L,catalog.search("","","","past","all",List.of()).get(0).get("id"));
    }
    @Test void countsReflectTheOtherSelectedSupports(){
        var result=catalog().searchResult("","","","all","all",List.of("lsp"),"official");
        assertEquals(1,result.items().size());assertEquals(1,result.supportCounts().get("lsp"));assertEquals(0,result.supportCounts().get("audiodescripcion"));assertEquals(2,result.baseCount());
    }
    @Test void emptyCombinationsOfferOnlyRemovalsThatProduceResults(){
        var result=catalog().searchResult("","","","all","all",List.of("lsp","audiodescripcion"),"official");
        assertTrue(result.items().isEmpty());assertEquals(2,result.relaxations().size());assertTrue(result.relaxations().stream().allMatch(item->item.get("total").equals(1L)));
    }
    @Test void unknownSupportCodesRemainInvalid(){assertThrows(IllegalArgumentException.class,()->catalog().searchResult("","","","all","all",List.of("inventado"),"official"));}
}
