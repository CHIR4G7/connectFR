from typing import List, Dict, Any, Tuple
from app.services.embedding import embedding_service
from app.services.vector_store import vector_store
from app.services.gemini_client import generate_text
from app.services.rag_pipeline import collection_name_for_event
from app.core.config import settings


class MatchConfidence:
    EXCELLENT = "EXCELLENT"
    STRONG = "STRONG"
    RELEVANT = "RELEVANT"
    WEAK = "WEAK"
    
    @classmethod
    def from_score(cls, score: float) -> str:
        if score >= 90:
            return cls.EXCELLENT
        elif score >= 75:
            return cls.STRONG
        elif score >= 60:
            return cls.RELEVANT
        return cls.WEAK


class MatchmakingEngine:
    def __init__(self):
        pass
    
    def calculate_match(
        self,
        attendee_interests: List[str],
        attendee_role: str,
        event_topics: List[str],
        event_id: str
    ) -> Dict[str, Any]:
        query = f"{attendee_role} interested in {', '.join(attendee_interests)}"
        query_vector = embedding_service.embed_text(query)

        raw_results = vector_store.query(
            collection_name=collection_name_for_event(event_id),
            query_embeddings=query_vector,
            n_results=settings.TOP_K_RETRIEVAL,
            where={"event_id": event_id} if event_id else None,
        )

        results = self._normalize_results(raw_results)

        if not event_topics:
            event_topics = [
                metadata.get("source_file", "General")
                for metadata in raw_results.get("metadatas", [[]])[0]
                if metadata
            ]
        
        if not results:
            matched_topics, score = self._calculate_topic_overlap(
                attendee_interests, event_topics
            )
            return {
                "score": score,
                "confidence": MatchConfidence.from_score(score),
                "matched_topic": matched_topics[0] if matched_topics else "",
                "reason": f"Overlap in {', '.join(matched_topics)}." if matched_topics else "Limited match found."
            }
        
        reason = self._generate_match_reason(
            attendee_interests=attendee_interests,
            attendee_role=attendee_role,
            matched_content=results
        )
        
        base_score = sum(r["score"] for r in results) / len(results) * 100
        topic_bonus = self._calculate_topic_bonus(attendee_interests, results)
        final_score = min(100, base_score + topic_bonus)
        
        matched_topic = results[0]["payload"].get("topic", "General") if results else "General"
        
        return {
            "score": round(final_score, 1),
            "confidence": MatchConfidence.from_score(final_score),
            "matched_topic": matched_topic,
            "reason": reason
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
                        "topic": metadata.get("source_file") or metadata.get("title", "General"),
                        "text": document,
                        **metadata,
                    },
                }
            )
        return normalized
    
    def _calculate_topic_overlap(
        self,
        attendee_interests: List[str],
        event_topics: List[str]
    ) -> Tuple[List[str], float]:
        attendee_lower = [i.lower() for i in attendee_interests]
        event_lower = [t.lower() for t in event_topics]
        
        matched = []
        for interest in attendee_lower:
            for topic in event_lower:
                if interest in topic or topic in interest:
                    matched.append(topic.title())
                    break
        
        if not matched:
            return [], 30.0
        
        score = (len(matched) / len(attendee_interests)) * 100
        return matched, min(score, 100)
    
    def _calculate_topic_bonus(
        self,
        attendee_interests: List[str],
        results: List[Dict]
    ) -> float:
        bonus = 0
        attendee_lower = [i.lower() for i in attendee_interests]
        
        for result in results:
            topic = result["payload"].get("topic", "").lower()
            for interest in attendee_lower:
                if interest in topic:
                    bonus += 5
                    break
        
        return min(bonus, 20)
    
    def _generate_match_reason(
        self,
        attendee_interests: List[str],
        attendee_role: str,
        matched_content: List[Dict]
    ) -> str:
        topics = [r["payload"].get("topic", "Unknown") for r in matched_content[:3]]
        scores = [r["score"] for r in matched_content[:3]]
        
        prompt = f"""Generate a brief reason for why this attendee matches the event.

Attendee Role: {attendee_role}
Attendee Interests: {', '.join(attendee_interests)}
Matched Topics: {', '.join(set(topics))}
Match Scores: {[f'{s:.2f}' for s in scores[:3]]}

Keep to 1-2 sentences. Start with "Strong overlap in..."."""
        
        response = generate_text(
            prompt,
            system_instruction="You are a helpful networking assistant.",
            temperature=0.3,
            max_tokens=100,
        )

        return response.strip()


matchmaking_engine = MatchmakingEngine()
