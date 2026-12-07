# CulturaAccesible Lima

Aplicación académica para consultar eventos y condiciones de accesibilidad por función. Java sirve la página e invoca procedimientos MySQL mediante un adaptador; Python atiende AccesI y la orientación de precios sintéticos.

## Ubicación de los archivos

| Carpeta | Contenido |
|---|---|
| frontend | HTML, estilos y módulos MVC del navegador |
| backend-java | Servidor Java 17: paquetes modelo, vista y controlador, con adaptador JDBC separado |
| python-service | Rutas HTTP, esquemas de entrada, servicios y modelos de demostración |
| database | SQL separado en schema, seeds, migrations, procedures, permissions, queries, validation, workbench, exports y testing |
| scripts | Inicio, compilación, importación y pruebas |
| docs | Diagramas, informes y evidencias con fecha |

Abrir `Abrir-demo.cmd` en Windows y mantener la ventana abierta. Página: http://127.0.0.1:8080/. La base local utiliza el puerto 3307. Las credenciales y los datos privados están en `.local`, excluidos de Git.

Para compilar: `scripts/Compilar.ps1`, que utiliza `backend-java/pom.xml` y limpia clases anteriores antes de compilar. Con la demo iniciada, ejecutar `scripts/Probar.ps1`. La compilación incorpora los archivos de frontend al JAR; editar HTML o JavaScript requiere volver a compilar y reiniciar para verlo en la página.

Para revisar los paquetes MVC Java y la separación de lenguajes sin iniciar servicios: `python scripts/verify_structure.py`. Cada rutina tiene su archivo SQL y se registra en `database/procedures/manifest.json`. Java no contiene consultas ni instrucciones CALL escritas como texto.

## Documentación vigente

- [API REST, MVC y procedimientos](docs/API_REST_y_procedimientos.md): rutas HTTP, contratos SQL y alcance final del MVP3.
- [Retroalimentación profesional](docs/Retroalimentacion-experto-MVP3.md): recomendaciones, cambios y verificaciones de la iteración.
- `ESTRUCTURA.md`: árbol de carpetas MVC y funcionamiento de la barra de apoyos.
- `docs/Arquitectura_actual.md`: MVC, módulos y límites de la separación de capas.
- `docs/Diseno_visual.md`: colores semánticos y validación de contraste.
- `database/Mapa_SQL.md`: orden y propósito de los scripts.
- `docs/Procedimientos_MySQL.md`: consultas en MySQL y llamadas parametrizadas desde Java.
- `docs/Revision_UX_2026-10-25.md`: mejoras de filtros, teclado y recuperación; rúbrica, pruebas y medición local.
- `docs/Informe_Semana10.pdf`: entrega histórica del 18/10/2026; describe la versión previa con MVP en la interfaz. El cambio a MVC del 22/10/2026 se documenta por separado para preparar APF3.

Repositorio público: https://github.com/roykevinh9-boop/culturaaccesible-lima

Tablero privado: https://trello.com/b/ykyaVYXr/culturaaccesible-lima-semana-10

El tablero requiere acceso de su titular. Las contraseñas y los datos locales de MySQL se mantienen fuera del código publicado.

## Publicar el MVP2 con Netlify y Railway

1. Crea un proyecto en Railway y añade un servicio MySQL privado con almacenamiento persistente. Añade un servicio web desde la rama `main` de este repositorio. Railway detectará el `Dockerfile`, que incluye Java y el servicio Python.
2. En las variables del servicio web, usa referencias al servicio MySQL. Si el servicio se llama `MySQL`, los valores son los siguientes.

   | Variable del servicio web | Valor |
   |---|---|
   | `CAL_MYSQL_HOST` | `${{MySQL.MYSQLHOST}}` |
   | `CAL_MYSQL_PORT` | `${{MySQL.MYSQLPORT}}` |
   | `CAL_MYSQL_SCHEMA` | `${{MySQL.MYSQLDATABASE}}` |
   | `CAL_MYSQL_ADMIN_USER` | `${{MySQL.MYSQLUSER}}` |
   | `CAL_MYSQL_ADMIN_PASSWORD` | `${{MySQL.MYSQLPASSWORD}}` |
   | `CAL_WEB_ORIGIN` | `https://culturaaccesible.netlify.app` |

3. En **Settings → Deploy**, configura **Pre-Deploy Command** como `python scripts/deploy_database.py` y **Healthcheck Path** como `/api/health`. El script prepara el esquema con el catálogo del repositorio y crea la cuenta de ejecución. El servidor funciona con esa cuenta, con permisos limitados. Genera el dominio HTTPS del servicio web en **Networking**. Mantén MySQL en la red privada.
4. Vuelve a desplegar Netlify desde `main`. La configuración enlaza el sitio de producción `culturaaccesible.netlify.app` con el dominio que ya se configuró en Railway. Para otra instalación, establece `CAL_BACKEND_URL` como variable de compilación con su nuevo dominio HTTPS y ajusta `CAL_WEB_ORIGIN` en Railway.
5. Comprueba `/api/health`, `/api/functions` y el recorrido de registro, guardado, cierre e inicio de sesión desde el dominio de Netlify. Usa una cuenta de prueba para la demostración.

La instalación pública parte de la cartelera incluida en Git y de los ejemplos académicos. Las cuentas, sesiones y visitas de la PC quedan en la base local.

El servidor deriva la clave de la cuenta de ejecución del secreto administrado por MySQL. Se puede sustituir mediante `CAL_DB_PASSWORD` con una clave aleatoria independiente de al menos 24 caracteres. Si cambia el secreto administrado, vuelve a desplegar para actualizar la clave de ejecución. Java y el servicio Python se inician sin la contraseña de administración.
