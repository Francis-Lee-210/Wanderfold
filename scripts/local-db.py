#!/usr/bin/env python3
"""Manage only this checkout's isolated, loopback PostgreSQL cluster."""

import argparse
from datetime import datetime, timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path
import secrets
import re
import shutil
import subprocess


ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / '.cache' / 'postgres'
DATA = CACHE / 'data'
CONFIG = CACHE / 'connection.json'
PORT = 55437
BACKUPS = ROOT / '.cache' / 'backups'


def pg_tool(name):
    configured = os.environ.get('SWAYBOUND_PG_BIN')
    if configured:
        candidate = Path(configured) / name
    else:
        candidate = Path('/opt/homebrew/opt/postgresql@16/bin') / name
        if not candidate.exists():
            found = shutil.which(name)
            if not found:
                raise SystemExit('Install PostgreSQL 16, or set SWAYBOUND_PG_BIN.')
            candidate = Path(found)
    return str(candidate)


def run(name, *args, **kwargs):
    return subprocess.run([pg_tool(name), *map(str, args)], **kwargs)


def backup_operation(command, archive, connection_args, environment):
    """Restore only into a newly created disposable database, never the app DB."""
    BACKUPS.mkdir(parents=True, mode=0o700, exist_ok=True)
    os.chmod(BACKUPS, 0o700)

    def checked(name, *args):
        result = run(name, *args, env=environment, capture_output=True, text=True)
        if result.returncode:
            # Restore errors can contain row values; never echo private data.
            raise SystemExit(f'{name} failed (exit {result.returncode}); no app database was replaced.')
        return result.stdout

    if command == 'backup':
        stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
        archive = BACKUPS / f'swaybound-{stamp}-{secrets.token_hex(4)}.dump'
        archive.touch(mode=0o600, exist_ok=False)
        try:
            checked('pg_dump', *connection_args, '-d', 'swaybound', '--format=custom',
                    '--no-owner', '--no-privileges', '--file', archive)
        except BaseException:
            archive.unlink(missing_ok=True)
            raise
        metadata = {
            'format': 'swaybound-local-backup-v1', 'database': 'swaybound',
            'createdAt': datetime.now(timezone.utc).isoformat(),
            'bytes': archive.stat().st_size,
            'sha256': hashlib.sha256(archive.read_bytes()).hexdigest(),
            'restoreVerified': False,
        }
    else:
        archive = Path(archive).resolve()
        if archive.parent != BACKUPS.resolve() or archive.suffix != '.dump':
            raise SystemExit('Use a backup produced by this checkout under .cache/backups.')
        metadata_file = archive.with_suffix('.json')
        if not archive.is_file() or not metadata_file.is_file():
            raise SystemExit('Backup archive or its verification manifest is missing.')
        metadata = json.loads(metadata_file.read_text())
        if (metadata.get('format') != 'swaybound-local-backup-v1'
                or metadata.get('database') != 'swaybound'
                or metadata.get('sha256') != hashlib.sha256(archive.read_bytes()).hexdigest()):
            raise SystemExit('Backup manifest/hash mismatch; refusing to restore.')
        checked('pg_restore', '--list', archive)
        temporary_database = f'swaybound_restore_check_{secrets.token_hex(8)}'
        checked('createdb', *connection_args, temporary_database)
        try:
            checked('pg_restore', *connection_args, '-d', temporary_database,
                    '--exit-on-error', '--no-owner', '--no-privileges', archive)
            table_names = checked('psql', *connection_args, '-d', temporary_database,
                                  '-XAt', '-v', 'ON_ERROR_STOP=1', '-c',
                                  "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename").splitlines()
            counts = {}
            for table in table_names:
                quoted = '"' + table.replace('"', '""') + '"'
                counts[table] = int(checked('psql', *connection_args, '-d', temporary_database,
                                           '-XAt', '-v', 'ON_ERROR_STOP=1', '-c',
                                           f'SELECT count(*) FROM public.{quoted}').strip())
            if not counts:
                raise SystemExit('Restored database has no application tables.')
            metadata.update(restoreVerified=True,
                            verifiedAt=datetime.now(timezone.utc).isoformat(),
                            restoredTableCounts=counts)
        finally:
            # Only this invocation's random database is eligible for cleanup.
            checked('dropdb', *connection_args, temporary_database)

    metadata_file = archive.with_suffix('.json')
    with metadata_file.open('w', encoding='utf-8') as handle:
        os.chmod(metadata_file, 0o600)
        json.dump(metadata, handle, indent=2)
        handle.write('\n')
    print(json.dumps({'archive': str(archive), **metadata}, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['start', 'stop', 'status', 'check', 'backup', 'verify-backup'])
    parser.add_argument('archive', nargs='?', help='Archive path for verify-backup only')
    options = parser.parse_args()
    command = options.command
    if (command == 'verify-backup') != bool(options.archive):
        parser.error('Only verify-backup requires an archive path.')
    if command in ('stop', 'status'):
        if not DATA.exists():
            print('Project database has not been initialized.')
            return
        args = ['-D', DATA, command]
        if command == 'stop':
            args += ['-m', 'fast', '-w']
        raise SystemExit(run('pg_ctl', *args).returncode)

    CACHE.mkdir(parents=True, exist_ok=True)
    if not CONFIG.exists():
        if DATA.exists() or command != 'start':
            raise SystemExit('Project connection metadata is missing; refusing to guess credentials.')
        config = {'user': 'swaybound', 'password': secrets.token_urlsafe(32), 'port': PORT}
        with CONFIG.open('x', encoding='utf-8') as handle:
            os.chmod(CONFIG, 0o600)
            json.dump(config, handle)
    config = json.loads(CONFIG.read_text())
    if config['port'] != PORT or config['user'] != 'swaybound':
        raise SystemExit('Unexpected project database configuration.')
    environment = dict(os.environ, PGPASSWORD=config['password'])
    connection_args = ['-h', '127.0.0.1', '-p', str(PORT), '-U', config['user']]

    if command in ('backup', 'verify-backup'):
        backup_operation(command, options.archive, connection_args, environment)
        return

    if command == 'start':
        if not (DATA / 'PG_VERSION').exists():
            password_file = CACHE / 'init-password'
            with password_file.open('x') as handle:
                os.chmod(password_file, 0o600)
                handle.write(config['password'])
            try:
                run('initdb', '-D', DATA, '-U', config['user'], '--pwfile', password_file,
                    '--auth-host=scram-sha-256', '--auth-local=scram-sha-256',
                    '--encoding=UTF8', '--locale=C', '--no-instructions', check=True)
            finally:
                password_file.unlink(missing_ok=True)
        status = run('pg_ctl', '-D', DATA, 'status', stdout=subprocess.DEVNULL,
                     stderr=subprocess.DEVNULL)
        if status.returncode != 0:
            run('pg_ctl', '-D', DATA, '-l', CACHE / 'server.log', '-o',
                "-h 127.0.0.1 -p 55437 -c unix_socket_directories=''", '-w', 'start', check=True)
        for database in ('swaybound', 'swaybound_test'):
            exists = run('psql', *connection_args, '-d', 'postgres', '-tAc',
                         f"SELECT 1 FROM pg_database WHERE datname='{database}'",
                         capture_output=True, text=True, env=environment, check=True)
            if exists.stdout.strip() != '1':
                run('createdb', *connection_args, database, env=environment, check=True)
        # Preserve configured values; add a new required secret only if absent.
        local_env = ROOT / '.env.local'
        if not local_env.exists():
            with local_env.open('x') as handle:
                os.chmod(local_env, 0o600)
                handle.write('HOST=127.0.0.1\nPORT=3000\n')
                for key, database in [('DATABASE_URL', 'swaybound'), ('TEST_DATABASE_URL', 'swaybound_test')]:
                    handle.write(f'{key}=postgresql://swaybound:{config["password"]}@127.0.0.1:{PORT}/{database}\n')
                handle.write(f'BETTER_AUTH_SECRET={secrets.token_urlsafe(48)}\n')
                handle.write('BETTER_AUTH_URL=http://127.0.0.1:3000\nWEB_ORIGIN=http://127.0.0.1:5173\n')
        with local_env.open('a+') as handle:
            fcntl.flock(handle, fcntl.LOCK_EX)
            handle.seek(0)
            existing = handle.read()
            if not re.search(r'^\s*(?:export\s+)?PLAYTEST_PIN_HMAC_SECRET\s*=', existing, re.MULTILINE):
                handle.write(('' if existing.endswith('\n') else '\n') + f'PLAYTEST_PIN_HMAC_SECRET={secrets.token_urlsafe(48)}\n')
                handle.flush()
                os.fsync(handle.fileno())
            os.chmod(local_env, 0o600)
        print('Project database ready on loopback port 55437; local env preserved/prepared.')

    run('psql', *connection_args, '-d', 'swaybound_test', '-v', 'ON_ERROR_STOP=1', '-c',
        'BEGIN; CREATE TEMP TABLE readiness(value integer); INSERT INTO readiness VALUES (42); '
        'SELECT value FROM readiness; ROLLBACK;', env=environment, check=True)


if __name__ == '__main__':
    main()
