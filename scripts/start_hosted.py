"""Run Python on loopback and serve the public application through Java."""
import os
import signal
import subprocess
import sys
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]


def stop(process):
    if process.poll() is None:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def main():
    env = {name: value for name, value in os.environ.items()
           if name not in {'CAL_MYSQL_ADMIN_USER', 'CAL_MYSQL_ADMIN_PASSWORD'}}
    host = env['CAL_MYSQL_HOST']
    port = int(env.get('CAL_MYSQL_PORT', '3306'))
    schema = env.get('CAL_MYSQL_SCHEMA', 'railway')
    env.update(
        CAL_BIND_ADDRESS='0.0.0.0', CAL_FORWARD_HEADERS='native',
        CAL_PYTHON_URL='http://127.0.0.1:8001', CAL_DB_USER='cal_public_app',
        CAL_DB_URL=(
            f'jdbc:mysql://{host}:{port}/{schema}?connectionTimeZone=America/Lima'
            '&sslMode=REQUIRED&noAccessToProcedureBodies=true'
        ),
    )
    if 'CAL_DB_PASSWORD' not in env:
        raise RuntimeError('Falta la variable CAL_DB_PASSWORD.')

    def terminate(_signal, _frame):
        raise SystemExit(0)

    signal.signal(signal.SIGTERM, terminate)
    python_env = {key: value for key, value in env.items() if not key.startswith(('CAL_DB_', 'CAL_MYSQL_'))}
    python = subprocess.Popen(
        [sys.executable, '-m', 'uvicorn', 'main:app', '--host', '127.0.0.1', '--port', '8001'],
        cwd=ROOT / 'python-service', env=python_env,
    )
    try:
        for _ in range(30):
            if python.poll() is not None:
                raise RuntimeError('El servicio Python se cerró al iniciar.')
            try:
                with urlopen('http://127.0.0.1:8001/health', timeout=1):
                    break
            except (URLError, TimeoutError):
                time.sleep(1)
        else:
            raise RuntimeError('El servicio Python no respondió.')

        java = subprocess.Popen(['java', '-jar', 'app.jar'], cwd=ROOT, env=env)
        try:
            while java.poll() is None and python.poll() is None:
                time.sleep(1)
            return java.returncode if java.returncode is not None else 1
        finally:
            stop(java)
    finally:
        stop(python)


if __name__ == '__main__':
    sys.exit(main())
