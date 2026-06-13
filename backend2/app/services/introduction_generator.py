from app.services.gemini_client import generate_text


class IntroductionGenerator:
    MAX_WORDS = 150
    
    def __init__(self):
        pass
    
    def generate_introduction(
        self,
        attendee_name: str,
        attendee_interests: list,
        attendee_role: str,
        matched_topic: str,
        event_title: str,
        speaker_name: str = None
    ) -> str:
        greeting = f"Hi {speaker_name}," if speaker_name else "Hi there,"
        role_context = f"I am a {attendee_role}" if attendee_role else "I"
        interests_text = ", ".join(attendee_interests[:3])
        
        prompt = f"""{greeting}

I recently attended "{event_title}" and found your discussion on {matched_topic} particularly interesting.

{role_context} interested in {interests_text}. I'd love to continue the conversation about {matched_topic}.

Thank you for the insightful session.

Best regards,
{attendee_name}

Requirements:
- Maximum 150 words
- Professional and concise
- Mention the specific event topic discussed
- Show genuine interest
- Plain text only"""
        
        message = generate_text(
            prompt,
            system_instruction="You are a professional networking assistant.",
            temperature=0.5,
            max_tokens=300,
        )
        message = message.strip()
        
        words = message.split()
        if len(words) > self.MAX_WORDS:
            message = ' '.join(words[:self.MAX_WORDS]) + "..."
        
        return message


introduction_generator = IntroductionGenerator()
