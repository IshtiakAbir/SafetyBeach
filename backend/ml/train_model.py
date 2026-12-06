import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import LeaveOneOut, cross_val_predict
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

BASE = Path(__file__).parent

df = pd.read_csv(BASE / "training_candidates.csv")
df = df.dropna(subset=["actual_fare", "distance_km", "bus_type"])

X = df[["distance_km", "bus_type"]]
y = df["actual_fare"]

pre = ColumnTransformer(
    [("bus", OneHotEncoder(handle_unknown="ignore"), ["bus_type"])],
    remainder="passthrough",
)
model = Pipeline([("pre", pre), ("reg", Ridge(alpha=1.0))])

pred = cross_val_predict(model, X, y, cv=LeaveOneOut())
mae = mean_absolute_error(y, pred)

model.fit(X, y)
joblib.dump(model, BASE / "fare_model.joblib")

meta = {
    "rows": int(len(df)),
    "mae_bdt": round(float(mae), 1),
    "status": "experimental" if len(df) < 50 else "trained",
}
(BASE / "model_meta.json").write_text(json.dumps(meta))
print(meta)
