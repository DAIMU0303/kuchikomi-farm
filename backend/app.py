from flask import Flask, jsonify, render_template_string
from flask_cors import CORS
import os
import sys

# バックエンドディレクトリをPythonパスに追加
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config import config

def create_app(config_name=None):
    """Flaskアプリケーションのファクトリ関数"""
    # 環境変数から設定名を取得、デフォルトはdevelopment
    if config_name is None:
        config_name = os.getenv('FLASK_ENV', 'development')
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    
    # CORSを有効化（フロントエンドからのアクセスを許可）
    CORS(app, 
         origins=app.config['CORS_ORIGINS'], 
         supports_credentials=True,
         allow_headers=['Content-Type', 'Authorization'],
         expose_headers=['Set-Cookie'],
         methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'])

    # Blueprintの登録（相対インポートを使用）
    try:
        from auth import auth_bp
        from errors import errors_bp
        from dashboard import dashboard_bp
        from widgets import widgets_bp
        from surveys import surveys_bp
        from survey_results import survey_results_bp
        from public_surveys import public_surveys_bp
        
        app.register_blueprint(auth_bp)
        app.register_blueprint(errors_bp)
        app.register_blueprint(dashboard_bp)
        app.register_blueprint(widgets_bp)
        app.register_blueprint(surveys_bp)
        app.register_blueprint(survey_results_bp)
        app.register_blueprint(public_surveys_bp)
        
        print("All blueprints registered successfully")
    except Exception as e:
        print(f"Error registering blueprints: {e}")
        # フォールバック: 基本的なエンドポイントのみ
        @app.route('/fallback')
        def fallback():
            return jsonify({
                'message': 'API Server is running (fallback mode)',
                'status': 'running'
            })

    @app.route('/')
    def index():
        """APIのヘルスチェック"""
        return jsonify({
            'message': 'Supabase Auth API Server',
            'status': 'running',
            'version': '1.0.0'
        })

    return app

# アプリケーションの作成
app = create_app()

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000) 