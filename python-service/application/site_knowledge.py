"""Información de la aplicación y consultas de fichas, ancladas a datos recibidos."""
import re
import unicodedata

def normalize(text):
    return ''.join(c for c in unicodedata.normalize('NFD', text.lower()) if unicodedata.category(c) != 'Mn')

SUPPORTS = {
    'lsp':'interpretación en Lengua de Señas Peruana', 'subtitulos':'subtítulos o sobretítulos',
    'audiodescripcion':'audiodescripción', 'silla_ruedas':'espacio para silla de ruedas',
    'sin_escalones':'ingreso sin escalones', 'bano_adaptado':'baño adaptado', 'tactil':'recorrido o material táctil',
}
MONTH_NAMES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']

def requested_date(text):
    """Partes explícitas de la fecha; no adivinar un mes ni reemplazarlo por otro."""
    iso = re.search(r'\b(20\d{2})-(\d{2})-(\d{2})\b', text)
    if iso: return int(iso[3]), int(iso[2]), int(iso[1])
    named = re.search(r'\b(\d{1,2}) de ('+'|'.join(MONTH_NAMES)+r')(?: de (20\d{2}))?\b', text)
    if named: return int(named[1]), MONTH_NAMES.index(named[2])+1, int(named[3]) if named[3] else None
    day = re.search(r'\b(?:el|dia)\s+(\d{1,2})(?!\d)', text)
    return (int(day[1]), None, None) if day else None

def at_requested_date(item, parts):
    year, month, day = map(int,item['date'].split('-'))
    return day == parts[0] and (parts[1] is None or month == parts[1]) and (parts[2] is None or year == parts[2])

def named_events(text, items, today):
    candidates = []
    stop = {'teatro','nacional','museo','lima','evento','eventos','concierto','cultural','visita','sobre','para','como','donde','hora','precio','entrada','entradas','apoyos','accesible'}
    titles = {normalize(item['title']) for item in items}
    for item in items:
        title = normalize(item['title'])
        words = {w for w in re.findall(r'[a-z0-9]+', title) if len(w) >= 4 and w not in stop}
        shared = {w for w in words if re.search(r'\b'+re.escape(w)+r'\b', text)}
        unique = any(len(w) >= 5 and sum(bool(re.search(r'\b'+re.escape(w)+r'\b', t)) for t in titles) == 1 for w in shared)
        if title in text or len(shared) >= 2 or unique:
            candidates.append((len(shared), item))
    if not candidates:
        return []
    candidates.sort(key=lambda pair: (-pair[0], pair[1]['date'] < today.isoformat(), pair[1]['date'], pair[1]['id']))
    best = candidates[0][0]
    return [item for score, item in candidates if score == best]

def named_event(text, items, today):
    candidates = named_events(text, items, today)
    return candidates[0] if candidates else None

