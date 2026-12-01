# Base de datos y procedimientos MySQL

Las tablas, consultas y rutinas se mantienen en `database/`. Java invoca procedimientos por nombre con parámetros tipados mediante `SimpleJdbcCall`; no contiene sentencias SQL ni cadenas `CALL`.

```text
database/
├── schema/01_schema.sql
├── seeds/
│   ├── 02_demo.sql
│   └── catalogo-oficial.json
├── migrations/
│   ├── 04_normalizar_catalogos.sql
│   └── 05_cuentas_y_visitas.sql
├── procedures/
│   ├── manifest.json
│   ├── catalog/
│   │   ├── cal_list_functions.sql
│   │   ├── cal_catalog_conditions.sql
│   │   ├── cal_function_conditions.sql
│   │   └── cal_support_types.sql
│   ├── reports/cal_create_report.sql
│   ├── accounts/                    Cuentas, sesiones y visitas del MVP2
│   └── system/cal_health.sql
├── permissions/cal_app_execute.sql
├── queries/03_consultas.sql
├── validation/06_verificar_integridad.sql
├── workbench/05_modelo_workbench.sql
├── exports/CulturaAccesibleLima.sql
└── testing/legacy/
    ├── legacy_schema.sql
    └── legacy_demo.sql
```

| Archivo | Uso |
|---|---|
| schema/01_schema.sql | Crear las nueve tablas y sus restricciones en una instalación nueva |
| seeds/02_demo.sql | Cargar los ejemplos académicos identificados como ficticios |
| queries/03_consultas.sql | Consultas manuales de revisión; no se copian al código Java |
| migrations/04_normalizar_catalogos.sql | Migrar categorías y distritos; el inicio guarda respaldo privado |
| migrations/05_cuentas_y_visitas.sql | Agregar usuarios, sesiones y visitas guardadas sin reemplazar el catálogo |
| workbench/05_modelo_workbench.sql | Importar la estructura del modelo físico en Workbench |
| validation/06_verificar_integridad.sql | Revisar relaciones y recuentos sin modificar datos |
| exports/CulturaAccesibleLima.sql | Instalación completa alternativa con la instantánea oficial y los ejemplos |
| seeds/catalogo-oficial.json | Catálogo con fecha y procedencia por ficha; ampliado el 25/11/2026 |
| procedures/manifest.json | Orden de instalación, ubicación y parámetros de las catorce rutinas |
| procedures/catalog/*.sql | Funciones, condiciones y tipos de apoyo |
| procedures/reports/cal_create_report.sql | Validación y escritura de reportes; devuelve el identificador |
| procedures/accounts/*.sql | Ocho procedimientos para cuentas, sesiones y listas personales |
| procedures/system/cal_health.sql | Comprobación de la conexión |
| permissions/cal_app_execute.sql | Permisos EXECUTE de la cuenta existente sobre las catorce rutinas |

## Orden de instalación

`Abrir-demo.cmd` prepara esquema, migraciones, datos y procedimientos. El inicio y las pruebas usan las nuevas rutas. La exportación histórica no incluye las cuentas del MVP2: para una instalación manual se debe aplicar además `migrations/05_cuentas_y_visitas.sql` y luego las catorce rutinas en el orden de `procedures/manifest.json`, seguidas de sus permisos. Los archivos de modelado, consultas y validación son herramientas de revisión, no migraciones adicionales.

Las contraseñas se almacenan como hashes PBKDF2 con sal individual. Las sesiones almacenan el hash de un token aleatorio y una fecha de vencimiento. Cada visita pertenece a un usuario por clave foránea; los procedimientos reciben su identificador desde la sesión validada en Java, no desde un usuario elegido por el navegador.

`cal_catalog_conditions` recupera condiciones agrupables por función en una sola llamada de lectura. Mantiene el orden de precedencia de la rutina individual y evita repetir las consultas de condiciones y tipos de apoyo por cada tarjeta.

Para actualizar solo las rutinas con la demo detenida: `python scripts/install_procedures.py --backup`. El instalador valida todos los archivos antes de reemplazar la primera rutina y comprueba que las tablas conserven sus datos. Las contraseñas y los reportes privados permanecen en `.local`, fuera del repositorio.
