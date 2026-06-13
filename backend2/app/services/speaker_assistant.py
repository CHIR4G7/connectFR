from typing import Dict, Any, List, Tuple
from app.services.embedding import embedding_service
from app.services.gemini_client import generate_text
from app.services.vector_store import vector_store
from app.services.rag_pipeline import collection_name_for_event
from app.core.config import settings


class SpeakerAssistant:
    ESCALATION_TOPICS = [
        "personal requests",
        "business partnerships",
        "financial advice",
        "medical advice",
        "legal advice",
        "employment discussions"
    ]
    
    def __init__(self):
        pass
    
    def answer_question(
        self,
        question: str,
        event_id: str
    ) -> Dict[str, Any]:
        escalation_response = self._check_escalation(question)
        if escalation_response:
            return escalation_response
        
        query_vector = embedding_service.embed_text(question)

        raw_results = vector_store.query(
            collection_name=collection_name_for_event(event_id),
            query_embeddings=query_vector,
            n_results=settings.TOP_K_RETRIEVAL,
            where={"event_id": event_id} if event_id else None,
        )

        results = self._normalize_results(raw_results)
        
        if not results:
            return {
                "answer": "Limited Context Available: I couldn't find specific information in the event content to answer this question confidently.",
                "confidence": 0.3,
                "sources": []
            }
        
        context, sources = self._assemble_context(results)
        answer = self._generate_answer(question, context)
        
        avg_score = sum(r["score"] for r in results) / len(results)
        confidence = min(0.99, avg_score + 0.1)
        
        return {
            "answer": answer,
            "confidence": round(confidence, 2),
            "sources": sources
        }

    def _normalize_results(self, raw_results: Dict[str, Any]) -> List[Dict[str, Any]]:
        documents = raw_results.get("documents", [[]])
        metadatas = raw_results.get("metadatas", [[]])
        distances = raw_results.get("distances", [[]])

        normalized = []
        for index, document in enumerate(documents[0] if documents else []):
            metadata = (metadatas[0][index] if metadatas and metadatas[0] else {}) or {}
            distance = distances[0][index] if distances and distances[0] else 0.0
            score = max(0.0, 1.0 - float(distance))
            normalized.append(
                {
                    "score": score,
                    "payload": {
                        "text": document,
                        "topic": metadata.get("source_file") or metadata.get("title", f"Chunk {index + 1}"),
                        **metadata,
                    },
                }
            )
        return normalized
    
    def _check_escalation(self, question: str) -> Dict[str, Any]:
        question_lower = question.lower()
        
        for topic in self.ESCALATION_TOPICS:
            if topic in question_lower:
                return {
                    "answer": "This question requires a personal response from the speaker and has been forwarded for review.",
                    "confidence": 1.0,
                    "sources": ["Escalation: Personal/Professional Query"]
                }
        
        return None
    
    def _assemble_context(self, results: List[Dict]) -> Tuple[str, List[str]]:
        context_parts = []
        sources = []
        
        for i, result in enumerate(results):
            chunk = result["payload"].get("text", "")
            topic = result["payload"].get("topic", f"Chunk {i+1}")
            
            if chunk:
                context_parts.append(f"[Source {i+1}] {chunk}")
                sources.append(topic)
        
        context = "\n\n".join(context_parts)
        
        if len(context) > settings.MAX_CONTEXT_TOKENS * 4:
            context = context[:settings.MAX_CONTEXT_TOKENS * 4]
        
        return context, sources[:5]
    
    def _generate_answer(self, question: str, context: str) -> str:
        prompt = f"""You are an AI assistant helping answer questions about an event.
Use ONLY the provided context to answer the question.

Context:
{context}

Question: {question}

Answer based on the context above."""
        
        response = generate_text(
            prompt,
            system_instruction="You are a helpful AI assistant.",
            temperature=0.3,
            max_tokens=500,
        )

        return response.strip()


speaker_assistant = SpeakerAssistant()
