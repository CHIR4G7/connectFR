from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.database import get_db
from app.models.models import Event, EventDocument
from app.core.config import settings
from app.services.rag_pipeline import ingest_document, markdown_backup_path
import asyncio
from typing import List, Dict, Any
from pydantic import BaseModel
from app.services.gemini_client import get_embeddings_client
from langchain_chroma import Chroma

class QueryRequest(BaseModel):
    event_id: str
    question: str
    k: int = 5

class QueryHit(BaseModel):
    text: str
    metadata: Dict[str, Any]
    score: float

class QueryResponse(BaseModel):
    success: bool
    data: List[QueryHit]
    answer: str | None = None

router = APIRouter(prefix="/content", tags=["Content"])


@router.post("/upload", response_model=dict)
async def upload_content(
    event_id: str = Form(...),
    speaker_id: str = Form(...),
    title: str = Form(...),
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db)
):
    """Upload event content, store SQL metadata, and ingest chunks into Chroma."""
    result = await db.execute(
        select(Event).where(Event.id == event_id)
    )
    event = result.scalar_one_or_none()
    
    if not event:
        raise HTTPException(
            status_code=404,
            detail={"success": False, "message": "Event not found", "code": "EVENT_NOT_FOUND"}
        )

    file_extension = Path(file.filename or "").suffix.lower()
    if file_extension not in {".pdf", ".docx", ".pptx", ".txt", ".md"}:
        raise HTTPException(
            status_code=400,
            detail={"success": False, "message": "Unsupported file type", "code": "INVALID_INPUT"},
        )

    document = EventDocument(
        event_id=event_id,
        speaker_id=speaker_id,
        title=title,
        file_name=file.filename or "upload",
        file_type=file_extension.lstrip("."),
        file_path="",
        vector_collection="",
        ingestion_status="PROCESSING",
    )
    db.add(document)
    await db.commit()
    await db.refresh(document)

    uploads_dir = Path(settings.UPLOADS_DIR) / event_id
    uploads_dir.mkdir(parents=True, exist_ok=True)
    stored_file_path = uploads_dir / f"{document.id}{file_extension}"
    stored_file_path.write_bytes(await file.read())

    document.file_path = str(stored_file_path)

    try:
        ingest_result = ingest_document(
            file_path=str(stored_file_path),
            event_id=event_id,
            speaker_id=speaker_id,
            document_id=document.id,
        )
        document.vector_collection = ingest_result["vector_collection"]
        document.chunk_count = ingest_result["chunk_count"]
        document.ingestion_status = "COMPLETED"
        document.metadata_json = {
            "persist_directory": ingest_result["persist_directory"],
            "source_file": document.file_name,
            "backup_markdown_path": ingest_result["backup_markdown_path"],
        }
    except Exception as exc:
        document.ingestion_status = "FAILED"
        document.metadata_json = {
            "error": str(exc),
            "backup_markdown_path": str(markdown_backup_path(event_id, document.id)),
        }
        await db.commit()
        raise HTTPException(
            status_code=500,
            detail={"success": False, "message": str(exc), "code": "INGESTION_FAILED"},
        )

    await db.commit()
    await db.refresh(document)

    return {
        "success": True,
        "data": {
            "documentId": document.id,
            "fileName": document.file_name,
            "chunkCount": document.chunk_count,
            "vectorCollection": document.vector_collection,
            "backupMarkdownPath": (document.metadata_json or {}).get("backup_markdown_path"),
            "status": document.ingestion_status,
        },
    }


@router.get("/event/{event_id}", response_model=dict)
async def get_event_content_info(
    event_id: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(EventDocument)
        .where(EventDocument.event_id == event_id)
        .order_by(EventDocument.created_at.desc())
    )
    documents = result.scalars().all()

    return {
        "success": True,
        "data": {
            "eventId": event_id,
            "documentCount": len(documents),
            "documents": [
                {
                    "id": document.id,
                    "speakerId": document.speaker_id,
                    "title": document.title,
                    "fileName": document.file_name,
                    "fileType": document.file_type,
                    "chunkCount": document.chunk_count,
                    "vectorCollection": document.vector_collection,
                    "backupMarkdownPath": (document.metadata_json or {}).get("backup_markdown_path"),
                    "status": document.ingestion_status,
                    "createdAt": document.created_at.isoformat() if document.created_at else None,
                }
                for document in documents
            ],
        },
    }


