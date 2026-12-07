from datetime import date
import pytest
from assistant import reply

TODAY=date(2026,11,25)
ITEMS=[dict(id=90,title='Kayara, la princesa inca · AcceCine',date='2026-11-26',time='10:00:00',category='Cine',district='Cercado de Lima',venue='Cineplanet Centro Cívico',address='Consultar organizador',official_price=0,price_from=False,description='Función especial. Ingreso solo con invitación.',conditions=[dict(code=c,state='DISPONIBLE',scope='FUNCION') for c in ['lsp','subtitulos','audiodescripcion']]),dict(id=91,title='Sesiones GTN',date='2026-11-27',time=None,category='Música',district='San Borja',venue='Gran Teatro Nacional',official_price=None,conditions=[dict(code='bano_adaptado',state='DISPONIBLE',scope='RECINTO')])]

@pytest.mark.parametrize('message,expected',[
 ('¿Cómo guardo una función en Mi visita?','no reserva'),
 ('¿Tengo que registrarme?','sin registrarte'),
 ('¿Es gratis usar la página?','gratuito'),
 ('¿La página es gratuita?','gratuito'),
 ('¿Cómo funciona esta página?','Ver ficha'),
 ('¿Qué es LSP?','Lengua de Señas Peruana'),
 ('Explícame la audiodescripción','narra'),
 ('¿Cómo puedo reportar un dato incorrecto?','pendiente de revisión'),
 ('¿Qué significa No confirmado?','no significa'),
 ('¿Cómo escucho la página con una voz natural?','Camila'),
 ('¿Cómo puedo usar el teclado?','Escape'),
 ('¿Puedo agrandar el texto?','Accesibilidad'),
 ('¿Guardan mis datos personales?','Microsoft'),
 ('¿Cómo compartir el enlace de una ficha?','127.0.0.1'),
 ('¿Los datos son reales o son ejemplos ficticios?','por separado'),
 ('No aparecen eventos con LSP, el filtro está vacío','se combinan'),
 ('¿Está certificada la accesibilidad con lectores de pantalla?','pendiente'),
 ('¿Qué arquitectura usa el proyecto Java y Python?','procedimientos SQL'),
 ('¿Cuántas funciones hay en total de eventos?','2 funciones'),
])
def test_site_questions_are_answered_without_searching_unrelated_events(message,expected):
    result=reply(message,{},ITEMS,TODAY)
    assert expected.casefold() in result['reply'].casefold()
    assert not result['items']

@pytest.mark.parametrize('message', ['¿Cuánto cuesta Premium?', '¿Qué suscripciones hay?', '¿Cuáles son los planes disponibles?'])
def test_proposed_plans_do_not_claim_active_billing(message):
    result=reply(message,{},ITEMS,TODAY)
    assert '45 al mes' in result['reply']
    assert '2.000 al año' in result['reply']
    assert 'no se activan ni se cobran' in result['reply']
    assert not result['items']

@pytest.mark.parametrize('message', ['¿Qué incluye Business?', 'Soy una organización', 'Quiero publicar una actividad'])
def test_business_draft_is_not_a_published_event_or_access_to_personal_data(message):
    result=reply(message,{},ITEMS,TODAY)
    assert 'borrador' in result['reply']
    assert 'no se publica automáticamente' in result['reply']
    assert 'no hay acceso a datos personales' in result['reply']
    assert not result['items']

def test_named_event_answer_keeps_the_invitation_requirement():
    result=reply('¿Qué apoyos tiene Kayara?',{},ITEMS,TODAY)
    assert result['items'][0]['id']==90
    assert 'audiodescripción' in result['reply'] and 'solo con invitación' in result['reply']

def test_followup_refers_to_the_previous_results():
    first=reply('eventos con audiodescripción',{},ITEMS,TODAY)
    result=reply('¿Y a qué hora empieza el primero?',first['context'],ITEMS,TODAY)
    assert result['items'][0]['id']==90 and '10:00' in result['reply']

def test_followup_after_a_direct_event_question():
    first=reply('¿Qué apoyos tiene Kayara?',{},ITEMS,TODAY)
    result=reply('¿Y a qué hora empieza?',first['context'],ITEMS,TODAY)
    assert result['items'][0]['id']==90 and '10:00' in result['reply']

def test_sensory_support_search_is_not_confused_with_a_definition():
    result=reply('quiero eventos con subtítulos',{},ITEMS,TODAY)
    assert result['total']==1 and result['items'][0]['id']==90

def test_unpublished_price_is_never_invented_in_an_event_answer():
    result=reply('¿Cuánto cuesta Sesiones GTN?',{},ITEMS,TODAY)
    assert 'Precio por confirmar' in result['reply']

def test_account_help_matches_the_mvp2_features():
    result=reply('¿Cómo puedo crear una cuenta?',{},ITEMS,TODAY)
    assert 'Mi cuenta' in result['reply'] and '15 a 128' in result['reply']
    assert 'no está implementado' not in result['reply']

@pytest.mark.parametrize('message',[
    '¿Cómo creo una cuenta y guardo mis visitas?',
    'Quiero registrarme',
    '¿Cómo inicio sesión?',
    '¿Cómo cierro sesión?',
    '¿Tengo una cuenta para guardar favoritos?',
    '¿Puedo abrir mi cuenta?',
])
def test_common_account_phrases_are_recognized(message):
    result=reply(message,{},ITEMS,TODAY)
    assert 'Mi cuenta' in result['reply']
    assert not result['items']

def test_password_recovery_is_not_invented():
    result=reply('Olvidé mi contraseña, ¿cómo recuperarla?',{},ITEMS,TODAY)
    assert 'todavía no permite' in result['reply']

def test_multiple_dates_require_a_choice_then_keep_the_right_function():
    items=[ITEMS[0],dict(ITEMS[0],id=92,date='2026-11-27',time='15:00:00',conditions=[])]
    first=reply('¿Qué apoyos tiene Kayara?',{},items,TODAY)
    assert first['context']['choice_ids']==[90,92]
    assert 'varias funciones' in first['reply']
    second=reply('la segunda',first['context'],items,TODAY)
    assert [item['id'] for item in second['items']]==[92]
    assert 'ninguno confirmado' in second['reply'] and '15:00' in second['reply']
    assert not second['context'].get('choice_ids')

def test_date_can_resolve_the_chat_choice():
    items=[ITEMS[0],dict(ITEMS[0],id=92,date='2026-11-27')]
    first=reply('¿A qué hora empieza Kayara?',{},items,TODAY)
    second=reply('el 27 de noviembre',first['context'],items,TODAY)
    assert [item['id'] for item in second['items']]==[92]

def test_an_unlisted_month_is_not_replaced_by_another_function_date():
    first=reply('¿Qué apoyos tiene Kayara el 26 de diciembre?',{},ITEMS,TODAY)
    assert 'No encontré' in first['reply']
    assert 'Apoyos documentados:' not in first['reply']

def test_a_day_number_is_not_mistaken_for_a_choice_number():
    items=[ITEMS[0],dict(ITEMS[0],id=92,date='2026-11-27'),dict(ITEMS[0],id=93,date='2026-11-28')]
    first=reply('¿Qué apoyos tiene Kayara?',{},items,TODAY)
    second=reply('el 3 de diciembre',first['context'],items,TODAY)
    assert 'No encontré' in second['reply']
    assert 'Apoyos documentados:' not in second['reply']
