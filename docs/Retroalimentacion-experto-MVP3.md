# Mejora del MVP3 a partir de la opinión del experto

Fecha de revisión: 6 de diciembre de 2026.

Fuente: video aportado por el equipo, «WhatsApp Video 2026-12-06 at 9.52.58 PM.mp4», duración 4:07. El participante se presenta como ingeniero de sistemas. La grabación recoge recomendaciones sobre el producto; no acredita por sí sola una certificación de accesibilidad ni pruebas con usuarios finales.

| Observación en la grabación | Respuesta del proyecto | Alcance actual |
|---|---|---|
| 1:15–2:08. Distinguir a visitantes de organizaciones que ofrecen actividades. | Dos accesos visibles en la portada y enlace permanente a «Para organizaciones». | Implementado en la interfaz. Las cuentas existentes continúan siendo personales. |
| 2:09–2:51. Facilitar acceso a entradas, reservas y pagos del evento. | La ficha explica cómo continuar con el organizador y enlaza a la fuente oficial. Las funciones archivadas se presentan como fuente histórica. | No se procesan pagos ni se confirma una reserva dentro de CulturaAccesible. Una pasarela propia requiere una implementación posterior. |
| 2:51–3:23. Explicar las tarifas para las organizaciones. | Comparación de Gratis y Premium (S/ 45 al mes), y sección Business (S/ 2.000 al año), según los importes definidos por el equipo. | Precios propuestos; no hay contratación, cobros ni beneficios de pago activos. |
| 3:23–4:00. Mantener opciones visuales y lectura de contenidos. | Se mantienen las paletas, texto ampliado, contraste, movimiento reducido y lectura. El lector incorpora accesos a las nuevas secciones y ventanas. | Comprobaciones técnicas; no equivalen a una certificación. |

## Incremento comprobable

El recorrido de organizaciones permite completar, validar, guardar, recuperar, eliminar y descargar un borrador de actividad. La fuente acepta solo enlaces HTTP/HTTPS sin credenciales. El borrador permanece en el navegador; no se envía al servidor ni se incorpora al catálogo público. El panel de organizaciones, sus métricas y la contratación comercial continúan como propuestas explícitas.

AccesI explica los dos planes y distingue la propuesta comercial de las funciones disponibles. La información de accesibilidad, el catálogo y las herramientas de lectura permanecen gratuitos. Los indicadores comerciales planteados son agrupados; no se ofrece acceso a datos personales de visitantes.

## Verificación

- Ocho comprobaciones de navegador: dos recorridos, diálogo Premium y foco, validación y descarga del borrador, conservación y eliminación, filtros y fuente oficial, vistas de 390 y 320 píxeles con texto al 125 % y paleta azul/ámbar, y ausencia de errores JavaScript.
- Pruebas del modelo de borrador: campos obligatorios, fechas inválidas, protocolos y credenciales en enlaces, persistencia, datos corruptos y descarga identificada como no publicada.
- Cuarenta y dos pruebas aprobadas del conocimiento del sitio en Python, incluyendo seis consultas nuevas sobre Premium y Business.

Se conserva la denominación MVP3: estos cambios responden a retroalimentación sobre la misma versión y no requieren crear un MVP4. En el informe pueden documentarse como «Iteración del MVP3 tras la revisión del experto». Solo se describirán como implementadas las funciones comprobadas.

## Página independiente de planes y contacto

La comparación de planes y el recorrido de organizaciones se trasladaron a `/planes.html`, con pestañas «Para personas» y «Business». El catálogo ya no incorpora estos bloques al pie. Se retiró la etiqueta «propuesta» de los títulos y precios; la contratación en línea y el estado de los beneficios siguen explicados junto a las acciones correspondientes.

La ficha de Business incorpora disciplina, distrito, dirección, horario, condiciones de ingreso, enlace de entradas, promociones y correo de la organización. Presenta una vista previa que se actualiza al escribir y permite guardar, recuperar, descargar e imprimir el borrador. «Contactar al equipo» prepara un mensaje con los datos de la actividad para abrirlo en la aplicación de correo del visitante, o copiarlo. No envía correos ni afirma que se haya recibido una solicitud. El equipo revisa las fichas antes de su publicación.

## Carrusel de portada

Solo admite fichas con título, fecha, recinto, distrito e imagen HTTPS. Comprueba que la imagen cargue y omite las ausentes o fallidas. Un fallo posterior elimina la diapositiva y ajusta sus controles. El catálogo conserva las fichas excluidas del carrusel. Si solo carga una imagen, la portada muestra una única ficha sin flechas; si ninguna carga, no muestra un cuadro vacío.

La revisión de navegador confirmó diez comprobaciones de la nueva navegación, ficha, contacto y vistas móviles. Un escenario controlado adicional comprobó el desplazamiento entre imágenes válidas, la exclusión de enlaces rotos y la recuperación tras fallos de imagen. Estos datos controlados no se publican como actividades reales.
