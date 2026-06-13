from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import init_db
from app.api.routes import events, attendees, content, questions, ai


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await init_db()
    yield
    # Shutdown


app = FastAPI(
    title='api',
    version='v1',
    debug=True,
    lifespan=lifespan,
    docs_url="/docs",        # ensure Swagger UI enabled
    redoc_url="/redoc",      # ensure ReDoc enabled
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(events.router, prefix="/api/events")
app.include_router(attendees.router, prefix="/api/attendees")
app.include_router(content.router, prefix="/api/content")
app.include_router(questions.router, prefix="/api/questions")
app.include_router(ai.router, prefix="/api/ai")


@app.get("/")
async def root():
    return {"message": "EventIQ API", "version": "1.0.0"}


@app.get("/health")
async def health():
    return {"status": "healthy"}
