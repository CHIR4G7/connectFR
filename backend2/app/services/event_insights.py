from typing import Dict, Any, List
from collections import Counter
from app.services.gemini_client import generate_text


class EventInsightsEngine:
    def __init__(self):
        pass
    
    def generate_insights(
        self,
        event_id: str,
        attendee_profiles: List[Dict],
        questions: List[Dict],
        event_topics: List[str]
    ) -> Dict[str, Any]:
        audience_breakdown = self._calculate_audience_breakdown(attendee_profiles)
        top_interests = self._calculate_top_interests(attendee_profiles)
        top_questions = self._extract_top_questions(questions)
        question_categories = self._categorize_questions(questions)
        engagement_metrics = self._calculate_engagement_metrics(
            len(attendee_profiles),
            len(questions)
        )
        
        return {
            "audienceBreakdown": audience_breakdown,
            "topTopics": top_interests,
            "topQuestions": top_questions,
            "engagementMetrics": engagement_metrics,
            "questionCategories": question_categories
        }
    
    def _calculate_audience_breakdown(self, profiles: List[Dict]) -> Dict[str, int]:
        roles = [p.get("role", "Unknown") for p in profiles if p.get("role")]
        
        if not roles:
            return {"Unknown": 0}
        
        total = len(roles)
        counter = Counter(roles)
        
        return {
            role: round((count / total) * 100, 1)
            for role, count in counter.most_common()
        }
    
    def _calculate_top_interests(self, profiles: List[Dict]) -> List[str]:
        all_interests = []
        
        for profile in profiles:
            interests = profile.get("interests", [])
            if isinstance(interests, list):
                all_interests.extend(interests)
        
        if not all_interests:
            return []
        
        counter = Counter(all_interests)
        return [interest for interest, _ in counter.most_common(10)]
    
    def _extract_top_questions(self, questions: List[Dict]) -> List[str]:
        if not questions:
            return []
        
        sorted_questions = sorted(
            questions,
            key=lambda q: q.get("created_at", ""),
            reverse=True
        )
        
        return [q.get("question_text", "") for q in sorted_questions[:10]]
    
    def _categorize_questions(self, questions: List[Dict]) -> Dict[str, int]:
        if not questions:
            return {}
        
        question_texts = [q.get("question_text", "") for q in questions[:20]]
        
        prompt = f"""Categorize these event questions into 5-8 broad categories.

Questions:
{chr(10).join(f"- {q}" for q in question_texts)}

Categories should be broad topics like: Technical Implementation, Business Strategy, Future Trends, etc.

Return a JSON object with category names as keys and question counts as values."""
        
        try:
            content = generate_text(
                prompt,
                system_instruction="You are an AI assistant that outputs valid JSON.",
                temperature=0.3,
                max_tokens=300
            )
            content = content.strip()
            if content.startswith("```"):
                content = content.split("```")[1]
                if content.startswith("json"):
                    content = content[4:]
            
            import json
            return json.loads(content)
        except Exception:
            return {"General": len(questions)}
    
    def _calculate_engagement_metrics(
        self,
        attendee_count: int,
        question_count: int
    ) -> Dict[str, Any]:
        questions_per_attendee = (
            round(question_count / attendee_count, 2)
            if attendee_count > 0 else 0
        )
        
        return {
            "totalAttendees": attendee_count,
            "totalQuestions": question_count,
            "questionsPerAttendee": questions_per_attendee,
            "engagementScore": min(100, round(questions_per_attendee * 20, 1))
        }


event_insights_engine = EventInsightsEngine()
