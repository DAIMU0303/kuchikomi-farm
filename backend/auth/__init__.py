from flask import Blueprint

# Auth blueprintの作成
auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

# views.pyからルートをインポート
from . import views 