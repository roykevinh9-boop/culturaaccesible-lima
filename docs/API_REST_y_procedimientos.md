# API REST, MVC y procedimientos almacenados

## Recorrido de una solicitud

Navegador → controlador REST Java → servicio del modelo → adaptador JDBC → procedimiento MySQL → respuesta JSON.

`backend-java/src/main/java/pe/culturaaccesible/` contiene `controlador`, `modelo`, `vista` e `infraestructura/jdbc`. La interfaz está en `frontend`; las rutinas están en `database/procedures`. Java invoca contratos de procedimientos mediante el adaptador, sin mezclar sentencias SQL con las clases de interfaz o controladores.

## Operaciones HTTP

| Método y ruta | Propósito |
|---|---|
| GET /api/health | Estado de los servicios |
| GET /api/metadata | Opciones y metadatos del catálogo |
| GET /api/functions | Buscar; parámetros q, district, category, date, price, needs y source |
| GET /api/functions/{id} | Consultar una ficha |
| POST /api/reports | Registrar una observación de información |
| POST /api/chat | Consultar AccesI |
| POST /api/estimates | Estimación orientativa con datos sintéticos |
| GET /api/account | Consultar la sesión actual |
| POST /api/account/register | Crear cuenta personal |
| POST /api/account/login | Iniciar sesión |
| POST /api/account/logout | Cerrar sesión |
| PUT /api/account/visits/{id} | Guardar una función |
| DELETE /api/account/visits/{id} | Quitar una función guardada |
| POST /api/account/visits/import | Incorporar selecciones locales a la cuenta |

Las mutaciones de cuenta requieren `X-CAL-Request: account-v1`; cierre de sesión y cambios en visitas requieren además `X-CSRF-Token` y la cookie de sesión. El servidor comprueba el origen y exige HTTPS fuera de localhost. No incluir contraseñas, cookies ni tokens en ejemplos públicos.

## Organización SQL

`database/procedures/manifest.json` enumera los nombres, archivos y parámetros. Las carpetas `catalog`, `accounts`, `reports` y `system` separan responsabilidades. El esquema, los datos iniciales, migraciones y permisos permanecen fuera de Java. Consultar [Procedimientos MySQL](Procedimientos_MySQL.md) y [Mapa SQL](../database/Mapa_SQL.md) para instalación y verificaciones.

## Alcance del MVP3

La página `/planes` separa personas y Business. Premium cuesta S/ 45 al mes; Business, S/ 2.000 al año. La ficha Business prepara un borrador en el navegador: validación, vista previa, guardado, recuperación, descarga, impresión y contacto. No publica directamente en MySQL ni confirma reservas, pagos o contratación. Las preferencias comerciales plantean métricas agrupadas; no acceso a datos personales de visitantes.

La portada admite solo diapositivas con imagen cargada y datos básicos. Ante una imagen fallida omite esa diapositiva y conserva la ficha en el catálogo. Con una sola imagen no muestra flechas; sin imágenes válidas oculta el bloque.

## Evidencia

- [Retroalimentación del experto e iteración](Retroalimentacion-experto-MVP3.md).
- `docs/evidencias/mvp3-planes-y-carrusel-2026-12-06.json`: diez comprobaciones locales; la fecha interna utiliza UTC.
- `python scripts/verify_structure.py`: verifica separación de lenguajes, paquetes y manifiesto sin iniciar la base de datos.

Las comprobaciones técnicas no equivalen a una certificación de accesibilidad ni a una evaluación de satisfacción con usuarios.