FAQ = [
 (r'\b(business|plan para (empresas|organizaciones)|publicar (mi |un |una )?(evento|actividad)|soy (una )?(empresa|organizacion)|tarifa.*empresa)\b',
  'Business es el plan para organizaciones: S/ 2.000 al año. Entra en Planes y abre la pestaña Business. Puedes preparar la ficha con horario, entradas, promociones y apoyos; revisar la vista previa; guardarla como borrador en este navegador; descargarla o contactar al equipo por correo. Todavía no se publica automáticamente, no hay acceso a datos personales de visitantes y la contratación en línea no está habilitada.'),
 (r'\b(premium|suscripciones|suscripcion|planes de pago|planes disponibles)\b',
  'Explorar, consultar apoyos, usar AccesI y guardar visitas es gratuito. Premium es el plan personal de S/ 45 al mes, con reservas anticipadas, promociones y prioridad en localidades participantes, según las condiciones del organizador. Business es el plan de S/ 2.000 al año para organizaciones. Puedes compararlos en la página Planes. Los beneficios de pago todavía no se activan ni se cobran; una visita guardada no es una reserva.'),
 (r'como (funciona|uso|utilizo).*(pagina|plataforma|web)',
  'Busca una actividad en el catálogo, combina fecha, precio y apoyos, y abre Ver ficha y accesibilidad. La ficha permite revisar fuente y alcance de cada apoyo, guardar la función en Mi visita y consultar las entradas con el organizador. También puedes usar el chat, Escuchar esta página y los ajustes de Accesibilidad del menú.'),
 (r'que (apoyos|accesibilidad|servicios de accesibilidad).*(hay|ofrec|tienen|muestra)|cuales son los apoyos',
  'Puedes revisar siete apoyos: espacio para silla de ruedas, ingreso sin escalones, baño adaptado, interpretación en LSP, subtítulos, audiodescripción y material o recorrido táctil. Cada ficha distingue lo disponible, lo no disponible y lo pendiente, con su alcance y fuente. Para buscar uno, dime por ejemplo «eventos con subtítulos».'),
 (r'(que es|para que sirve|en que consiste|objetivo de).*(culturaaccesible|pagina|plataforma|proyecto|web)',
  'CulturaAccesible Lima reúne actividades culturales y sus condiciones de accesibilidad. Puedes buscar una función, revisar sus apoyos y fuentes y guardarla en Mi visita para planificar tu salida. Es un proyecto académico; las entradas se consultan con el organizador.'),
 (r'(cuanto cuesta|es (?:gratis|gratuit[ao])|hay que pagar|cobran|suscripcion|premium).*(pagina|plataforma|web|servicio|usar)|(?:pagina|plataforma).*(grat(?:is|uit)|paga)|\bfreemium\b',
  'Explorar esta página, usar el chat y guardar funciones es gratuito. Cada actividad puede tener su propia tarifa, indicada en la ficha. En la página Planes puedes ver Premium de S/ 45 al mes y Business de S/ 2.000 al año. Todavía no se contratan ni se cobran suscripciones en línea.'),
 (r'\b(olvide|recuperar|restablecer|cambiar)\b.*\b(contrasena|clave)\b',
  'Esta versión de prueba todavía no permite recuperar ni cambiar la contraseña por correo. Si recuerdas la contraseña, entra en Mi cuenta; si no, puedes seguir explorando y guardar una visita en este navegador sin registrarte.'),
 (r'\b(registrarme|registrar|registrarse|registro|contrasena|iniciar sesion|inicio sesion|inici[ao]r? mi sesion|loguearme|login|cerrar sesion|cierro sesion)\b|\b(crear|creo|crearme|abrir|abrirme|necesito|tengo|hacer|hago|usar) (una |mi |la )?cuenta\b',
  'Puedes buscar, leer las fichas y usar Mi visita sin registrarte. En Mi cuenta puedes crear una cuenta con nombre, correo y una contraseña de 15 a 128 caracteres, o iniciar sesión. Al entrar, tus funciones se guardan en la cuenta y reaparecen cuando vuelves a entrar. Puedes agregar de forma explícita los guardados de este navegador desde Mi visita. Cerrar sesión no borra la lista de tu cuenta. Esta versión aún no verifica el correo ni recupera contraseñas. No necesitas indicar una condición médica.'),
 (r'\b(privacidad|datos personales|condicion medica|historial|guardan mis datos)\b',
  'Sin cuenta, Mi visita y los ajustes de accesibilidad se guardan en este navegador. Si te registras, el servidor guarda tu nombre, correo y funciones elegidas; la contraseña se guarda como un hash con sal, no como texto legible. El chat conserva los filtros de la conversación, sin guardar un historial de mensajes en la base de datos. Los reportes quedan registrados: evita incluir datos personales. Las voces Camila y Alex envían a Microsoft el texto que solicitas escuchar; puedes elegir Voz del dispositivo. El formulario de cuenta queda excluido de la lectura en línea.'),
 (r'\b(mi visita|mis visitas|guardar|guardo|guardados|favoritos|comparar|quitar.*visita)\b',
  'Pulsa Guardar en mi visita en una tarjeta o ficha. Abre Mi visita en el menú para comparar fecha, precio y apoyos, abrir sus fuentes o quitar una función. Sin sesión, la lista permanece en este navegador. Con sesión iniciada, se guarda en tu cuenta y se recupera al volver a entrar. El botón Agregar guardados permite incorporar los de este navegador a tu cuenta. Guardar no reserva entradas ni garantiza cupos.'),
 (r'\b(reportar|reporte|dato incorrecto|informacion incorrecta|error en la ficha|corregir un dato)\b',
  'Abre la ficha y ve a ¿Encontraste información para revisar? Elige el apoyo o la información general, escribe entre 10 y 1000 caracteres y envía el reporte. Recibirás un número CAL. El reporte queda pendiente de revisión y no cambia automáticamente los datos publicados.'),
 (r'\b(escuchar|leer en voz|lectura en voz|voz|audio|robotic[ao])\b',
  'Usa Escuchar esta página y elige Contenido principal, Presentación, Catálogo o Estados de los apoyos. Puedes elegir Camila o Alex (español de Perú), cambiar la velocidad, pausar, continuar o detener. Dentro de una ventana usa Escuchar esta sección. La voz en línea necesita conexión; Voz del dispositivo usa las voces disponibles en tu navegador.'),
 (r'\b(teclado|tabulador|escape|cerrar.*ventana|foco|navegar sin raton)\b',
  'Recorre los controles con Tab y vuelve con Mayús + Tab. Activa botones con Enter o Espacio. En una ventana, Escape o el botón Cerrar la cierran y devuelven el foco al control que la abrió. El contorno visible indica dónde estás.'),
 (r'\b(agrandar|aumentar.*texto|tamano.*texto|contraste|letra.*grande|subrayar|movimiento)\b',
  'Abre Accesibilidad en el menú. Puedes ampliar el texto, activar alto contraste, subrayar enlaces o reducir el movimiento. Los ajustes se guardan en este navegador y puedes restablecerlos desde esa misma ventana.'),
 (r'\b(lector(?:es)? de pantalla|nvda|jaws|voiceover|certificad[ao]|certificacion|wcag)\b',
  'La página incluye etiquetas, encabezados, foco visible y controles de teclado. Escuchar esta página es una ayuda adicional y no sustituye un lector de pantalla. No contamos con una certificación completa de accesibilidad; queda pendiente validar la experiencia con lectores de pantalla y usuarios reales.'),
 (r'\b(no confirmado|pendiente|vigencia|vencida|diferencia.*disponible|que significa disponible)\b',
  'Disponible significa que hay una declaración documentada para el alcance indicado. No disponible requiere una fuente que indique esa ausencia. No confirmado significa que falta evidencia, que venció o que no corresponde a esa función. No confirmado no significa que el apoyo no exista. Revisa fuente, fecha y alcance antes de decidir.'),
 (r'\b(alcance|recinto|funcion)\b.*\b(diferencia|significa|garantiza)\b|diferencia.*(recinto|funcion)',
  'Un apoyo del recinto describe su infraestructura, por ejemplo rampas o baños adaptados. Un apoyo de la función corresponde a una fecha o sesión concreta. LSP, subtítulos, audiodescripción y material táctil deben estar documentados para esa función; un servicio general del recinto no garantiza que estén presentes en cualquier espectáculo.'),
 (r'(no hay|no aparece|no encuentro|vaci[oa]|sin resultados).*(apoyo|lsp|subtitulo|audiodescripcion|evento|filtro)',
  'Los filtros solo muestran apoyos documentados como disponibles y se combinan entre sí. Si eliges varios, una función debe cumplirlos todos. La cifra junto a cada apoyo indica los resultados al combinarlo con tu búsqueda. Si no hay coincidencias, la página sugiere quitar un apoyo cuando eso permite encontrar funciones. También puedes consultar Todas las fechas o el Archivo: al abrir la página se muestran todas las fechas. La ausencia de resultados no demuestra que el apoyo no exista fuera de la cartelera.'),
 (r'\b(archivo|eventos pasados|fechas pasadas|proximos eventos|eventos proximos)\b',
  'El catálogo abre en Todas las fechas y presenta primero las funciones por venir. Elige Próximas funciones para ver desde hoy en adelante, o Fechas pasadas · archivo para consultar registros anteriores. Las fichas del archivo conservan sus fuentes, pero no representan funciones próximas ni entradas disponibles.'),
 (r'\b(ejemplos|ficticios|simulados|datos reales|son reales|fuentes|evidencia|actualizad|actualizan)\b',
  'La cartelera cultural incluye enlaces del organizador y una fecha de consulta por ficha. Los ejemplos del curso se muestran por separado y están marcados como ficticios. La información no se actualiza en tiempo real: consulta cambios y disponibilidad en la fuente oficial. No marcamos un apoyo como disponible solo porque aparezca en otro evento del mismo recinto.'),
 (r'\b(comprar|reservar|pagar|boleto|boleteria|cancelar.*entrada|reembolso|descuento|cupos)\b',
  'Abre la ficha y pulsa Ver evento y entradas para consultar al organizador. Esta página no vende, cobra ni reserva entradas. Las tarifas, descuentos, invitaciones, cupos y devoluciones dependen del organizador; guardar en Mi visita no confirma una reserva.'),
 (r'\b(precio por confirmar|precio desconocido|precio desde|significa desde|precio orientativo|estimacion)\b',
  'Desde indica la tarifa mínima publicada y puede variar según la localidad o el descuento. Precio por confirmar no significa gratuito. Los precios orientativos solo se ofrecen en algunos ejemplos ficticios y no son tarifas oficiales.'),
 (r'\b(compartir|copiar.*enlace|enlace.*ficha)\b',
  'Dentro de una ficha pulsa Copiar enlace de esta ficha. La dirección conserva la función seleccionada. Si empieza con 127.0.0.1, solo funciona en la computadora donde está encendida la aplicación; no es todavía un enlace público.'),
 (r'\b(datos del catalogo|estadisticas|cuantas.*(funciones|actividades)|total de eventos)\b',
  None),
 (r'\b(mvc|arquitectura|codigo|github|java|python|sql|procedimiento)\b',
  'El proyecto separa el frontend, el backend Java con paquetes modelo, vista y controlador, el servicio Python y la base de datos. Java consulta datos mediante la infraestructura JDBC y procedimientos SQL guardados en database/procedures. El chat interpreta preguntas con un modelo local y reglas basadas en el catálogo; no es un modelo generativo.'),
 (r'\b(entrevista|usuarios reales|pruebas|88\s*%|87[.,]5|nielsen|evaluacion)\b',
  'Las pruebas técnicas revisan funciones y reglas del software. El porcentaje aproximado de 88 % corresponde a la rúbrica técnica documentada con Codex para la versión evaluada; no mide satisfacción ni equivale a una certificación. La validación con usuarios reales y lectores de pantalla sigue pendiente.'),
 (r'\b(sin internet|conexion|no carga|no funciona|no responde|servidor)\b',
  'Para usar esta versión debe estar encendida la aplicación en la computadora. El catálogo local puede seguir disponible sin consultar sitios externos, pero las fotografías, fuentes y voces Camila o Alex necesitan conexión. Si falla una consulta, usa Volver a intentar; el chat no reemplaza los filtros ni las fichas.'),
 (r'\b(buscar|filtro|filtrar)\b.*\b(como|funciona|uso)\b|como.*(buscar|filtrar)|limpiar filtros|deshacer limpieza',
  'Escribe un nombre o recinto y combina fecha, precio, distrito, disciplina y apoyos. En Apoyos de accesibilidad puedes seleccionar las condiciones que necesitas. Los apoyos seleccionados se exigen juntos. Puedes quitar una etiqueta, usar Limpiar filtros o recuperar la selección con Deshacer limpieza.'),
]

