from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings

from app.core.config import settings


def require_gemini_api_key() -> str:
    if not settings.GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY not set in environment")
    return settings.GEMINI_API_KEY


def get_embeddings_client() -> GoogleGenerativeAIEmbeddings:
    return GoogleGenerativeAIEmbeddings(
        model=settings.GEMINI_EMBEDDING_MODEL,
        google_api_key=require_gemini_api_key(),
    )


def get_chat_client(temperature: float = 0.3, max_tokens: int = 512) -> ChatGoogleGenerativeAI:
    return ChatGoogleGenerativeAI(
        model=settings.GEMINI_MODEL,
        google_api_key=require_gemini_api_key(),
        temperature=temperature,
        max_output_tokens=max_tokens,
    )


def generate_text(
    prompt: str,
    system_instruction: str | None = None,
    temperature: float = 0.3,
    max_tokens: int = 512,
) -> str:
    llm = get_chat_client(temperature=temperature, max_tokens=max_tokens)
    final_prompt = f"{system_instruction}\n\n{prompt}" if system_instruction else prompt
    response = llm.invoke(final_prompt)
    return response.content if isinstance(response.content, str) else str(response.content)
