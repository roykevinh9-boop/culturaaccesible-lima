"""Prepare a dedicated hosted schema using only the seed data kept in Git."""
import os
import re
import time

import pymysql

from catalog_import import import_catalog
from install_procedures import install, procedure_scripts
from setup_database import ROOT, execute_sql


APP_USER = 'cal_public_app'
CATALOG_TABLES = (
    'categorias', 'distritos', 'recintos', 'eventos', 'funciones',
    'tipos_apoyo', 'evidencias', 'condiciones',
)


def connect():
    for attempt in range(15):
        try:
            return pymysql.connect(
                host=os.environ['CAL_MYSQL_HOST'],
                port=int(os.environ.get('CAL_MYSQL_PORT', '3306')),
                user=os.environ.get('CAL_MYSQL_ADMIN_USER', 'root'),
                password=os.environ['CAL_MYSQL_ADMIN_PASSWORD'],
                charset='utf8mb4', autocommit=True, connect_timeout=4,
                client_flag=pymysql.constants.CLIENT.MULTI_STATEMENTS,
            )
        except pymysql.OperationalError as exc:
            if attempt == 14 or exc.args[0] not in (2003, 2006, 2013):
                raise
            time.sleep(2)


def main():
    schema = os.environ.get('CAL_MYSQL_SCHEMA', 'railway')
    if not re.fullmatch(r'[a-z][a-z0-9_]{0,48}', schema) or schema == 'culturaaccesible':
        raise ValueError('Configura un esquema exclusivo para el despliegue.')
    password = os.environ['CAL_DB_PASSWORD']
    if len(password) < 24 or password == os.environ['CAL_MYSQL_ADMIN_PASSWORD']:
        raise ValueError('Usa una contraseña independiente de al menos 24 caracteres para la app.')
    routines = procedure_scripts()
    with connect() as db:
        with db.cursor() as cursor:
            cursor.execute('SELECT GET_LOCK(%s, 60)', ('cal-deploy:' + schema,))
            if cursor.fetchone()[0] != 1:
                raise RuntimeError('Hay otra preparación de la base en curso.')
            cursor.execute(f'CREATE DATABASE IF NOT EXISTS `{schema}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci')
        db.select_db(schema)
        execute_sql(db, ROOT / 'database/schema/01_schema.sql')
        execute_sql(db, ROOT / 'database/seeds/02_demo.sql')
        execute_sql(db, ROOT / 'database/migrations/05_cuentas_y_visitas.sql')
        import_catalog(db, force=True)
        install(db)
        with db.cursor() as cursor:
            cursor.execute("CREATE USER IF NOT EXISTS %s@%s IDENTIFIED BY %s", (APP_USER, '%', password))
            cursor.execute("ALTER USER %s@%s IDENTIFIED BY %s", (APP_USER, '%', password))
            # Las rutinas de catálogo y reportes ejecutan con los permisos del invocador.
            for table in CATALOG_TABLES:
                cursor.execute(f"GRANT SELECT ON `{schema}`.`{table}` TO '{APP_USER}'@'%'")
            cursor.execute(f"GRANT INSERT ON `{schema}`.reportes TO '{APP_USER}'@'%'")
            for name, _ in routines:
                cursor.execute(f"GRANT EXECUTE ON PROCEDURE `{schema}`.`{name}` TO '{APP_USER}'@'%'")
    print('Base pública preparada con el catálogo del repositorio.')


if __name__ == '__main__':
    main()
