from flask import request, jsonify
from . import auth_bp
from services.auth_service import AuthService

def get_current_user():
    """現在のユーザー情報を取得（他のモジュールから呼び出し可能）"""
    return AuthService.get_current_user()

@auth_bp.route('/login', methods=['POST'])
def login():
    """ログインAPI"""
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    # サービスクラスを呼び出し
    success, response_data, status_code = AuthService.login_user(email, password)
    
    return jsonify(response_data), status_code

@auth_bp.route('/logout', methods=['POST'])
def logout():
    """ログアウトAPI"""
    success, response_data, status_code = AuthService.logout_user()
    
    return jsonify(response_data), status_code

@auth_bp.route('/register', methods=['POST'])
def register():
    """ユーザー登録API"""
    data = request.get_json()
    email = data.get('email')
    password = data.get('password')
    
    success, response_data, status_code = AuthService.register_user(email, password)
    
    return jsonify(response_data), status_code

@auth_bp.route('/user', methods=['GET'])
def get_user():
    """現在のユーザー情報を取得"""
    user = AuthService.get_current_user()
    if user:
        return jsonify({
            'success': True,
            'user': {
                'id': user['id'],
                'email': user['email']
            }
        })
    else:
        return jsonify({
            'success': False,
            'message': 'ログインしていません'
        }), 401

@auth_bp.route('/check', methods=['GET'])
def check_auth():
    """認証状態をチェック"""
    is_auth = AuthService.is_authenticated()
    user = AuthService.get_current_user()
    
    return jsonify({
        'success': True,
        'authenticated': is_auth,
        'user': user
    }) 