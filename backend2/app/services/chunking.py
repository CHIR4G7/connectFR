import re
from typing import List
from app.core.config import settings


class ChunkingService:
    def chunk_transcript(self, text: str) -> List[str]:
        return self._chunk_text(
            text,
            chunk_size=settings.CHUNK_SIZE_TRANSCRIPT,
            overlap=settings.CHUNK_OVERLAP_TRANSCRIPT
        )
    
    def chunk_ppt(self, text: str) -> List[str]:
        return self._chunk_text(
            text,
            chunk_size=settings.CHUNK_SIZE_PPT,
            overlap=settings.CHUNK_OVERLAP_PPT
        )
    
    def chunk_summary(self, text: str) -> List[str]:
        return [text]
    
    def _chunk_text(self, text: str, chunk_size: int, overlap: int) -> List[str]:
        if not text:
            return []
        
        sentences = re.split(r'(?<=[.!?])\s+', text)
        chunks = []
        current_chunk = []
        current_size = 0
        
        for sentence in sentences:
            sentence_size = len(sentence.split())
            
            if current_size + sentence_size > chunk_size and current_chunk:
                chunks.append(' '.join(current_chunk))
                
                overlap_words = ' '.join(current_chunk).split()[-overlap:]
                current_chunk = [' '.join(overlap_words), sentence]
                current_size = sentence_size + overlap
            else:
                current_chunk.append(sentence)
                current_size += sentence_size
        
        if current_chunk:
            chunks.append(' '.join(current_chunk))
        
        return chunks


chunking_service = ChunkingService()
