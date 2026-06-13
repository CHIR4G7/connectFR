import os
import re
from pathlib import Path

from langchain_chroma import Chroma
from langchain_community.document_loaders import (
    Docx2txtLoader,
    PyPDFLoader,
    TextLoader,
    UnstructuredPowerPointLoader,
)
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import settings
from app.services.gemini_client import get_embeddings_client


text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200,
)


def collection_name_for_event(event_id: str) -> str:
    normalized = re.sub(r"[^a-zA-Z0-9_-]", "_", event_id)
    return f"event_{normalized}"


def markdown_backup_path(event_id: str, document_id: str) -> Path:
    return Path(settings.BACKUP_TEXT_DIR) / event_id / f"{document_id}.md"


def load_document(file_path: str):
    extension = Path(file_path).suffix.lower()

    if extension == ".pdf":
        loader = PyPDFLoader(file_path)
    elif extension == ".docx":
        loader = Docx2txtLoader(file_path)
    elif extension == ".pptx":
        loader = UnstructuredPowerPointLoader(file_path)
    elif extension in [".txt", ".md"]:
        loader = TextLoader(file_path)
    else:
        raise ValueError(f"Unsupported file type: {extension}")

    return loader.load()


def build_markdown_backup(docs, file_path: str, event_id: str, speaker_id: str, document_id: str) -> str:
    sections = [
        f"# Extracted Document Backup",
        "",
        f"- event_id: {event_id}",
        f"- speaker_id: {speaker_id}",
        f"- document_id: {document_id}",
        f"- source_file: {os.path.basename(file_path)}",
        "",
    ]

    for index, doc in enumerate(docs, start=1):
        sections.extend(
            [
                f"## Section {index}",
                "",
                doc.page_content.strip(),
                "",
            ]
        )

    return "\n".join(sections).strip() + "\n"


def write_markdown_backup(docs, file_path: str, event_id: str, speaker_id: str, document_id: str) -> str:
    backup_path = markdown_backup_path(event_id, document_id)
    backup_path.parent.mkdir(parents=True, exist_ok=True)
    backup_content = build_markdown_backup(docs, file_path, event_id, speaker_id, document_id)
    backup_path.write_text(backup_content, encoding="utf-8")
    return str(backup_path)


def ingest_document(
    file_path: str,
    event_id: str,
    speaker_id: str,
    document_id: str,
):
    docs = load_document(file_path)
    backup_path = write_markdown_backup(
        docs=docs,
        file_path=file_path,
        event_id=event_id,
        speaker_id=speaker_id,
        document_id=document_id,
    )

    for doc in docs:
        doc.metadata["event_id"] = event_id
        doc.metadata["speaker_id"] = speaker_id
        doc.metadata["document_id"] = document_id
        doc.metadata["source_file"] = os.path.basename(file_path)
        doc.metadata["backup_markdown_path"] = backup_path

    chunks = text_splitter.split_documents(docs)

    vector_collection = collection_name_for_event(event_id)
    vectorstore = Chroma(
        collection_name=vector_collection,
        persist_directory=settings.CHROMA_PERSIST_DIR,
        embedding_function=get_embeddings_client(),
    )

    ids = [f"{document_id}:{index}" for index, _ in enumerate(chunks)]
    vectorstore.add_documents(chunks, ids=ids)

    return {
        "chunk_count": len(chunks),
        "vector_collection": vector_collection,
        "persist_directory": settings.CHROMA_PERSIST_DIR,
        "backup_markdown_path": backup_path,
    }