@router.post("/query", response_model=QueryResponse)
async def query_event_content(req: QueryRequest):
    """
    Run a similarity search against the event's vector collection, return top passages,
    and synthesize an answer from those passages using the configured LLM provider.
    """
    collection = f"event_{req.event_id}"

    def _sync_search():
        vs = Chroma(
            collection_name=collection,
            persist_directory=settings.CHROMA_PERSIST_DIR,
            embedding_function=get_embeddings_client(),
        )
        return vs.similarity_search_with_score(req.question, k=req.k)

    loop = asyncio.get_running_loop()
    results = await loop.run_in_executor(None, _sync_search)

    hits = [
        QueryHit(text=doc.page_content, metadata=doc.metadata or {}, score=float(score))
        for doc, score in results
    ]

    # Build a combined context from top hits for the LLM
    contexts = []
    for i, h in enumerate(hits, start=1):
        src = h.metadata.get("source_file") or h.metadata.get("document_id") or f"section_{i}"
        contexts.append(f"Source: {src}\n{h.text.strip()}")

    prompt = (
        "You are a helpful assistant. Use the following extracted passages from event documents to "
        "answer the user's question. When useful, cite the source (source file or document id) for each fact.\n\n"
        f"Passages:\n\n{'\n\n---\n\n'.join(contexts)}\n\n"
        f"Question: {req.question}\n\n"
        "Answer concisely and truthfully based only on the passages above. "
        "If the answer is not contained in the passages, reply: \"I don't know\"."
    )

    def _sync_generate(prompt_text: str) -> str:
        # Try OpenAI first if available
        try:
            import openai  # type: ignore
            if getattr(settings, "OPENAI_API_KEY", ""):
                openai.api_key = settings.OPENAI_API_KEY
            model = getattr(settings, "OPENAI_MODEL", None) or "gpt-4o"
            resp = openai.ChatCompletion.create(
                model=model,
                messages=[{"role": "user", "content": prompt_text}],
                temperature=0.0,
                max_tokens=512,
            )
            return resp["choices"][0]["message"]["content"].strip()
        except Exception:
            pass

        # Try Gemini (google.generativeai) if available
        try:
            import google.generativeai as genai  # type: ignore
            if getattr(settings, "GEMINI_API_KEY", ""):
                try:
                    genai.configure(api_key=settings.GEMINI_API_KEY)
                except Exception:
                    pass
            model = getattr(settings, "GEMINI_MODEL", None) or getattr(settings, "GEMINI_EMBEDDING_MODEL", None)
            # build a simple chat call - adjust if your genai SDK version differs
            resp = genai.chat.create(
                model=model,
                messages=[{"author": "user", "content": [{"type": "text", "text": prompt_text}]}],
            )
            # Try common response shapes
            if hasattr(resp, "candidates") and resp.candidates:
                cand = resp.candidates[0]
                if hasattr(cand, "content"):
                    # content may be a list of dicts
                    if isinstance(cand.content, list) and len(cand.content) > 0:
                        part = cand.content[0]
                        return part.get("text") if isinstance(part, dict) else str(part)
                    return str(cand.content)
                return str(cand)
            if hasattr(resp, "content"):
                return str(resp.content)
            return str(resp)
        except Exception:
            pass

        # Fallback: return concatenated contexts
        if contexts:
            return " ".join(contexts)[:2000]  # keep fallback short
        return "I don't know"

    # Run generation in executor to avoid blocking event loop
    answer = await loop.run_in_executor(None, lambda: _sync_generate(prompt))

    return QueryResponse(success=True, data=hits, answer=answer)
