#!/usr/bin/env python3
"""
Home Hub Model Management API
Provides REST endpoints for managing Hermes AI models via NVIDIA NIM.
Runs on VPS alongside home-hub, interacts with Hermes CLI.
"""
import json
import os
import re
import subprocess
import time
from pathlib import Path
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="Home Hub Model Management API", version="1.0.0")

# CORS for home-hub static site
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
HERMES_HOME = Path.home() / ".hermes"
HERMES_CONFIG = HERMES_HOME / "config.yaml"
HERMES_ENV = HERMES_HOME / ".env"
NVIDIA_API_BASE = "https://integrate.api.nvidia.com/v1"

# Known working models from probe (2026-12-12)
# These are the 12 models that support chat + tool-calling
KNOWN_CHAT_MODELS = [
    "nvidia/nemotron-3-ultra-550b-a55b",
    "nvidia/nemotron-3.5-bolt-e4b",
    "nvidia/nemotron-3.5-lightning-30b-a3b",
    "nvidia/nemotron-3.5-super-vl-120b-a12b",
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
    "minimaxai/minimax-m3.1-flash",
    "mistralai/mistral-large-4-1t-a52b",
    "moonshotai/kimi-k3.1-pro",
    "poolside/laguna-xs-2.1",
    "z-ai/glm-5.3-flash",
    "thinkingmachines/inkling-2-mini",
    "thinkingmachines/inkling-2-small",
    "stepfun-ai/step-5-preview",
]

# Model metadata with descriptions and typical latency
MODEL_METADATA = {
    "nvidia/nemotron-3-ultra-550b-a55b": {
        "name": "Nemotron 3 Ultra",
        "size": "550B",
        "description": "No chính hiện tại, 1M context, reasoning sâu",
        "typical_latency_ms": 1060,
        "vision": False,
        "category": "primary",
    },
    "nvidia/nemotron-3.5-bolt-e4b": {
        "name": "Nemotron 3.5 Bolt E4B",
        "size": "4B",
        "description": "Nhanh nhất (0.31s), lý tưởng cho fallback & task nhẹ",
        "typical_latency_ms": 310,
        "vision": False,
        "category": "fallback",
    },
    "nvidia/nemotron-3.5-lightning-30b-a3b": {
        "name": "Nemotron 3.5 Lightning",
        "size": "30B",
        "description": "Flash tốt, cân bằng tốc độ/chất lượng (0.50s)",
        "typical_latency_ms": 500,
        "vision": False,
        "category": "fallback",
    },
    "nvidia/nemotron-3.5-super-vl-120b-a12b": {
        "name": "Nemotron 3.5 Super VL",
        "size": "120B",
        "description": "Có vision, đọc ảnh UI/PDF (0.73s)",
        "typical_latency_ms": 730,
        "vision": True,
        "category": "vision",
    },
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning": {
        "name": "Nemotron 3 Nano Omni Reasoning",
        "size": "30B",
        "description": "Reasoning + omni, độ trễ biến động mạnh (3.5-33s)",
        "typical_latency_ms": 3500,
        "vision": True,
        "category": "reasoning",
    },
    "minimaxai/minimax-m3.1-flash": {
        "name": "MiniMax M3.1 Flash",
        "size": "?",
        "description": "Coding agent chuyên biệt, nhanh (0.93s)",
        "typical_latency_ms": 930,
        "vision": False,
        "category": "coding",
    },
    "mistralai/mistral-large-4-1t-a52b": {
        "name": "Mistral Large 4",
        "size": "1T",
        "description": "Logic chặt chẽ nhưng chậm (13.43s)",
        "typical_latency_ms": 13430,
        "vision": False,
        "category": "reasoning",
    },
    "moonshotai/kimi-k3.1-pro": {
        "name": "Kimi K3.1 Pro",
        "size": "?",
        "description": "1M context, chậm (31.7s), có lúc 503 Overloaded",
        "typical_latency_ms": 31700,
        "vision": False,
        "category": "long-context",
    },
    "poolside/laguna-xs-2.1": {
        "name": "Poolside Laguna XS",
        "size": "33B MoE",
        "description": "Coding agent nhẹ, chạy lệnh tốt (0.60s)",
        "typical_latency_ms": 600,
        "vision": False,
        "category": "coding",
    },
    "z-ai/glm-5.3-flash": {
        "name": "GLM 5.3 Flash",
        "size": "?",
        "description": "Chậm nhất nhóm dùng được (39.83s), lần đầu timeout 90s",
        "typical_latency_ms": 39830,
        "vision": False,
        "category": "fallback",
    },
    "thinkingmachines/inkling-2-mini": {
        "name": "Inkling 2 Mini",
        "size": "?",
        "description": "Rất nhẹ, tool-calling OK (0.70s)",
        "typical_latency_ms": 700,
        "vision": False,
        "category": "fallback",
    },
    "thinkingmachines/inkling-2-small": {
        "name": "Inkling 2 Small",
        "size": "?",
        "description": "Chậm (21.51s)",
        "typical_latency_ms": 21510,
        "vision": False,
        "category": "fallback",
    },
    "stepfun-ai/step-5-preview": {
        "name": "Step 5 Preview",
        "size": "?",
        "description": "Độ trễ 1.23-3.44s",
        "typical_latency_ms": 1230,
        "vision": False,
        "category": "fallback",
    },
}


