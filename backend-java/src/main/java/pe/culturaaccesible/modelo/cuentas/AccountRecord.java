package pe.culturaaccesible.modelo.cuentas;

/** Registro interno. El hash nunca forma parte de una respuesta HTTP. */
public record AccountRecord(long id,String name,String email,String passwordHash) {
    @Override public String toString() { return "AccountRecord[id="+id+"]"; }
}
