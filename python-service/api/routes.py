"""Adaptador HTTP: validación, enrutamiento y traducción de errores."""
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from api.schemas import ChatInput, EstimateInput, SpeechInput
from application.services import answer_chat, estimate_price
from application.speech import synthesize
from model import CATEGORIES, DISTRICTS, trained

router = APIRouter()

@router.post('/speech')
async def speech(body: SpeechInput):
    try:
        audio = await synthesize(body.text, body.voice)
        return Response(audio, media_type='audio/mpeg', headers={'Cache-Control':'no-store'})
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail='La voz en línea no está disponible. Puedes usar la voz del dispositivo.') from exc

@router.get('/health')
def health():
    return {'status':'ok', 'synthetic':True, 'categories':CATEGORIES, 'districts':DISTRICTS, 'metrics':trained()[2]}

@router.post('/chat')
def chat(body: ChatInput):
    try:
        return answer_chat(body)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

@router.post('/estimate')
def predict(body: EstimateInput):
    try:
        return estimate_price(body)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
