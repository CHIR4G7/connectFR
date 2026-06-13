from app.services.gemini_client import get_embeddings_client


class EmbeddingService:
    def __init__(self):
        self.embeddings = None

    def _get_embeddings(self):
        if self.embeddings is None:
            self.embeddings = get_embeddings_client()
        return self.embeddings

    def embed_text(self, text: str) -> list:
        return self._get_embeddings().embed_query(text)

    def embed_texts(self, texts: list) -> list:
        return self._get_embeddings().embed_documents(texts)


embedding_service = EmbeddingService()