def get_nvidia_api_key() -> str:
    """Read NVIDIA_API_KEY from Hermes env file."""
    candidates = [HERMES_ENV, Path.home() / ".env"]
    env_path = os.environ.get("HERMES_ENV_PATH")
    if env_path:
        candidates.insert(0, Path(env_path))
    for path in candidates:
        try:
            content = path.read_text(encoding="utf-8", errors="replace")
            for line in content.splitlines():
                m = re.match(r'^\s*(?:export\s+)?NVIDIA_API_KEY\s*=\s*(.+?)\s*$', line)
                if m:
                    key = m.group(1).strip().strip("'").strip('"')
                    if key:
                        return key
        except OSError:
            continue
    key = os.environ.get("NVIDIA_API_KEY", "")
    if not key:
        raise HTTPException(status_code=500, detail="NVIDIA_API_KEY not found")
    return key


def run_hermes_cmd(args: list[str], timeout: int = 30) -> tuple[int, str, str]:
    """Run hermes CLI command and return (returncode, stdout, stderr)."""
    try:
        result = subprocess.run(
            ["hermes"] + args,
            capture_output=True,
            text=True,
            timeout=timeout,
            env={**os.environ, "HERMES_HOME": str(HERMES_HOME)},
        )
        return result.returncode, result.stdout, result.stderr
    except subprocess.TimeoutExpired:
        return -1, "Command timed out", ""
    except FileNotFoundError:
        return -1, "hermes command not found", ""


def parse_yaml_config() -> dict:
    """Parse Hermes config.yaml for model and fallback settings."""
    try:
        import yaml
    except ImportError:
        return {}
    try:
        content = HERMES_CONFIG.read_text(encoding="utf-8")
        return yaml.safe_load(content) or {}
    except OSError:
        return {}


async def probe_model(model: str, key: str, timeout: float = 10.0) -> dict:
    """Probe a single model for health status."""
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "Bạn là trợ lý. Trả lời ngắn gọn."},
            {"role": "user", "content": "OK"},
        ],
        "max_tokens": 16,
        "temperature": 0.1,
        "tools": [
            {
                "type": "function",
                "function": {
                    "name": "read_file",
                    "description": "Đọc file",
                    "parameters": {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]},
                },
            }
        ],
        "tool_choice": "auto",
    }
    headers = {"Authorization": f"Bearer {key}", "Content-Type": "application/json"}
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(f"{NVIDIA_API_BASE}/chat/completions", json=payload, headers=headers)
            elapsed = time.time() - start
            if resp.status_code == 200:
                data = resp.json()
                choice = (data.get("choices") or [{}])[0]
                msg = choice.get("message") or {}
                tool_calls = msg.get("tool_calls") or []
                return {
                    "model": model,
                    "status": "healthy",
                    "http_status": 200,
                    "latency_ms": round(elapsed * 1000),
                    "tool_calling": bool(tool_calls),
                    "error": None,
                }
            else:
                try:
                    err = resp.json().get("error", {})
                    err_msg = err.get("message") if isinstance(err, dict) else str(err)
                except Exception:
                    err_msg = resp.text[:200]
                return {
                    "model": model,
                    "status": "error",
                    "http_status": resp.status_code,
                    "latency_ms": round(elapsed * 1000),
                    "tool_calling": False,
                    "error": err_msg,
                }
    except httpx.TimeoutException:
        return {
            "model": model,
            "status": "timeout",
            "http_status": 0,
            "latency_ms": round((time.time() - start) * 1000),
            "tool_calling": False,
            "error": f"Timeout after {timeout}s",
        }
    except Exception as e:
        return {
            "model": model,
            "status": "error",
            "http_status": 0,
            "latency_ms": round((time.time() - start) * 1000),
            "tool_calling": False,
            "error": f"{type(e).__name__}: {e}",
        }


@app.get("/health")
async def health():
    return {"status": "ok", "service": "home-hub-model-api"}


