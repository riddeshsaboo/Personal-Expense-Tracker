from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg://expense_user:expense_pass@localhost:5432/expense_tracker"
    secret_key: str = "dev-secret-key-change-in-production-32-chars-min"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origin_list(self):
        origins = []
        for item in self.cors_origins.split(","):
            if item.strip():
                origins.append(item.strip())
        return origins


settings = Settings()