DEFINITIONS = {
 'lsp': ('lsp|lengua de senas|interpreta', 'LSP significa Lengua de Señas Peruana. La interpretación permite seguir el contenido en esa lengua. La orientación en LSP al ingresar y la interpretación del espectáculo son servicios distintos; revisa cuál está confirmado para la función.'),
 'subtitulos': ('subtitulo|sobretitulo', 'Los subtítulos o sobretítulos muestran el diálogo como texto. El formato descriptivo puede incluir sonidos relevantes y quién habla. Revisa si el apoyo cubre toda la función y si la proyección es visible desde tu localidad.'),
 'audiodescripcion': ('audiodescrip', 'La audiodescripción narra acciones, personajes y elementos visuales relevantes. No es lo mismo que leer los textos de esta página. Puede requerir un receptor o auriculares; confirma el equipo y su disponibilidad con el organizador.'),
 'bano_adaptado': ('bano adaptado|bano accesible', 'Un baño adaptado incluye condiciones de uso y espacio para distintas necesidades de movilidad. La ficha indica si está documentado en el recinto. Confirma ubicación, ruta y disponibilidad durante tu visita.'),
 'sin_escalones': ('sin escalones|rampa', 'Ingreso sin escalones indica una ruta de entrada apoyada en rampas, acceso a nivel o ascensores documentados. No garantiza que todas las áreas sean accesibles ni que un ascensor funcione en tiempo real.'),
 'silla_ruedas': ('silla de ruedas', 'Espacio para silla de ruedas indica una zona documentada para asistir a la actividad. No implica un préstamo de silla ni garantiza cupos; consulta la localidad y las condiciones con el recinto.'),
 'tactil': ('tactil', 'Un recorrido o material táctil permite explorar información mediante el tacto. Su existencia y alcance deben estar confirmados para la función o actividad específica.'),
}

