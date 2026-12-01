from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    database_url: str = "sqlite:///./social_intel.db"
    cors_origins: str = "http://localhost:5173"
    model_path: str = "model/attention_sentiment.pt"
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
