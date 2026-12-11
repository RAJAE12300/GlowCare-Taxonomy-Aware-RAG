from pathlib import Path
import sys
import threading

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.encoders import jsonable_encoder
from pydantic import BaseModel, Field

PROJECT_DIR = Path.home() / "GlowCare_RAG"

sys.path.insert(
    0,
    str(PROJECT_DIR / "assistant")
)

from glowcare_engine import (
    chat,
    ConversationMemory
)

app = FastAPI(
    title="GlowCare API",
    description="Intelligent personalized skincare assistant",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type"]
)

sessions = {}
session_lock = threading.RLock()


class ChatRequest(BaseModel):

    message: str = Field(
        min_length=1,
        max_length=2000
    )

    session_id: str = Field(
        min_length=1,
        max_length=64
    )


@app.get("/")
def root():

    return {
        "application": "GlowCare",
        "status": "running",
        "version": "1.0.0"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "engine_loaded": True
    }


@app.post("/sessions")
def create_session():

    with session_lock:

        if len(sessions) >= 100:
            raise HTTPException(
                status_code=503,
                detail="Session limit reached."
            )

        memory = ConversationMemory()

        sessions[memory.session_id] = memory

        return {
            "session_id": memory.session_id
        }


@app.post("/chat")
def chat_endpoint(request: ChatRequest):

    message = request.message.strip()

    if not message:

        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty."
        )

    with session_lock:

        memory = sessions.get(
            request.session_id
        )

        if memory is None:

            raise HTTPException(
                status_code=404,
                detail="Session not found."
            )

        try:

            response = chat(
                message,
                memory=memory
            )

            return jsonable_encoder({
                "session_id": memory.session_id,
                "intent": response["backend"]["intent"],
                **response["frontend"]
            })

        except Exception as error:

            print(
                "GlowCare error:",
                type(error).__name__
            )

            raise HTTPException(
                status_code=500,
                detail="Unable to process the request."
            )


@app.delete("/sessions/{session_id}")
def delete_session(session_id: str):

    with session_lock:

        if session_id not in sessions:

            raise HTTPException(
                status_code=404,
                detail="Session not found."
            )

        del sessions[session_id]

        return {
            "status": "deleted"
        }
from glowcare_engine import (
    UserProfile,
    build_chat_recommendations
)


class RecommendationRequest(BaseModel):
    type_peau: str
    age: int = Field(ge=0, le=120)
    budget: float = Field(gt=0)
    probleme_peau: list[str] = Field(default_factory=list)


@app.post("/recommend")
def recommend_endpoint(request: RecommendationRequest):

    skin_mapping = {
        "seche": "Dry skin",
        "grasse": "Oily skin",
        "mixte": "Combination skin",
        "normale": "Normal skin"
    }

    concern_mapping = {
        "acne": "Acne",
        "rides": "Wrinkles",
        "rougeurs": "Redness",
        "dryness": "Dryness",
        "taches": "Dark spots",
        "pores": "Pores"
    }

    if request.type_peau == "tous":
        skin_type = (
            "Sensitive skin"
            if "peau sensible" in request.probleme_peau
            else "Normal skin"
        )
    else:
        skin_type = skin_mapping.get(request.type_peau)

    if skin_type is None:
        raise HTTPException(
            status_code=400,
            detail="Type de peau non reconnu."
        )

    concerns = [
        concern_mapping[item]
        for item in request.probleme_peau
        if item in concern_mapping
    ]

    notes = []

    if "peau sensible" in request.probleme_peau:
        notes.append(
            "La compatibilité avec les peaux sensibles "
            "doit être vérifiée individuellement."
        )

    try:
        profile = UserProfile(
            skin_type=skin_type,
            age=request.age,
            concerns=concerns,
            max_budget=request.budget,
            currency="GBP",
            use_recorded_age_filter=True
        )

        with session_lock:
            result = build_chat_recommendations(
                profile,
                top_k=10,
                language="French"
            )

        produits = []

        for product in result["frontend"]["products"]:

            produits.append({
                "product_id": product["id"],
                "product_name": product["name"],
                "price": product["price"],
                "currency": product["currency"],
                "category": product["category"],
                "image_url": product["image_url"],
                "product_url": product["product_url"],
                "matched_concerns": product["matched_concerns"]
            })

        return jsonable_encoder({
            "produits": produits,
            "message": result["frontend"]["answer"],
            "notes": notes + result["frontend"].get("notes", [])
        })

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

