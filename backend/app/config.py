from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str = "sqlite:///./social_intel.db"
    # Same-origin browser calls via Vercel /api rewrites need no CORS.
    # Keep localhost for split-port local/docker (Vite :5173 → API :8000).
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    model_path: str = "model/attention_sentiment.pt"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
