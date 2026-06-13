import json
from typing import Any, Dict, List

from app.services.gemini_client import generate_text


class ProfileGenerator:
    TAG_RULES = {
        "Healthcare AI": ["healthcare ai", "medical ai", "clinical ai", "ai in healthcare", "health ai"],
        "Medical Imaging": ["medical imaging", "radiology", "xray", "mri", "ct scan", "diagnostics imaging"],
        "Drug Discovery": ["drug discovery", "pharma ai", "biotech", "computational biology"],
        "AI Agents": ["ai agents", "agentic ai", "autonomous agents", "agents"],
        "Digital Health": ["digital health", "health tech", "telemedicine", "remote care"],
        "Clinical Decision Support": ["clinical decision", "decision support", "care pathways"],
        "Patient Data": ["ehr", "emr", "patient data", "health records"],
        "Medical Devices": ["medical device", "wearables", "diagnostic device"],
        "Startups": ["startup", "startups", "founder", "entrepreneurship"],
        "Research": ["research", "scientist", "academic", "paper"],
    }

    def __init__(self) -> None:
        pass

    def _extract_tags(self, source_text: str) -> List[str]:
        lowered = source_text.lower()
        tags: List[str] = []

        for tag, keywords in self.TAG_RULES.items():
            if any(keyword in lowered for keyword in keywords):
                tags.append(tag)

        if "healthcare" in lowered or "medical" in lowered or "hospital" in lowered:
            if "Healthcare AI" not in tags and ("ai" in lowered or "ml" in lowered):
                tags.append("Healthcare AI")
            if "Digital Health" not in tags:
                tags.append("Digital Health")

        if not tags:
            tags = [item.strip().title() for item in source_text.split(",") if item.strip()]

        seen = set()
        normalized_tags = []
        for tag in tags:
            if tag and tag not in seen:
                seen.add(tag)
                normalized_tags.append(tag)
        return normalized_tags[:5]

    def _fallback_profile(self, source_text: str, attendee_role: str = None, raw_output: str = "") -> Dict[str, Any]:
        interests = self._extract_tags(source_text)
        focus = ", ".join(interests) if interests else "healthcare topics"
        summary = f"{attendee_role or 'Attendee'} interested in {focus}." if focus else None
        return {
            "role": attendee_role,
            "interests": interests,
            "summary": summary,
            "raw": raw_output,
        }

    def generate_profile(self, raw_interests: str = "", attendee_role: str = None, transcript: str = None) -> Dict[str, Any]:
        source_text = transcript if transcript is not None else raw_interests
        role_hint = f"Role hint: {attendee_role}. " if attendee_role else ""
        prompt = (
            "Extract an attendee profile from the text below. "
            "Return a single JSON object with keys: role (string|null), interests (array of strings), summary (string|null). "
            "Prefer healthcare and healthcare AI related canonical tags such as Healthcare AI, Medical Imaging, Drug Discovery, AI Agents, Digital Health, Clinical Decision Support, Patient Data, Medical Devices. "
            "If values are unknown use null or empty array. "
            + role_hint
            + "Text:\n\n"
            + source_text
        )

        try:
            raw = generate_text(
                prompt,
                system_instruction="You convert attendee interests into a compact JSON profile.",
                temperature=0.0,
                max_tokens=256,
            )
        except Exception:
            return self._fallback_profile(source_text, attendee_role)

        try:
            parsed = json.loads(raw)
            if isinstance(parsed, dict):
                parsed["interests"] = self._extract_tags(", ".join(parsed.get("interests", [])) or source_text)
                if not parsed.get("summary"):
                    parsed["summary"] = self._fallback_profile(source_text, parsed.get("role") or attendee_role)["summary"]
                return parsed
        except Exception:
            # best-effort: try to find JSON inside text
            start = raw.find("{")
            end = raw.rfind("}")
            if start != -1 and end != -1 and end > start:
                try:
                    parsed = json.loads(raw[start : end + 1])
                    parsed["interests"] = self._extract_tags(", ".join(parsed.get("interests", [])) or source_text)
                    if not parsed.get("summary"):
                        parsed["summary"] = self._fallback_profile(source_text, parsed.get("role") or attendee_role)["summary"]
                    return parsed
                except Exception:
                    pass

        return self._fallback_profile(source_text, attendee_role, raw)

profile_generator = ProfileGenerator()