@app.get("/api/models")
async def list_models(check_health: bool = Query(False, description="Probe each model for live status")):
    """List all known chat models with metadata and optional live health check."""
    key = get_nvidia_api_key()
    models = []
    for model_id in KNOWN_CHAT_MODELS:
        meta = MODEL_METADATA.get(model_id, {})
        model_info = {
            "id": model_id,
            "name": meta.get("name", model_id),
            "size": meta.get("size", "?"),
            "description": meta.get("description", ""),
            "typical_latency_ms": meta.get("typical_latency_ms", 0),
            "vision": meta.get("vision", False),
            "category": meta.get("category", "unknown"),
        }
        if check_health:
            health = await probe_model(model_id, key, timeout=4.0)
            model_info[health["status"]] = health
            # Also add http_status and latency at top level for UI
            model_info["http_status"] = health["http_status"]
            model_info["latency_ms"] = health["latency_ms"]
        models.append(model_info)
    return {"models": models, "count": len(models)}


@app.get("/api/models/current")
async def get_current_model():
    """Get current Hermes primary model and fallback chain."""
    config = parse_yaml_config()
    model_cfg = config.get("model", {})
    fallback_cfg = config.get("fallback_providers", [])

    return {
        "primary": {
            "provider": model_cfg.get("provider", "unknown"),
            "model": model_cfg.get("default", "unknown"),
        },
        "fallback_chain": [
            {"provider": fb.get("provider"), "model": fb.get("model")} for fb in fallback_cfg
        ],
        "config_source": str(HERMES_CONFIG),
    }


class SwitchModelRequest(BaseModel):
    provider: str
    model: str
    restart_gateway: bool = True


@app.post("/api/models/switch")
async def switch_model(req: SwitchModelRequest):
    """Switch Hermes primary model and optionally restart gateway."""
    if req.model not in KNOWN_CHAT_MODELS:
        raise HTTPException(status_code=400, detail=f"Model {req.model} not in known chat models")

    rc, out, err = run_hermes_cmd(["config", "set", "model.provider", req.provider])
    if rc != 0:
        raise HTTPException(status_code=500, detail=f"Failed to set provider: {err}")

    rc, out, err = run_hermes_cmd(["config", "set", "model.default", req.model])
    if rc != 0:
        raise HTTPException(status_code=500, detail=f"Failed to set model: {err}")

    result = {"provider": req.provider, "model": req.model, "config_updated": True}

    if req.restart_gateway:
        rc, out, err = run_hermes_cmd(["config", "check", "--live"], timeout=60)
        result["gateway_restart_required"] = True
        result["restart_command"] = "systemctl --user restart hermes-gateway"
        result["fallback_check"] = {"returncode": rc, "stdout": out, "stderr": err}

    return result


@app.get("/api/models/fallback")
async def get_fallback_chain():
    """Get current fallback chain with live health status."""
    config = parse_yaml_config()
    fallback_cfg = config.get("fallback_providers", [])

    key = get_nvidia_api_key()

    fallbacks = []
    for fb in fallback_cfg:
        model = fb.get("model", "")
        provider = fb.get("provider", "")
        health = await probe_model(model, key, timeout=8.0)
        fallbacks.append({
            "provider": provider,
            "model": model,
            "health": health,
        })

    return {"fallback_chain": fallbacks}


@app.post("/api/models/fallback/add")
async def add_fallback(provider: str = Query(...), model: str = Query(...)):
    """Add a model to fallback chain."""
    if model not in KNOWN_CHAT_MODELS:
        raise HTTPException(status_code=400, detail=f"Model {model} not in known chat models")

    rc, out, err = run_hermes_cmd(["fallback", "add", "--provider", provider, "--model", model])
    if rc != 0:
        raise HTTPException(status_code=500, detail=f"Failed to add fallback: {err}")

    return {"added": {"provider": provider, "model": model}, "output": out}


@app.post("/api/models/fallback/remove")
async def remove_fallback(provider: str = Query(...), model: str = Query(...)):
    """Remove a model from fallback chain."""
    rc, out, err = run_hermes_cmd(["fallback", "remove", "--provider", provider, "--model", model])
    if rc != 0:
        raise HTTPException(status_code=500, detail=f"Failed to remove fallback: {err}")

    return {"removed": {"provider": provider, "model": model}, "output": out}


@app.get("/api/models/catalog")
async def get_nvidia_catalog():
    """Get full model catalog from NVIDIA NIM /v1/models endpoint."""
    key = get_nvidia_api_key()
    headers = {"Authorization": f"Bearer {key}"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.get(f"{NVIDIA_API_BASE}/models", headers=headers)
        if resp.status_code != 200:
            raise HTTPException(status_code=resp.status_code, detail=resp.text)
        data = resp.json()
        models = [m.get("id") for m in data.get("data", []) if m.get("id")]
        return {"models": sorted(set(models)), "count": len(models)}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8100)