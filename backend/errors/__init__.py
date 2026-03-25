from flask import Blueprint

# errors blueprintの作成
errors_bp = Blueprint('errors', __name__)

# views.pyからエラーハンドラーをインポート
from . import views 