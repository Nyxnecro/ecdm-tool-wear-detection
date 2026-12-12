"""
model.py — Honest AI Classification, Regression & RUL Prediction Engine for ECDM Tool Wear.
Never fabricates validation accuracy or confidence when experimental data is insufficient.
"""

import os
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import accuracy_score, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

try:
    from xgboost import XGBClassifier, XGBRegressor
    XGBOOST_AVAILABLE = True
except ImportError:
    from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor
    XGBOOST_AVAILABLE = False

WEAR_CLASSES = ["Fresh", "Normal Wear", "Moderate Wear", "Critical Wear"]

CSV_CLASS_MAP = {
    "Fresh": "Fresh",
    "Normal": "Normal Wear",
    "Accelerated": "Moderate Wear",
    "Critical": "Critical Wear",
}


def classify_wear_by_threshold(wear_mm: float, wear_limit_mm: float = 0.250) -> str:
    """Rule-based wear category classification using measured linear tip recession."""
    ratio = wear_mm / max(0.05, wear_limit_mm)
    if ratio < 0.20:
        return "Fresh"
    if ratio < 0.60:
        return "Normal Wear"
    if ratio < 1.00:
        return "Moderate Wear"
    return "Critical Wear"


def recommend_maintenance(
    wear_category: str,
    measured_wear_mm: float,
    rul_remaining_min: Optional[float],
    wear_limit_mm: float = 0.250,
    is_indicative: bool = True,
) -> Dict[str, str]:
    """Generate explainable predictive maintenance action and priority."""
    ratio = measured_wear_mm / max(0.05, wear_limit_mm)
    est_suffix = " (based on indicative baseline RUL)" if is_indicative else ""

    if wear_category == "Critical Wear" or ratio >= 1.0:
        severe = ratio >= 1.30
        return {
            "action": "Replace tool before the next machining operation",
            "priority": "Critical",
            "reason": (
                f"Tool is heavily damaged and almost unusable ({measured_wear_mm:.3f} mm, {ratio * 100:.0f}% of "
                f"{wear_limit_mm:.3f} mm limit). Replace now before continuing machining."
                if severe
                else f"Measured wear ({measured_wear_mm:.3f} mm) has reached or exceeded the "
                f"{wear_limit_mm:.3f} mm threshold. Further machining risks hole taper error or tip fracture."
            ),
        }

    if wear_category == "Moderate Wear" or ratio >= 0.60 or (rul_remaining_min is not None and rul_remaining_min <= 15.0):
        rem_txt = f" (~{rul_remaining_min:.1f} min remaining{est_suffix})" if rul_remaining_min is not None else ""
        return {
            "action": "Plan tool replacement",
            "priority": "High",
            "reason": (
                f"Tool is in Moderate Wear ({measured_wear_mm:.3f} mm, {ratio * 100:.0f}% of limit){rem_txt}. "
                f"Prepare a replacement electrode or redressing step."
            ),
        }

    if wear_category == "Normal Wear" and ratio >= 0.35:
        return {
            "action": "Schedule inspection",
            "priority": "Medium",
            "reason": (
                f"Measured wear ({measured_wear_mm:.3f} mm) is within normal operating limits, "
                f"but approaching 40–60% of the threshold. Inspect tip profile after the next cycle."
            ),
        }

    return {
        "action": "Continue operation",
        "priority": "Low",
        "reason": (
            f"Electrode condition is {wear_category} ({measured_wear_mm:.3f} mm vs {wear_limit_mm:.3f} mm limit). "
            f"Normal machining parameters may continue."
        ),
    }


