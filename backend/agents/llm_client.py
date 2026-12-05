import asyncio
import os
import time
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv
from google import genai
from google.genai import types
from google.genai.errors import APIError, ServerError

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(dotenv_path=BASE_DIR / ".env")

_api_key = os.getenv("GEMINI_API_KEY", "").strip().strip('"').strip("'")
client = genai.Client(api_key=_api_key) if _api_key else None

_hf_embedder = None

FALLBACK_MODELS = [
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
]

DEFAULT_SYSTEM_PROMPT = (
    "You are an expert academic project mentor. "
    "Provide clear, structured, complete technical responses. "
    "Always finish every sentence, bullet point, and reference completely without cutting off mid-thought."
)


def _get_embedder():
    """Lazy-loads SentenceTransformer only when novelty scoring is actually needed."""
    global _hf_embedder
    if _hf_embedder is None:
        from sentence_transformers import SentenceTransformer

        _hf_embedder = SentenceTransformer("all-MiniLM-L6-v2")
    return _hf_embedder


def call_llm(
    prompt: str,
    system_prompt: str = DEFAULT_SYSTEM_PROMPT,
    max_tokens: int = 8192,
) -> str:
    """Calls Gemini synchronously with fast fallback across models."""
    if not client:
        raise RuntimeError("GEMINI_API_KEY is not configured in .env.")

    last_error: Optional[Exception] = None

    for model_name in FALLBACK_MODELS:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    max_output_tokens=max_tokens,
                    temperature=0.3,
                ),
            )
            if response and response.text and response.text.strip():
                return response.text.strip()
        except (ServerError, APIError) as e:
            last_error = e
            time.sleep(0.25)
            continue
        except Exception as e:
            last_error = e
            continue

    raise RuntimeError(f"All Gemini fallback models exhausted: {last_error}")


async def call_llm_async(
    prompt: str,
    system_prompt: str = DEFAULT_SYSTEM_PROMPT,
    max_tokens: int = 2048,
    per_model_timeout: float = 12.0,
) -> str:
    """Calls Gemini asynchronously with per-model timeout without blocking FastAPI's event loop."""
    if not client:
        raise RuntimeError("GEMINI_API_KEY is not configured in .env.")

    last_error: Optional[Exception] = None

    for model_name in FALLBACK_MODELS:
        try:
            response = await asyncio.wait_for(
                client.aio.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        max_output_tokens=max_tokens,
                        temperature=0.3,
                    ),
                ),
                timeout=per_model_timeout,
            )
            if response and response.text and response.text.strip():
                return response.text.strip()
        except asyncio.TimeoutError:
            last_error = TimeoutError(f"{model_name} timed out after {per_model_timeout}s")
            continue
        except (ServerError, APIError) as e:
            last_error = e
            await asyncio.sleep(0.2)
            continue
        except Exception as e:
            last_error = e
            continue

    raise RuntimeError(f"All Gemini fallback models exhausted: {last_error}")


def compute_novelty(user_text: str, reference_corpus: list) -> dict:
    """Calculates cosine similarity locally using a lazily loaded embedding model."""
    if not reference_corpus:
        return {"novelty_score": 100.0, "status": "Unique Idea", "max_similarity": 0.0}

    from sentence_transformers import util

    embedder = _get_embedder()
    user_emb = embedder.encode(user_text, convert_to_tensor=True)
    corpus_embs = embedder.encode(reference_corpus, convert_to_tensor=True)
    cosine_scores = util.cos_sim(user_emb, corpus_embs)
    max_sim = float(cosine_scores.max().item())
    novelty = round((1.0 - max_sim) * 100, 2)

    return {
        "novelty_score": max(0.0, min(100.0, novelty)),
        "max_similarity": round(max_sim * 100, 2),
        "status": "High Novelty" if novelty >= 55 else "Moderate / High Overlap",
    }