import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from moteur_rag_v3 import ask_kiosk

app = FastAPI()

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # À restreindre à ton domaine Hostinger une fois l'URL en ligne
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# autoriser module communication à interroger l'API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
        "http://127.0.0.1:5500",
        "http://localhost:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
class QuestionRequest(BaseModel):
    text: str
    language: str = "fr"

@app.post("/ask")
async def ask_innova(req: QuestionRequest):
    # return chaîne JSON
    resultat_json_str = ask_kiosk(req.text)
    
    # convertir en dictionnaire python
    data = json.loads(resultat_json_str)
    
    return {
        "status": "success", 
        "answer": data.get("result", "Erreur de génération de la réponse."),
        "sources": data.get("sources", [])
    }