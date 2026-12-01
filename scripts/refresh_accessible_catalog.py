"""Actualización documentada del 25/11/2026. No convierte servicios generales en apoyos de función."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATE = '2026-11-25'
GTN_ACCESS = 'https://granteatronacional.pe/noticia/servicios-de-accesibilidad-del-gran-teatro-nacional'
FESTIVAL = 'https://www.accecine.org/index.php'
ANNIVERSARY = 'https://granteatronacional.pe/evento/14deg-aniversario-del-gran-teatro-nacional'
CODES = ['silla_ruedas','sin_escalones','bano_adaptado','lsp','subtitulos','audiodescripcion','tactil']

def conditions(confirmed, source=FESTIVAL):
    return [dict(code=code,state='DISPONIBLE' if code in confirmed else 'NO_CONFIRMADO',scope='FUNCION',
        note=confirmed.get(code,'La programación no confirma este apoyo para esta función. Consulta al organizador.'),
        source_url=source,reviewed_at=DATE) for code in CODES]

def refresh():
    path = ROOT/'database/seeds/catalogo-oficial.json'
    data = json.loads(path.read_text(encoding='utf-8'))
    for item in data['items']:
        if item['venue'] == 'Gran Teatro Nacional':
            item['address'] = 'Av. Javier Prado Este 2225, San Borja, Lima.'
            for code, note in {
                'sin_escalones':'El GTN publica rampas externas e internas y ascensores. Confirma la ruta y la operación durante tu visita.',
                'bano_adaptado':'El GTN publica baños adaptados como parte de su infraestructura. Confirma su ubicación y disponibilidad durante la función.',
            }.items():
                item['conditions'] = [c for c in item['conditions'] if c['code'] != code]
                item['conditions'].append(dict(code=code,state='DISPONIBLE',scope='RECINTO',note=note,source_url=GTN_ACCESS,reviewed_at=DATE))
    new = []
    kayara = {
        'lsp':'El festival anuncia la adaptación de Kayara en Lengua de Señas Peruana para Cine inclusivo infantil.',
        'subtitulos':'El festival anuncia subtitulado descriptivo para esta versión de Kayara.',
        'audiodescripcion':'El festival anuncia audiodescripción para esta versión de Kayara.',
    }
    for date,venue,district in [('2026-11-24','Cineplanet Santa Catalina','La Victoria'),('2026-11-25','Cineplanet Norte','Independencia'),('2026-11-26','Cineplanet Centro Cívico','Cercado de Lima')]:
        new.append(dict(external_id='accecine-kayara-'+date,title='Kayara, la princesa inca · AcceCine',
            description='Función especial de Cine inclusivo infantil. Ingreso solo con invitación para los grupos participantes; la publicación no ofrece reserva abierta al público. Versión adaptada con LSP, audiodescripción y subtitulado descriptivo.',
            category='Cine',district=district,venue=venue,date=date,time='10:00:00',official_price=0,price_from=False,
            official_url=FESTIVAL,image_url='https://www.accecine.org/images/kayara.jpg',image_alt='Afiche de Kayara, la princesa inca, publicado por AcceCine',image_credit='AcceCine / Tunche Films',consulted_at=DATE,conditions=conditions(kayara)))
    for date,title in [('2026-11-25','Milagros, una osa extraordinaria'),('2026-11-26','Nada sobre nosotros'),('2026-11-27','Un mundo para Julius')]:
        new.append(dict(external_id='accecine-cenarebe-'+date,title=title+' · AcceCine',
            description='Proyección de la programación descentralizada de AcceCine en Lima. El festival anuncia audiodescripción y subtitulado descriptivo en sus películas e ingreso libre. Consulta aforo y cambios con el organizador.',
            category='Cine',district='Lince',venue='Auditorio principal de CENAREBE',address='Calle Manuel Gómez 435, Lince, Lima.',date=date,time='17:00:00',official_price=0,price_from=False,
            official_url=FESTIVAL,image_url=None,image_alt=None,image_credit='AcceCine',consulted_at=DATE,
            conditions=conditions({'subtitulos':'La programación del festival anuncia subtitulado descriptivo en sus películas.','audiodescripcion':'La programación del festival anuncia audiodescripción en sus películas.'})))
    anniversary = dict(external_id='gtn-14-aniversario-2026',title='14.° Aniversario del Gran Teatro Nacional',
        description='Registro histórico del concierto del 12 de julio de 2026. La publicación anunció LSP y sobretítulos en vivo, espacios reservados para sillas de ruedas e ingreso libre con inscripción. La función ya se realizó.',
        category='Música',district='San Borja',venue='Gran Teatro Nacional',address='Av. Javier Prado Este 2225, San Borja, Lima.',date='2026-07-12',time='18:00:00',official_price=0,price_from=False,
        official_url=ANNIVERSARY,image_url='https://granteatronacional.pe/sites/default/files/ImagenesEvento/gtn14.jpg',image_alt='Afiche del 14.° aniversario del Gran Teatro Nacional',image_credit='Gran Teatro Nacional',consulted_at=DATE,
        conditions=conditions({'lsp':'La publicación de esta función anunció interpretación en Lengua de Señas Peruana.','subtitulos':'La publicación de esta función anunció sobretítulos en vivo.','silla_ruedas':'La publicación de esta función anunció espacios reservados para usuarios de silla de ruedas.'},ANNIVERSARY))
    # Infraestructura documentada, diferente de los servicios sensoriales de la función.
    for c in anniversary['conditions']:
        if c['code'] in ['sin_escalones','bano_adaptado']:
            c.update(state='DISPONIBLE',scope='RECINTO',source_url=GTN_ACCESS,note='Infraestructura publicada por el GTN: rampas, ascensores y baños adaptados. Confirmar ubicación y operación con el recinto.')
    new.append(anniversary)
    ids = {item['external_id'] for item in new}
    data['items'] = [item for item in data['items'] if item['external_id'] not in ids] + new
    data['consulted_at'] = DATE
    data['note'] = 'Cartelera base del 17/10/2026 ampliada el 25/11/2026 con programación y accesibilidad de fuentes primarias. Cada función conserva su fecha de consulta; los ejemplos ficticios siguen separados.'
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'{len(new)} funciones documentadas añadidas o actualizadas. {len(data["items"])} funciones en la cartelera.')

if __name__ == '__main__': refresh()
