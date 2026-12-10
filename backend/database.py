"""
database.py — SQLite persistence for ECDM//PULSE Digital Tool Passports & Experiment Records.
Separates real experimental records (is_sample = 0) from clearly labelled demonstration records (is_sample = 1).
"""

import json
import os
import sqlite3
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ecdm_experiments.db")


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    """Create tables if missing and ensure no demo sample rows persist."""
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS tools (
                tool_id TEXT PRIMARY KEY,
                material TEXT NOT NULL DEFAULT 'Tungsten Carbide (WC-Co)',
                initial_diameter_mm REAL NOT NULL DEFAULT 0.500,
                initial_length_mm REAL NOT NULL DEFAULT 25.0,
                wear_limit_mm REAL NOT NULL DEFAULT 0.250,
                fresh_image_data TEXT,
                notes TEXT DEFAULT '',
                is_sample INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            """
        )

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS experiments (
                experiment_id TEXT PRIMARY KEY,
                tool_id TEXT NOT NULL,
                experiment_date TEXT NOT NULL,
                fresh_image_data TEXT,
                used_image_data TEXT,
                overlay_image_data TEXT,
                machining_duration_min REAL NOT NULL,
                voltage_v REAL NOT NULL,
                duty_cycle REAL NOT NULL,
                pulse_on_us REAL NOT NULL,
                electrolyte_wt_pct REAL NOT NULL,
                feed_rate_um_s REAL NOT NULL,
                calibration_scale_mm_per_px REAL,
                calibration_mode TEXT NOT NULL DEFAULT 'estimated',
                initial_diameter_mm REAL NOT NULL,
                used_diameter_mm REAL NOT NULL,
                diameter_reduction_mm REAL NOT NULL,
                tip_recession_mm REAL NOT NULL,
                corner_rounding_um REAL NOT NULL,
                side_taper_deg REAL NOT NULL,
                wear_volume_mm3 REAL NOT NULL,
                wear_percentage REAL NOT NULL,
                roughness_ra_um REAL NOT NULL,
                ai_classification TEXT NOT NULL,
                classification_confidence REAL,
                predicted_wear_mm REAL,
                rul_remaining_min REAL,
                rul_percentage REAL,
                rul_method TEXT NOT NULL DEFAULT 'indicative-baseline',
                maintenance_action TEXT NOT NULL,
                maintenance_priority TEXT NOT NULL,
                maintenance_reason TEXT NOT NULL,
                characteristics_json TEXT NOT NULL DEFAULT '[]',
                notes TEXT DEFAULT '',
                is_sample INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY (tool_id) REFERENCES tools(tool_id) ON DELETE CASCADE
            );
            """
        )

        conn.execute("DELETE FROM experiments WHERE is_sample = 1")
        conn.execute("DELETE FROM tools WHERE is_sample = 1")


