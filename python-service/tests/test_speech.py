from fastapi.testclient import TestClient
from main import app

def test_voice_endpoint_rejects_arbitrary_voices_and_oversized_text():
    with TestClient(app) as client:
        assert client.post('/speech',json={'text':'hola','voice':'arbitrary'}).status_code==422
        assert client.post('/speech',json={'text':'x'*1201,'voice':'camila'}).status_code==422

def test_audio_response_and_no_store_header(monkeypatch):
    async def fake(text,voice):
        assert text=='Texto visible de la página.' and voice=='alex'
        return b'ID3test-audio'
    monkeypatch.setattr('api.routes.synthesize',fake)
    with TestClient(app) as client:
        result=client.post('/speech',json={'text':'Texto visible de la página.','voice':'alex'})
        assert result.content==b'ID3test-audio'
        assert result.headers['content-type']=='audio/mpeg'
        assert result.headers['cache-control']=='no-store'

def test_voice_outage_returns_a_recoverable_message(monkeypatch):
    async def failing(*args): raise RuntimeError('offline')
    monkeypatch.setattr('api.routes.synthesize',failing)
    with TestClient(app) as client:
        result=client.post('/speech',json={'text':'Texto visible.','voice':'camila'})
        assert result.status_code==503 and 'voz del dispositivo' in result.json()['detail']