class ECDMToolWearModel:
    def __init__(self) -> None:
        self.reset()

    def reset(self) -> None:
        self.training_mode = "untrained"  # 'untrained' | 'prototype-csv' | 'experimental'
        self.is_trained = False
        self.sample_count = 0
        self.xgb_reg: Any = None
        self.xgb_clf: Any = None
        self.rf_reg: Any = None
        self.rf_clf: Any = None
        self.metrics: Dict[str, Any] = {
            "xgb_r2": None,
            "xgb_rmse": None,
            "xgb_accuracy": None,
            "rf_r2": None,
            "rf_rmse": None,
            "rf_accuracy": None,
        }
        self.feature_names: List[str] = [
            "voltage_V",
            "electrolyte_wt_pct",
            "duty_cycle",
            "feed_rate_um_s",
            "machining_time_min",
            "pulse_on_us",
        ]
        self.validation_note = (
            "Untrained baseline mode. Classifications use measured optical wear thresholds; "
            "no ML validation metrics are claimed."
        )

    def get_status(self) -> Dict[str, Any]:
        return {
            "training_mode": self.training_mode,
            "is_trained": self.is_trained,
            "sample_count": self.sample_count,
            "xgboost_available": XGBOOST_AVAILABLE,
            "metrics": self.metrics,
            "validation_note": self.validation_note,
        }

    def train_prototype_from_csv(self, csv_path: Optional[str] = None) -> Dict[str, Any]:
        """
        Train XGBoost and Random Forest models on tabular reference CSV (ecdm_filtered.csv)
        with genuine 80/20 holdout evaluation. Labelled explicitly as Prototype Benchmark.
        """
        if csv_path is None:
            csv_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ecdm_filtered.csv")
        if not os.path.exists(csv_path):
            raise FileNotFoundError(f"Reference dataset not found at {csv_path}")

        df = pd.read_csv(csv_path)
        cols = [
            "voltage_V",
            "electrolyte_concentration_wt_pct",
            "duty_cycle",
            "feed_rate_um_s",
            "machining_time_min",
            "pulse_on_time_us",
        ]
        X = df[cols].values.astype(np.float64)
        y_reg = df["tool_wear_mm"].values.astype(np.float64)
        y_clf_labels = [CSV_CLASS_MAP.get(str(c), "Normal Wear") for c in df["wear_class"]]
        y_clf = np.array([WEAR_CLASSES.index(lbl) for lbl in y_clf_labels], dtype=np.int64)

        X_train, X_test, y_reg_train, y_reg_test, y_clf_train, y_clf_test = train_test_split(
            X, y_reg, y_clf, test_size=0.20, random_state=42, stratify=y_clf
        )

        if XGBOOST_AVAILABLE:
            self.xgb_reg = XGBRegressor(n_estimators=120, max_depth=4, learning_rate=0.08, random_state=42)
            self.xgb_clf = XGBClassifier(n_estimators=120, max_depth=4, learning_rate=0.08, random_state=42, eval_metric="mlogloss")
        else:
            self.xgb_reg = GradientBoostingRegressor(n_estimators=100, max_depth=3, learning_rate=0.08, random_state=42)
            self.xgb_clf = GradientBoostingClassifier(n_estimators=100, max_depth=3, learning_rate=0.08, random_state=42)

        self.rf_reg = RandomForestRegressor(n_estimators=120, random_state=42, n_jobs=-1)
        self.rf_clf = RandomForestClassifier(n_estimators=120, random_state=42, n_jobs=-1)

        self.xgb_reg.fit(X_train, y_reg_train)
        self.xgb_clf.fit(X_train, y_clf_train)
        self.rf_reg.fit(X_train, y_reg_train)
        self.rf_clf.fit(X_train, y_clf_train)

        xgb_reg_pred = self.xgb_reg.predict(X_test)
        xgb_clf_pred = self.xgb_clf.predict(X_test)
        rf_reg_pred = self.rf_reg.predict(X_test)
        rf_clf_pred = self.rf_clf.predict(X_test)

        self.training_mode = "prototype-csv"
        self.is_trained = True
        self.sample_count = int(len(df))
        self.metrics = {
            "xgb_r2": round(float(r2_score(y_reg_test, xgb_reg_pred)), 4),
            "xgb_rmse": round(float(np.sqrt(mean_squared_error(y_reg_test, xgb_reg_pred))), 4),
            "xgb_accuracy": round(float(accuracy_score(y_clf_test, xgb_clf_pred) * 100.0), 1),
            "rf_r2": round(float(r2_score(y_reg_test, rf_reg_pred)), 4),
            "rf_rmse": round(float(np.sqrt(mean_squared_error(y_reg_test, rf_reg_pred))), 4),
            "rf_accuracy": round(float(accuracy_score(y_clf_test, rf_clf_pred) * 100.0), 1),
        }
        self.validation_note = (
            f"Prototype tabular models evaluated on 20% holdout split of ecdm_filtered.csv "
            f"({len(df)} tabular rows). Not yet validated on paired real optical micrographs."
        )
        return self.get_status()

    def train_on_experiments(self, experiments: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Train models exclusively on real saved experimental records (is_sample == False)."""
        real_exps = [e for e in experiments if not e.get("is_sample")]
        if len(real_exps) < 5:
            raise ValueError(
                f"At least 5 saved real experiments are required for ML training & holdout evaluation (currently {len(real_exps)})."
            )

        X = np.array(
            [
                [
                    float(e["voltage_v"]),
                    float(e["electrolyte_wt_pct"]),
                    float(e["duty_cycle"]),
                    float(e["feed_rate_um_s"]),
                    float(e["machining_duration_min"]),
                    float(e["pulse_on_us"]),
                ]
                for e in real_exps
            ],
            dtype=np.float64,
        )
        y_reg = np.array([float(e["tip_recession_mm"]) for e in real_exps], dtype=np.float64)
        y_clf = np.array(
            [WEAR_CLASSES.index(e["ai_classification"]) if e["ai_classification"] in WEAR_CLASSES else 1 for e in real_exps],
            dtype=np.int64,
        )

        test_size = max(1, int(round(len(real_exps) * 0.25)))
        X_train, X_test, yr_train, yr_test, yc_train, yc_test = train_test_split(
            X, y_reg, y_clf, test_size=test_size, random_state=42
        )

        if XGBOOST_AVAILABLE:
            self.xgb_reg = XGBRegressor(n_estimators=60, max_depth=3, learning_rate=0.08, random_state=42)
        else:
            self.xgb_reg = GradientBoostingRegressor(n_estimators=60, max_depth=3, learning_rate=0.08, random_state=42)

        self.rf_reg = RandomForestRegressor(n_estimators=80, random_state=42)
        self.rf_clf = RandomForestClassifier(n_estimators=80, random_state=42)
        self.xgb_clf = None

        self.xgb_reg.fit(X_train, yr_train)
        self.rf_reg.fit(X_train, yr_train)
        self.rf_clf.fit(X_train, yc_train)

        xgb_pred = self.xgb_reg.predict(X_test)
        rf_pred = self.rf_reg.predict(X_test)
        rf_c_pred = self.rf_clf.predict(X_test)

        self.training_mode = "experimental"
        self.is_trained = True
        self.sample_count = len(real_exps)
        self.metrics = {
            "xgb_r2": round(float(r2_score(yr_test, xgb_pred)), 4) if len(yr_test) >= 2 else None,
            "xgb_rmse": round(float(np.sqrt(mean_squared_error(yr_test, xgb_pred))), 4),
            "xgb_accuracy": None,
            "rf_r2": round(float(r2_score(yr_test, rf_pred)), 4) if len(yr_test) >= 2 else None,
            "rf_rmse": round(float(np.sqrt(mean_squared_error(yr_test, rf_pred))), 4),
            "rf_accuracy": round(float(accuracy_score(yc_test, rf_c_pred) * 100.0), 1),
        }
        self.validation_note = f"Trained on {len(real_exps)} real experimental records from SQLite database."
        return self.get_status()

    def classify_and_predict(
        self,
        measured_wear_mm: float,
        voltage_v: float,
        electrolyte_wt_pct: float,
        duty_cycle: float,
        feed_rate_um_s: float,
        machining_time_min: float,
        pulse_on_us: float,
        wear_limit_mm: float = 0.250,
    ) -> Dict[str, Any]:
        """Classify wear stage and optionally provide ML wear prediction & confidence if model is trained."""
        threshold_category = classify_wear_by_threshold(measured_wear_mm, wear_limit_mm)

        predicted_wear_mm: Optional[float] = None
        confidence_pct: Optional[float] = None
        model_category: Optional[str] = None

        if self.is_trained and self.xgb_reg is not None:
            X = np.array(
                [[voltage_v, electrolyte_wt_pct, duty_cycle, feed_rate_um_s, machining_time_min, pulse_on_us]],
                dtype=np.float64,
            )
            predicted_wear_mm = round(float(np.clip(self.xgb_reg.predict(X)[0], 0.0, 0.60)), 4)

            clf = self.xgb_clf if self.xgb_clf is not None else self.rf_clf
            if clf is not None and hasattr(clf, "predict_proba"):
                probs = clf.predict_proba(X)[0]
                classes_present = list(clf.classes_)
                best_idx = int(np.argmax(probs))
                class_id = int(classes_present[best_idx])
                model_category = WEAR_CLASSES[class_id] if class_id < len(WEAR_CLASSES) else threshold_category
                confidence_pct = round(float(probs[best_idx] * 100.0), 1)

        # Optical measurement takes precedence for safety classification; ML provides parameter-based forecast
        final_category = threshold_category
        return {
            "ai_classification": final_category,
            "parameter_model_classification": model_category,
            "classification_confidence": confidence_pct,
            "predicted_wear_mm": predicted_wear_mm,
            "training_mode": self.training_mode,
        }

    def predict_rul(
        self,
        current_wear_mm: float,
        machining_duration_min: float,
        voltage_v: float,
        duty_cycle: float,
        pulse_on_us: float,
        electrolyte_wt_pct: float,
        feed_rate_um_s: float,
        wear_limit_mm: float = 0.250,
        tool_history: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        """
        Estimate Remaining Useful Life (RUL) using tool experimental history when sufficient,
        otherwise a transparent baseline wear-rate estimate clearly labelled as indicative.
        """
        real_points = [
            e for e in (tool_history or [])
            if not e.get("is_sample") and float(e.get("machining_duration_min", 0)) > 0
        ]

        progression: List[Dict[str, float]] = []

        if len(real_points) >= 3:
            # Fit linear wear-rate regression from actual experimental records for this tool
            durations = np.array([float(p["machining_duration_min"]) for p in real_points], dtype=np.float64)
            wears = np.array([float(p["tip_recession_mm"]) for p in real_points], dtype=np.float64)
            slope, intercept = np.polyfit(durations, wears, 1)
            wear_rate_per_min = max(0.0005, float(slope))
            rul_method = "experimental-regression"
            is_indicative = False
            disclaimer = (
                f"Estimated via linear regression across {len(real_points)} recorded experimental points "
                f"(fitted rate: {wear_rate_per_min:.4f} mm/min)."
            )
        else:
            # Transparent physics-informed baseline wear rate
            v_factor = (voltage_v / 55.0) ** 2
            dc_factor = duty_cycle / 0.50
            pulse_factor = 0.85 + 0.15 * (pulse_on_us / 50.0)
            elec_factor = 0.85 + 0.15 * (electrolyte_wt_pct / 20.0)

            if machining_duration_min > 0 and current_wear_mm > 0.002:
                observed_rate = current_wear_mm / machining_duration_min
                baseline_rate = 0.0042 * v_factor * dc_factor * pulse_factor * elec_factor
                wear_rate_per_min = max(0.0008, 0.6 * observed_rate + 0.4 * baseline_rate)
            else:
                wear_rate_per_min = max(0.0008, 0.0042 * v_factor * dc_factor * pulse_factor * elec_factor)

            rul_method = "indicative-baseline"
            is_indicative = True
            disclaimer = (
                "Indicative baseline estimate only — fewer than 3 multi-cycle experimental records exist "
                "for this tool. Treat as an engineering guideline until validated on real experimental runs."
            )

        remaining_wear_allowance = max(0.0, wear_limit_mm - current_wear_mm)
        remaining_min = round(remaining_wear_allowance / wear_rate_per_min, 1) if remaining_wear_allowance > 0 else 0.0
        total_est_life = max(1.0, machining_duration_min + remaining_min)
        rul_pct = round(float(np.clip((remaining_wear_allowance / max(0.05, wear_limit_mm)) * 100.0, 0.0, 100.0)), 1)
        est_cycles_remaining = int(max(0, remaining_min // max(5.0, machining_duration_min if machining_duration_min >= 5 else 10.0)))

        horizon_end = max(60.0, machining_duration_min + remaining_min + 10.0)
        steps = 10
        time_ticks = {round((horizon_end / steps) * i, 1) for i in range(steps + 1)}
        if 0.0 < machining_duration_min <= horizon_end:
            time_ticks.add(round(float(machining_duration_min), 1))
        max_ceiling = max(wear_limit_mm * 1.4, current_wear_mm * 1.12)
        for t_future in sorted(time_ticks):
            if t_future <= machining_duration_min:
                w_est = (current_wear_mm / max(1.0, machining_duration_min)) * t_future if machining_duration_min > 0 else 0.0
            else:
                w_est = current_wear_mm + wear_rate_per_min * (t_future - machining_duration_min)
            progression.append(
                {
                    "time_min": t_future,
                    "wear_mm": round(float(min(max_ceiling, w_est)), 4),
                }
            )

        category = classify_wear_by_threshold(current_wear_mm, wear_limit_mm)
        maint = recommend_maintenance(category, current_wear_mm, remaining_min, wear_limit_mm, is_indicative)

        return {
            "current_wear_mm": round(current_wear_mm, 4),
            "wear_limit_mm": wear_limit_mm,
            "wear_rate_mm_per_min": round(wear_rate_per_min, 5),
            "estimated_remaining_min": remaining_min,
            "estimated_remaining_cycles": est_cycles_remaining,
            "estimated_total_life_min": round(total_est_life, 1),
            "rul_percentage": rul_pct,
            "rul_method": rul_method,
            "is_indicative": is_indicative,
            "disclaimer": disclaimer,
            "wear_progression": progression,
            "wear_category": category,
            "maintenance_action": maint["action"],
            "maintenance_priority": maint["priority"],
            "maintenance_reason": maint["reason"],
        }


model_instance = ECDMToolWearModel()