import glowcare_engine as engine


class AdviceRequest(BaseModel):
    product_id: str
    type_peau: str
    age: int = Field(ge=0, le=120)
    budget: float = Field(gt=0)
    probleme_peau: list[str] = Field(default_factory=list)


@app.post("/conseil")
def advice_endpoint(request: AdviceRequest):

    skin_mapping = {
        "seche": "Dry skin",
        "grasse": "Oily skin",
        "mixte": "Combination skin",
        "normale": "Normal skin"
    }

    concern_mapping = {
        "acne": "Acne",
        "rides": "Wrinkles",
        "rougeurs": "Redness",
        "dryness": "Dryness",
        "taches": "Dark spots",
        "pores": "Pores"
    }

    product = engine.product_record_lookup.get(
        request.product_id
    )

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Produit introuvable."
        )

    skin_type = skin_mapping.get(request.type_peau)

    if request.type_peau == "tous":
        skin_type = "All skin types"

    if skin_type is None:
        raise HTTPException(
            status_code=400,
            detail="Type de peau non reconnu."
        )

    concerns = [
        concern_mapping[item]
        for item in request.probleme_peau
        if item in concern_mapping
    ]

    try:
        profile = engine.UserProfile(
            skin_type=skin_type,
            age=request.age,
            concerns=concerns,
            max_budget=request.budget,
            currency="GBP"
        )

        question = (
            f"Donne un conseil personnalisé et concis "
            f"pour utiliser le produit "
            f"{product['product_name']}. "
            f"Explique son intérêt pour ce profil "
            f"et les précautions pertinentes. "
            f"Ne répète pas le nom du produit. "
            f"N'invente pas de fréquence d'utilisation "
            f"si elle n'est pas documentée."
        )

        if "peau sensible" in request.probleme_peau:
            question += (
                " La personne signale également "
                "une sensibilité cutanée."
            )

        with session_lock:

            recommendation = (
                engine.calculate_recommendation_score(
                    product | {"product_id": request.product_id},
                    profile
                )
            )

            evidence = engine.build_recommendation_evidence(
                recommendation,
                profile
            )

            context_result = (
                engine.build_recommendation_context(evidence)
            )

            result = engine.generate_chat_answer(
                question,
                context_result,
                profile=profile,
                language="French",
                answer_mode="grounded"
            )

        return {
            "conseil": result["frontend"]["answer"]
        }

    except Exception as error:

        print("Advice error:", type(error).__name__, str(error))

        raise HTTPException(
            status_code=500,
            detail="Impossible de générer le conseil."
        )
@app.get("/product/{product_name}")
def product_information_endpoint(product_name: str):

    matches = engine.search_products_v2(
        product_name,
        top_k=5
    )

    if matches.empty:
        raise HTTPException(
            status_code=404,
            detail="Produit introuvable."
        )

    normalized_query = engine.normalize_search_text(
        product_name
    )

    normalized_names = matches["product_name"].map(
        engine.normalize_search_text
    )

    exact_matches = matches[
        normalized_names == normalized_query
    ]

    if len(exact_matches) == 1:
        selected = exact_matches.iloc[0]

    elif len(matches) == 1:
        selected = matches.iloc[0]

    else:
        raise HTTPException(
            status_code=409,
            detail={
                "message": "Plusieurs produits correspondent.",
                "suggestions": matches[
                    "product_name"
                ].tolist()
            }
        )

    product_id = selected["product_id"]

    product = engine.product_record_lookup[product_id]

    evidence = engine.get_product_comparison_evidence(
        product_id
    )

    def clean(value):
        return engine.clean_optional_value(value)

    age_min = clean(product.get("age_min"))
    age_max = clean(product.get("age_max"))

    age_range = "Non renseigné"

    if age_min is not None and age_max is not None:
        age_range = f"{age_min} – {age_max} ans"

    return jsonable_encoder({
        "Nom": product["product_name"],
        "Type": clean(product.get("taxonomy_type")),
        "Prix": (
            f"{product['price']} "
            f"{product['currency']}"
        ),
        "Type de peau": clean(
            product.get("skin_suitability")
        ),
        "Problème": ", ".join(sorted(
            engine.product_concern_lookup.get(
                product_id, []
            )
        )) or "Non renseigné",
        "Âge recommandé": age_range,
        "Voir le produit": clean(
            product.get("product_url")
        ),
        "Image": clean(product.get("image_url"))
    })