def site_answer(text, state, items, today):
    defining = bool(re.search(r'que (es|son|significa)|en que consiste|diferencia|explica', text))
    if defining:
        for _, (pattern, answer) in DEFINITIONS.items():
            if re.search(pattern, text):
                return answer, []
    subject = None
    choices = [item for identifier in state.get('choice_ids', []) for item in items if item['id'] == identifier]
    ordinal = re.fullmatch(r'(?:la |el |opcion )?(primer[oa]|segund[oa]|tercer[oa]|[123])(?: por favor)?[.!? ]*', text)
    if choices and ordinal:
        index = {'primero':0,'primera':0,'segundo':1,'segunda':1,'tercero':2,'tercera':2,'1':0,'2':1,'3':2}[ordinal[1]]
        if index < len(choices): subject = choices[index]
    if choices and not subject:
        parts = requested_date(text)
        if parts:
            matches = [item for item in choices if at_requested_date(item,parts)]
            if len(matches) == 1: subject = matches[0]
            elif not matches:
                return 'No encontré esa fecha entre las funciones que te mostré. Elige una de sus fechas registradas o inicia otra búsqueda.', choices
    candidates = named_events(text, items, today)
    facts = bool(re.search(r'apoyos|tiene|cuenta con|hora|empieza|dura|direccion|donde|cuesta|precio|gratis|invitacion|puedo ir|entradas|mas (informacion|detalles)|el primero|esa funcion', text))
    if not subject and candidates and facts and requested_date(text):
        matches = [item for item in candidates if at_requested_date(item,requested_date(text))]
        if len(matches) == 1: subject = matches[0]
        elif not matches:
            state['choice_ids'] = [item['id'] for item in candidates[:3]]
            dates = ', '.join(item['date'] for item in candidates[:3])
            return 'No encontré esa función para la fecha indicada. Fechas registradas: '+dates+'. Puedes elegir una de ellas.', candidates[:3]
    if not subject and len(candidates) > 1 and facts:
        # No atribuir a una fecha los apoyos de otra función con el mismo título.
        selected = candidates[:3]
        state['choice_ids'] = [item['id'] for item in selected]
        options = '\n'.join(f"{index+1}. {item['date']} · {(item.get('time') or 'Horario por confirmar')[:5] if item.get('time') else 'Horario por confirmar'} · {item['venue']}" for index,item in enumerate(selected))
        return f"Encontré varias funciones de {selected[0]['title']}. ¿Cuál quieres consultar?\n{options}\nResponde primera, segunda o tercera, o indica la fecha.", selected
    if subject:
        facts = True
        state.pop('choice_ids', None)
    elif candidates:
        subject = candidates[0]
    if not subject and facts and state.get('last_ids') and re.search(r'\b(y|ese|esa|primero|sus|tiene|cuanto|cual|donde|hora)\b', text):
        subject = next((item for item in items if item['id'] == state['last_ids'][0]), None)
    if subject and facts:
        available = [SUPPORTS.get(c['code'], c['code']) for c in subject['conditions'] if c['state'] == 'DISPONIBLE']
        unknown = sum(c['state'] not in ['DISPONIBLE','NO_DISPONIBLE'] for c in subject['conditions'])
        price = subject.get('official_price')
        price_text = 'Precio por confirmar' if price is None else 'Ingreso gratuito' if price == 0 else ('Desde ' if subject.get('price_from') else '') + f'S/ {price:.2f}'
        answer = (f"{subject['title']} · {subject['date']} · {(subject.get('time') or 'Horario por confirmar')[:5] if subject.get('time') else 'Horario por confirmar'}.\n"
                  f"{subject['venue']} · {subject['district']}. {price_text}.\n"
                  f"Apoyos documentados: {', '.join(available) or 'ninguno confirmado'}. {unknown} por confirmar.")
        if re.search(r'direccion|donde|llegar', text):
            answer += '\nDirección registrada: ' + (subject.get('address') or 'consulta la fuente oficial') + '.'
        if subject.get('description'):
            answer += '\n' + subject['description']
        if subject['date'] < today.isoformat():
            answer += '\nEsta fecha ya pasó; es un registro del archivo.'
        answer += '\nAbre la ficha para distinguir apoyos del recinto y de la función, y consultar sus fuentes.'
        return answer, [subject]
    for pattern, answer in FAQ:
        if re.search(pattern, text):
            if answer is None:
                upcoming = sum(item['date'] >= today.isoformat() for item in items)
                answer = f'En este catálogo hay {len(items)} funciones registradas: {upcoming} con fecha de hoy o posterior y {len(items)-upcoming} con fecha pasada. Abre Datos del catálogo para explorar disciplina, distrito y estados de los apoyos. Las cifras del panel cambian con los filtros.'
            return answer, []
    return None