def _row_to_experiment(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    try:
        d["characteristics"] = json.loads(d.pop("characteristics_json", "[]"))
    except Exception:
        d["characteristics"] = []
    d["is_sample"] = bool(d.get("is_sample", 0))
    return d


def _row_to_tool(row: sqlite3.Row) -> Dict[str, Any]:
    d = dict(row)
    d["is_sample"] = bool(d.get("is_sample", 0))
    return d


def list_tools(include_samples: bool = True) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        query = "SELECT * FROM tools"
        params: List[Any] = []
        if not include_samples:
            query += " WHERE is_sample = 0"
        query += " ORDER BY created_at DESC"
        rows = conn.execute(query, params).fetchall()
        tools = []
        for r in rows:
            t = _row_to_tool(r)
            exps = conn.execute(
                "SELECT * FROM experiments WHERE tool_id = ? ORDER BY experiment_date DESC, created_at DESC",
                (t["tool_id"],),
            ).fetchall()
            exp_list = [_row_to_experiment(e) for e in exps]
            t["total_experiments"] = len(exp_list)
            t["latest_experiment"] = exp_list[0] if exp_list else None
            tools.append(t)
        return tools


def get_tool_passport(tool_id: str) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute("SELECT * FROM tools WHERE tool_id = ?", (tool_id,)).fetchone()
        if not row:
            return None
        tool = _row_to_tool(row)
        exps = conn.execute(
            "SELECT * FROM experiments WHERE tool_id = ? ORDER BY experiment_date ASC, created_at ASC",
            (tool_id,),
        ).fetchall()
        history = [_row_to_experiment(e) for e in exps]
        tool["total_experiments"] = len(history)
        tool["experiments"] = history
        tool["latest_experiment"] = history[-1] if history else None
        return tool


def upsert_tool(payload: Dict[str, Any]) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    tool_id = payload["tool_id"].strip()
    with get_connection() as conn:
        existing = conn.execute("SELECT tool_id FROM tools WHERE tool_id = ?", (tool_id,)).fetchone()
        if existing:
            conn.execute(
                """
                UPDATE tools SET
                    material = COALESCE(?, material),
                    initial_diameter_mm = COALESCE(?, initial_diameter_mm),
                    initial_length_mm = COALESCE(?, initial_length_mm),
                    wear_limit_mm = COALESCE(?, wear_limit_mm),
                    fresh_image_data = COALESCE(?, fresh_image_data),
                    notes = COALESCE(?, notes)
                WHERE tool_id = ?
                """,
                (
                    payload.get("material"),
                    payload.get("initial_diameter_mm"),
                    payload.get("initial_length_mm"),
                    payload.get("wear_limit_mm"),
                    payload.get("fresh_image_data"),
                    payload.get("notes"),
                    tool_id,
                ),
            )
        else:
            conn.execute(
                """
                INSERT INTO tools (
                    tool_id, material, initial_diameter_mm, initial_length_mm,
                    wear_limit_mm, fresh_image_data, notes, is_sample, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    tool_id,
                    payload.get("material", "Tungsten Carbide (WC-Co)"),
                    float(payload.get("initial_diameter_mm", 0.500)),
                    float(payload.get("initial_length_mm", 25.0)),
                    float(payload.get("wear_limit_mm", 0.250)),
                    payload.get("fresh_image_data"),
                    payload.get("notes", ""),
                    1 if payload.get("is_sample") else 0,
                    now,
                ),
            )
    return get_tool_passport(tool_id)  # type: ignore[return-value]


def list_experiments(
    include_samples: bool = True,
    search: Optional[str] = None,
    category: Optional[str] = None,
    tool_id: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
) -> List[Dict[str, Any]]:
    with get_connection() as conn:
        clauses: List[str] = []
        params: List[Any] = []

        if not include_samples:
            clauses.append("is_sample = 0")
        if search:
            clauses.append("(LOWER(experiment_id) LIKE ? OR LOWER(tool_id) LIKE ? OR LOWER(notes) LIKE ?)")
            term = f"%{search.strip().lower()}%"
            params.extend([term, term, term])
        if category and category != "All":
            clauses.append("ai_classification = ?")
            params.append(category)
        if tool_id:
            clauses.append("tool_id = ?")
            params.append(tool_id)
        if date_from:
            clauses.append("experiment_date >= ?")
            params.append(date_from)
        if date_to:
            clauses.append("experiment_date <= ?")
            params.append(date_to)

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        rows = conn.execute(
            f"SELECT * FROM experiments {where_sql} ORDER BY experiment_date DESC, created_at DESC",
            params,
        ).fetchall()
        return [_row_to_experiment(r) for r in rows]


def get_experiment(experiment_id: str) -> Optional[Dict[str, Any]]:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM experiments WHERE experiment_id = ?", (experiment_id,)
        ).fetchone()
        return _row_to_experiment(row) if row else None


def save_experiment(payload: Dict[str, Any]) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    tool_id = payload["tool_id"].strip()
    # Ensure parent tool passport exists
    upsert_tool(
        {
            "tool_id": tool_id,
            "initial_diameter_mm": payload.get("initial_diameter_mm", 0.500),
            "fresh_image_data": payload.get("fresh_image_data"),
            "is_sample": payload.get("is_sample", False),
        }
    )

    exp_id = payload["experiment_id"].strip()
    characteristics_json = json.dumps(payload.get("characteristics", []))

    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO experiments (
                experiment_id, tool_id, experiment_date,
                fresh_image_data, used_image_data, overlay_image_data,
                machining_duration_min, voltage_v, duty_cycle, pulse_on_us, electrolyte_wt_pct, feed_rate_um_s,
                calibration_scale_mm_per_px, calibration_mode,
                initial_diameter_mm, used_diameter_mm, diameter_reduction_mm, tip_recession_mm,
                corner_rounding_um, side_taper_deg, wear_volume_mm3, wear_percentage, roughness_ra_um,
                ai_classification, classification_confidence, predicted_wear_mm,
                rul_remaining_min, rul_percentage, rul_method,
                maintenance_action, maintenance_priority, maintenance_reason,
                characteristics_json, notes, is_sample, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                exp_id,
                tool_id,
                payload.get("experiment_date", datetime.now().strftime("%Y-%m-%d")),
                payload.get("fresh_image_data"),
                payload.get("used_image_data"),
                payload.get("overlay_image_data"),
                float(payload.get("machining_duration_min", 0.0)),
                float(payload.get("voltage_v", 55.0)),
                float(payload.get("duty_cycle", 0.5)),
                float(payload.get("pulse_on_us", 50.0)),
                float(payload.get("electrolyte_wt_pct", 20.0)),
                float(payload.get("feed_rate_um_s", 10.0)),
                payload.get("calibration_scale_mm_per_px"),
                payload.get("calibration_mode", "estimated"),
                float(payload.get("initial_diameter_mm", 0.500)),
                float(payload.get("used_diameter_mm", 0.500)),
                float(payload.get("diameter_reduction_mm", 0.0)),
                float(payload.get("tip_recession_mm", 0.0)),
                float(payload.get("corner_rounding_um", 0.0)),
                float(payload.get("side_taper_deg", 0.0)),
                float(payload.get("wear_volume_mm3", 0.0)),
                float(payload.get("wear_percentage", 0.0)),
                float(payload.get("roughness_ra_um", 0.0)),
                payload.get("ai_classification", "Fresh"),
                payload.get("classification_confidence"),
                payload.get("predicted_wear_mm"),
                payload.get("rul_remaining_min"),
                payload.get("rul_percentage"),
                payload.get("rul_method", "indicative-baseline"),
                payload.get("maintenance_action", "Continue operation"),
                payload.get("maintenance_priority", "Low"),
                payload.get("maintenance_reason", ""),
                characteristics_json,
                payload.get("notes", ""),
                1 if payload.get("is_sample") else 0,
                now,
                now,
            ),
        )
    return get_experiment(exp_id)  # type: ignore[return-value]


def update_experiment(experiment_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    existing = get_experiment(experiment_id)
    if not existing:
        return None
    now = datetime.now(timezone.utc).isoformat()
    merged = {**existing, **updates}
    characteristics_json = json.dumps(merged.get("characteristics", []))

    with get_connection() as conn:
        conn.execute(
            """
            UPDATE experiments SET
                tool_id = ?,
                experiment_date = ?,
                machining_duration_min = ?,
                voltage_v = ?,
                duty_cycle = ?,
                pulse_on_us = ?,
                electrolyte_wt_pct = ?,
                feed_rate_um_s = ?,
                tip_recession_mm = ?,
                used_diameter_mm = ?,
                diameter_reduction_mm = ?,
                wear_percentage = ?,
                ai_classification = ?,
                maintenance_action = ?,
                maintenance_priority = ?,
                maintenance_reason = ?,
                characteristics_json = ?,
                notes = ?,
                updated_at = ?
            WHERE experiment_id = ?
            """,
            (
                merged["tool_id"],
                merged["experiment_date"],
                float(merged["machining_duration_min"]),
                float(merged["voltage_v"]),
                float(merged["duty_cycle"]),
                float(merged["pulse_on_us"]),
                float(merged["electrolyte_wt_pct"]),
                float(merged["feed_rate_um_s"]),
                float(merged["tip_recession_mm"]),
                float(merged["used_diameter_mm"]),
                float(merged["diameter_reduction_mm"]),
                float(merged["wear_percentage"]),
                merged["ai_classification"],
                merged["maintenance_action"],
                merged["maintenance_priority"],
                merged["maintenance_reason"],
                characteristics_json,
                merged.get("notes", ""),
                now,
                experiment_id,
            ),
        )
    return get_experiment(experiment_id)


def delete_experiment(experiment_id: str) -> bool:
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM experiments WHERE experiment_id = ?", (experiment_id,))
        return cur.rowcount > 0
