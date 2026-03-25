import os
from dotenv import load_dotenv

# 環境変数を読み込み
if os.path.exists('.env'):
    load_dotenv()

class Config:
    """基本設定クラス"""
    SECRET_KEY = os.getenv('FLASK_SECRET_KEY')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY')
    SUPABASE_URL = os.getenv('SUPABASE_URL')
    SUPABASE_ANON_KEY = os.getenv('SUPABASE_ANON_KEY')
    SUPABASE_SERVICE_KEY = os.getenv('SUPABASE_SERVICE_KEY')
    
    # 暗号化設定
    SURVEY_ENCRYPTION_KEY = os.getenv('SURVEY_ENCRYPTION_KEY')
    
    # CORS設定
    CORS_ORIGINS = os.getenv('CORS_ORIGINS').split(',')
    
    # 認証リダイレクトURL設定
    AUTH_REDIRECT_URL = os.getenv('AUTH_REDIRECT_URL')

    @classmethod
    def validate_required_settings(cls):
        """必須設定の検証"""
        required_settings = [
            ('SUPABASE_URL', cls.SUPABASE_URL),
            ('SUPABASE_ANON_KEY', cls.SUPABASE_ANON_KEY),
            ('SUPABASE_SERVICE_KEY', cls.SUPABASE_SERVICE_KEY),
            ('JWT_SECRET_KEY', cls.JWT_SECRET_KEY),
            ('SURVEY_ENCRYPTION_KEY', cls.SURVEY_ENCRYPTION_KEY),
        ]
        
        missing_settings = []
        for name, value in required_settings:
            if not value:
                missing_settings.append(name)
        
        if missing_settings:
            raise ValueError(f"Required environment variables are missing: {', '.join(missing_settings)}")

class DevelopmentConfig(Config):
    """開発環境設定"""
    DEBUG = True
    
    # 開発環境用のデフォルト値（本番環境では使用しない）
    SECRET_KEY = os.getenv('FLASK_SECRET_KEY', 'dev-secret-key-change-in-production')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'dev-jwt-secret-key-change-in-production')
    SURVEY_ENCRYPTION_KEY = os.getenv('SURVEY_ENCRYPTION_KEY', 'dev-32-char-key-for-development-only')

class ProductionConfig(Config):
    """本番環境設定"""
    DEBUG = False
    
    def __init__(self):
        # 本番環境では必須設定の検証を実行
        self.validate_required_settings()

class TestingConfig(Config):
    """テスト環境設定"""
    TESTING = True
    DEBUG = True

# 設定の辞書
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': DevelopmentConfig
}
