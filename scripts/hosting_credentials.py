"""Resolve the restricted MySQL application's credential in memory."""
import hashlib
import hmac


def app_password(env):
    admin = env['CAL_MYSQL_ADMIN_PASSWORD']
    if not admin:
        raise ValueError('Falta la referencia a la contraseña administrada de MySQL.')
    configured = env.get('CAL_DB_PASSWORD', '')
    if len(configured) >= 24 and configured != admin:
        return configured
    schema = env.get('CAL_MYSQL_SCHEMA', 'railway')
    context = f'culturaaccesible/mysql-app/v1/{schema}'.encode()
    return hmac.new(admin.encode(), context, hashlib.sha256).hexdigest()
