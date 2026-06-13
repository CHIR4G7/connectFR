# ...existing code...
import logging
from typing import Any, Dict, Iterable, List, Optional

import chromadb
from chromadb.config import Settings as ChromaSettings

from app.core.config import settings

logger = logging.getLogger(__name__)


class VectorStore:
    def __init__(self) -> None:
        # store settings but DO NOT create the client at import time (lazy init)
        self.persist_dir = getattr(settings, "CHROMA_PERSIST_DIR", "./chroma_db")
        # prepare Chroma Settings object for use when initializing
        self._chroma_settings = ChromaSettings(
            chroma_db_impl="duckdb+parquet", persist_directory=self.persist_dir
        )
        self._client: Optional[chromadb.Client] = None

    def _get_client(self) -> chromadb.Client:
        if self._client is not None:
            return self._client

        try:
            # Try recommended construction (some Chroma versions expect keyword 'settings=')
            try:
                self._client = chromadb.Client(settings=self._chroma_settings)
            except TypeError:
                # fallback: try positional
                self._client = chromadb.Client(self._chroma_settings)
        except ValueError as exc:
            # Deprecated config / migration message from chroma
            logger.warning("Chroma client raised ValueError during init: %s", exc)
            logger.warning(
                "Falling back to default chroma.Client() (in-memory). "
                "If you need persistence, run chroma-migrate or adjust construction per Chroma docs."
            )
            # Try a no-arg client (in-memory). If this also fails, propagate.
            self._client = chromadb.Client()

        return self._client

    def get_collection(self, name: str, metadata: Optional[Dict[str, Any]] = None):
        client = self._get_client()
        return client.get_or_create_collection(name=name, metadata=metadata or {})

    def add_documents(
        self,
        collection_name: str,
        ids: Iterable[str],
        documents: Iterable[str],
        metadatas: Optional[Iterable[Dict[str, Any]]] = None,
        embeddings: Optional[Iterable[List[float]]] = None,
    ) -> None:
        col = self.get_collection(collection_name)
        kwargs = {"ids": list(ids), "documents": list(documents)}
        if metadatas is not None:
            kwargs["metadatas"] = list(metadatas)
        if embeddings is not None:
            kwargs["embeddings"] = list(embeddings)
        col.add(**kwargs)

    def query(
        self,
        collection_name: str,
        query_text: Optional[str] = None,
        query_embeddings: Optional[List[float]] = None,
        n_results: int = 5,
        where: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        col = self.get_collection(collection_name)
        if query_text is not None:
            return col.query(query_texts=[query_text], n_results=n_results, where=where or {})
        if query_embeddings is not None:
            return col.query(query_embeddings=[query_embeddings], n_results=n_results, where=where or {})
        return {"ids": [], "documents": [], "metadatas": []}

    def delete_by_ids(self, collection_name: str, ids: Iterable[str]) -> None:
        col = self.get_collection(collection_name)
        col.delete(ids=list(ids))

    def delete_collection(self, collection_name: str) -> None:
        try:
            client = self._get_client()
            client.delete_collection(name=collection_name)
        except Exception:
            col = self.get_collection(collection_name)
            all_ids = col.get(include=["ids"])["ids"]
            if all_ids:
                col.delete(ids=all_ids)


# module-level instance for import (does not initialize chroma client until used)
vector_store = VectorStore()
# ...existing code...