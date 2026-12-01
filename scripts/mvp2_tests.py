"""Escenarios del MVP2 con cuentas ficticias y sesiones independientes en localhost."""
from pathlib import Path
from datetime import datetime
import hashlib
import http.cookiejar
import json
import secrets
import unittest
import urllib.request
import urllib.error
import uuid
import pymysql

ROOT=Path(__file__).resolve().parents[1]
BASE='http://127.0.0.1:8080'

class Client:
    def __init__(self):
        self.cookies=http.cookiejar.CookieJar()
        self.opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.cookies))
        self.csrf=''
    def call(self,path,body=None,method='GET',headers=None):
        values={'Content-Type':'application/json','X-CAL-Request':'account-v1','Origin':BASE}
        if self.csrf:values['X-CSRF-Token']=self.csrf
        values.update(headers or {})
        request=urllib.request.Request(BASE+path,data=None if body is None else json.dumps(body).encode(),headers=values,method=method)
        try:
            with self.opener.open(request,timeout=15) as response:
                data=json.load(response)
                if isinstance(data,dict) and data.get('csrf_token'):self.csrf=data['csrf_token']
                return response.status,data,response.headers
        except urllib.error.HTTPError as error:return error.code,json.load(error),error.headers

class MVP2Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.created=[]
        cls.config=json.loads((ROOT/'.local/runtime.json').read_text())
        client=Client();status,data,_=client.call('/api/functions?source=official')
        assert status==200 and len(data['items'])>=2
        cls.ids=[item['id'] for item in data['items'][:2]]
    @classmethod
    def tearDownClass(cls):
        cfg=cls.config
        with pymysql.connect(host='127.0.0.1',port=cfg['db_port'],user='root',password=cfg['root_password'],database=cfg['db_name'],autocommit=True) as db:
            with db.cursor() as cursor:
                for user_id,email in cls.created:
                    assert email.startswith('mvp2-qa-') and email.endswith('@example.test')
                    cursor.execute('DELETE FROM usuarios WHERE id=%s AND correo=%s AND nombre=%s',(user_id,email,'Prueba automática MVP2'))
    def new_account(self):
        client=Client();email='mvp2-qa-'+uuid.uuid4().hex+'@example.test';password=secrets.token_urlsafe(24)
        status,data,headers=client.call('/api/account/register',dict(name='Prueba automática MVP2',email=email,password=password),'POST')
        self.assertEqual(status,200);self.created.append((data['user']['id'],email))
        return client,email,password,data,headers
    def test_01_registration_and_hashes(self):
        client,email,password,data,headers=self.new_account()
        self.assertTrue(data['authenticated']);self.assertEqual(data['saved_ids'],[])
        self.assertIn('HttpOnly',headers['Set-Cookie']);self.assertIn('SameSite=Lax',headers['Set-Cookie']);self.assertEqual(headers['Cache-Control'],'no-store')
        self.assertNotIn(password,json.dumps(data));self.assertNotIn('password_hash',data['user'])
        cfg=self.config
        with pymysql.connect(host='127.0.0.1',port=cfg['db_port'],user='root',password=cfg['root_password'],database=cfg['db_name']) as db:
            with db.cursor() as cursor:
                cursor.execute('SELECT password_hash FROM usuarios WHERE correo=%s',(email,));encoded=cursor.fetchone()[0]
                self.assertTrue(encoded.startswith('pbkdf2-sha256$600000$'));self.assertNotEqual(encoded,password)
    def test_02_duplicate_invalid_and_wrong_credentials(self):
        client,email,password,_,_=self.new_account()
        self.assertEqual(client.call('/api/account/register',dict(name='Prueba automática MVP2',email=email,password=password),'POST')[0],409)
        self.assertEqual(client.call('/api/account/register',dict(name='Prueba',email='bad-email',password='short'),'POST')[0],400)
        self.assertEqual(client.call('/api/account/login',dict(email=email,password='Una contraseña equivocada'),'POST')[0],401)
    def test_03_saved_visit_returns_in_an_independent_session(self):
        client,email,password,_,_=self.new_account();identifier=self.ids[0]
        self.assertEqual(client.call('/api/account/visits/'+str(identifier),method='PUT')[0],200)
        other=Client();status,data,_=other.call('/api/account/login',dict(email=email,password=password),'POST')
        self.assertEqual(status,200);self.assertEqual(data['saved_ids'],[identifier])
        self.assertEqual(other.call('/api/account/visits/'+str(identifier),method='DELETE')[1]['saved_ids'],[])
        self.assertEqual(client.call('/api/account')[1]['saved_ids'],[])
    def test_04_account_isolation_and_explicit_import(self):
        first,*_=self.new_account();second,*_=self.new_account()
        first.call('/api/account/visits/'+str(self.ids[0]),method='PUT')
        self.assertEqual(second.call('/api/account')[1]['saved_ids'],[])
        result=second.call('/api/account/visits/import',{'ids':[self.ids[1],self.ids[1],999999999]},'POST')
        self.assertEqual(result[0],200);self.assertEqual(result[1]['saved_ids'],[self.ids[1]])
        self.assertEqual(first.call('/api/account')[1]['saved_ids'],[self.ids[0]])
    def test_05_csrf_logout_and_cookie_replay(self):
        client,*_=self.new_account();cookie=next(cookie.value for cookie in client.cookies if cookie.name=='cal_session')
        path='/api/account/visits/'+str(self.ids[0])
        self.assertEqual(client.call(path,method='PUT',headers={'X-CSRF-Token':'forged'})[0],403)
        self.assertEqual(client.call(path,method='PUT',headers={'Origin':'https://example.org'})[0],403)
        self.assertEqual(client.call('/api/account/logout',method='POST')[0],200)
        self.assertFalse(Client().call('/api/account',headers={'Cookie':'cal_session='+cookie})[1]['authenticated'])
        self.assertEqual(client.call(path,method='PUT')[0],401)
    def test_06_session_expiry_does_not_remove_a_saved_visit(self):
        client,email,password,data,_=self.new_account();identifier=self.ids[0]
        client.call('/api/account/visits/'+str(identifier),method='PUT')
        cookie=next(cookie.value for cookie in client.cookies if cookie.name=='cal_session')
        cfg=self.config
        with pymysql.connect(host='127.0.0.1',port=cfg['db_port'],user='root',password=cfg['root_password'],database=cfg['db_name'],autocommit=True) as db:
            with db.cursor() as cursor:cursor.execute('UPDATE sesiones_usuario SET expira_en=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 SECOND) WHERE token_hash=%s AND usuario_id=%s',(hashlib.sha256(cookie.encode()).hexdigest(),data['user']['id']))
        self.assertFalse(client.call('/api/account')[1]['authenticated'])
        self.assertEqual(client.call('/api/account/login',dict(email=email,password=password),'POST')[1]['saved_ids'],[identifier])
    def test_07_archive_and_counts_are_based_on_confirmed_data(self):
        client=Client();today=client.call('/api/metadata')[1]['today']
        upcoming=client.call('/api/functions?date=upcoming')[1];past=client.call('/api/functions?date=past')[1]
        self.assertTrue(upcoming['items']);self.assertTrue(past['items']);self.assertTrue(all(item['date']>=today for item in upcoming['items']));self.assertTrue(all(item['date']<today for item in past['items']))
        self.assertTrue(upcoming['support_counts']['lsp']>0)
        empty=client.call('/api/functions?needs=lsp&needs=audiodescripcion&needs=bano_adaptado')[1]
        self.assertEqual(empty['total'],0);self.assertTrue(empty['relaxations']);self.assertTrue(all(option['total']>0 for option in empty['relaxations']))

if __name__=='__main__':
    result=unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromTestCase(MVP2Tests))
    target=ROOT/'docs/evidencias/mvp2-pruebas-2026-11-25.json'
    target.write_text(json.dumps({'executed_at':datetime.now().astimezone().isoformat(),'scope':'Pruebas técnicas locales con cuentas ficticias; no representan una validación con participantes.','tests':result.testsRun,'failures':len(result.failures),'errors':len(result.errors),'passed':result.wasSuccessful(),'scenarios':['Registro y protección de contraseñas','Validación de datos y credenciales','Visita recuperada en otra sesión','Aislamiento entre cuentas e importación','Protección CSRF y cierre de sesión','Vencimiento sin pérdida de guardados','Archivo y filtros de apoyos']},ensure_ascii=False,indent=2),encoding='utf-8')
    raise SystemExit(not result.wasSuccessful())
