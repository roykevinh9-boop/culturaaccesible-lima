"""Voces en español; audio temporal en memoria, sin almacenar conversaciones."""
import asyncio
import hashlib
import time
from collections import OrderedDict
import edge_tts

VOICES = {'camila': 'es-PE-CamilaNeural', 'alex': 'es-PE-AlexNeural'}
_cache = OrderedDict()
_gate = asyncio.Semaphore(2)
MAX_CACHE_BYTES = 12_000_000


async def synthesize(text, voice):
    text = ' '.join(text.split())
    if not text or len(text) > 1200 or voice not in VOICES:
        raise ValueError('Selecciona una voz y un texto de hasta 1200 caracteres.')
    key = hashlib.sha256((voice + '\0' + text).encode()).hexdigest()
    async with _gate:
        now = time.monotonic()
        for expired in [k for k, (stamp, _) in _cache.items() if now - stamp > 1800]:
            _cache.pop(expired)
        if key in _cache:
            _cache.move_to_end(key)
            return _cache[key][1]
        async def generate():
            parts = []
            async for chunk in edge_tts.Communicate(text, VOICES[voice], rate='-5%').stream():
                if chunk['type'] == 'audio':
                    parts.append(chunk['data'])
            audio = b''.join(parts)
            if not audio:
                raise RuntimeError('No se recibió audio.')
            return audio
        audio = await asyncio.wait_for(generate(), timeout=18)
        _cache[key] = (now, audio)
        while sum(len(value[1]) for value in _cache.values()) > MAX_CACHE_BYTES:
            _cache.popitem(last=False)
        return audio
