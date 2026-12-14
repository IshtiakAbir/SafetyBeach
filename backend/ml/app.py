import json
import os
from pathlib import Path

import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE = Path(__file__).parent
MODEL_PATH = BASE / "fare_model.joblib"
META_PATH = BASE / "model_meta.json"

model = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else None
meta = json.loads(META_PATH.read_text()) if META_PATH.exists() else {}

app = FastAPI(title="SafetyBeach Transport Prediction API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class FareRequest(BaseModel):
    origin: str
    destination: str
    bus_type: str
    distance_km: float = Field(gt=0)


@app.get("/")
def home():
    return {"success": True, "message": "SafetyBeach Python Prediction API is running"}


@app.get("/health")
def health():
    return {
        "success": True,
        "service": "transport-prediction",
        "model_status": meta.get("status", "not_trained"),
        "rows": meta.get("rows", 0),
        "mae_bdt": meta.get("mae_bdt"),
    }


@app.post("/predict")
def predict(request: FareRequest):
    if model is None:
        return {"success": False, "model_status": "not_trained",
                "message": "Model not trained yet. Run train_model.py"}
    X = pd.DataFrame([{"distance_km": request.distance_km, "bus_type": request.bus_type}])
    fare = max(0, round(float(model.predict(X)[0]) / 10) * 10)
    return {
        "success": True,
        "predicted_fare_bdt": fare,
        "model_status": meta.get("status"),
        "avg_error_bdt": meta.get("mae_bdt"),
        "note": "Experimental estimate, limited data" if meta.get("status") == "experimental" else "",
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
