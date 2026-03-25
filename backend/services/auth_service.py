from flask import request
from utils.supabase_client import supabase
from typing import Dict, Optional, Tuple
import jwt
import datetime
import os
from config import Config

class AuthService:
    """認証関連のビジネスロジックを管理するサービスクラス"""
    
    @staticmethod
    def _generate_jwt_token(user_data: Dict) -> str:
        """JWTトークンを生成"""
        payload = {
            'sub': user_data['id'],  # Supabase RLS用のauth.uid()
            'user_id': user_data['id'],
            'email': user_data['email'],
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24),
            'iat': datetime.datetime.utcnow()
        }
        secret_key = Config.JWT_SECRET_KEY
        return jwt.encode(payload, secret_key, algorithm='HS256')
    
    @staticmethod
    def _verify_jwt_token(token: str) -> Optional[Dict]:
        """JWTトークンを検証"""
        try:
            secret_key = Config.JWT_SECRET_KEY
            payload = jwt.decode(token, secret_key, algorithms=['HS256'])
            return payload
        except jwt.ExpiredSignatureError:
            return None
        except jwt.InvalidTokenError:
            return None
    
    @staticmethod
    def login_user(email: str, password: str) -> Tuple[bool, Dict, int]:
        """
        ユーザーログイン処理
        
        Args:
            email: メールアドレス
            password: パスワード
            
        Returns:
            Tuple[bool, Dict, int]: (成功フラグ, レスポンスデータ, HTTPステータスコード)
        """
        try:
            # 入力バリデーション
            if not email or not password:
                return False, {
                    'success': False,
                    'error': 'メールアドレスとパスワードが必要です'
                }, 400
            
            # Supabase認証実行
            response = supabase.auth.sign_in_with_password({
                "email": email,
                "password": password
            })
            
            # レスポンス検証
            if not response.user or not response.session:
                return False, {
                    'success': False,
                    'error': '認証に失敗しました。'
                }, 401
            
            # Supabaseのアクセストークンを直接使用（RLS対応）
            return True, {
                'success': True,
                'message': 'ログインに成功しました',
                'user': {
                    'id': response.user.id,
                    'email': response.user.email
                },
                'token': response.session.access_token  # Supabaseのアクセストークンを直接使用
            }, 200
            
        except Exception as e:
            # エラーハンドリング
            error_message = AuthService._get_error_message(str(e))
            return False, {
                'success': False,
                'error': error_message
            }, 401
    
    @staticmethod
    def logout_user() -> Tuple[bool, Dict, int]:
        """
        ユーザーログアウト処理
        
        Returns:
            Tuple[bool, Dict, int]: (成功フラグ, レスポンスデータ, HTTPステータスコード)
        """
        try:
            # Supabaseログアウト実行
            supabase.auth.sign_out()
        except Exception as e:
            # ログアウトエラーは致命的ではないので、ログのみ出力
            print(f"Logout error: {e}")
        
        return True, {
            'success': True,
            'message': 'ログアウトしました'
        }, 200
    
    @staticmethod
    def register_user(email: str, password: str) -> Tuple[bool, Dict, int]:
        """
        ユーザー登録処理
        
        Args:
            email: メールアドレス
            password: パスワード
            
        Returns:
            Tuple[bool, Dict, int]: (成功フラグ, レスポンスデータ, HTTPステータスコード)
        """
        try:
            # 入力バリデーション
            if not email or not password:
                return False, {
                    'success': False,
                    'error': 'メールアドレスとパスワードが必要です'
                }, 400
            
            # パスワード強度チェック
            if not AuthService._validate_password_strength(password):
                return False, {
                    'success': False,
                    'error': 'パスワードは8文字以上で、英数字を含む必要があります。'
                }, 400
            
            # Supabase登録実行
            response = supabase.auth.sign_up({
                "email": email,
                "password": password,
                "options": {
                    "email_redirect_to": Config.AUTH_REDIRECT_URL
                }
            })

            # レスポンス検証
            if not response:
                return False, {
                    'success': False,
                    'error': 'Supabaseからの応答がありません。'
                }, 500
            
            # エラーレスポンスのチェック
            if hasattr(response, 'error') and response.error:
                error_message = AuthService._get_registration_error_message(str(response.error))
                return False, {
                    'success': False,
                    'error': error_message
                }, 400
            
            return True, {
                'success': True,
                'message': 'アカウントが作成されました。メールを確認してアカウントを有効化してください。'
            }, 200
            
        except Exception as e:
            # 詳細なエラー情報をログに出力
            print(f"Registration error: {str(e)}")
            error_message = AuthService._get_registration_error_message(str(e))
            return False, {
                'success': False,
                'error': error_message
            }, 400
    
    @staticmethod
    def get_current_user() -> Optional[Dict]:
        """
        現在のユーザー情報を取得（Supabase Auth使用）
        
        Returns:
            Optional[Dict]: ユーザー情報（ログインしていない場合はNone）
        """
        # Supabaseのアクセストークンを取得
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            try:
                # Supabaseのアクセストークンからユーザー情報を取得
                user_response = supabase.auth.get_user(token)
                if user_response.user:
                    user_data = {
                        'id': user_response.user.id,
                        'email': user_response.user.email
                    }
                    return user_data
                    
            except Exception as e:
                print(f"❌ [DEBUG] Supabase auth error: {e}")
        
        return None
    
    @staticmethod
    def is_authenticated() -> bool:
        """
        認証状態をチェック
        
        Returns:
            bool: 認証済みかどうか
        """
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            payload = AuthService._verify_jwt_token(token)
            return payload is not None
        
        return False
    
    @staticmethod
    def _get_error_message(error_str: str) -> str:
        """
        エラーメッセージを適切な日本語メッセージに変換
        
        Args:
            error_str: エラー文字列
            
        Returns:
            str: 日本語エラーメッセージ
        """
        if 'Invalid login credentials' in error_str:
            return 'メールアドレスまたはパスワードが正しくありません。'
        elif 'Email not confirmed' in error_str:
            return 'メールアドレスの確認が必要です。登録時に送信されたメールを確認してください。'
        elif 'Too many requests' in error_str:
            return 'リクエストが多すぎます。しばらく待ってから再試行してください。'
        else:
            return 'ログインに失敗しました。メールアドレスとパスワードを確認してください。'
    
    @staticmethod
    def _get_registration_error_message(error_str: str) -> str:
        """
        新規登録エラーメッセージを適切な日本語メッセージに変換
        
        Args:
            error_str: エラー文字列
            
        Returns:
            str: 日本語エラーメッセージ
        """
        if 'User already registered' in error_str or 'already registered' in error_str:
            return 'このメールアドレスは既に登録されています。'
        elif 'Invalid email' in error_str:
            return '有効なメールアドレスを入力してください。'
        elif 'Password should be at least' in error_str:
            return 'パスワードは8文字以上で入力してください。'
        elif 'Password should contain' in error_str:
            return 'パスワードは英数字を含む必要があります。'
        elif 'Email rate limit exceeded' in error_str:
            return 'メール送信の制限に達しました。しばらく待ってから再試行してください。'
        elif 'Signup is disabled' in error_str:
            return '現在新規登録は停止されています。管理者にお問い合わせください。'
        elif 'Invalid password' in error_str:
            return 'パスワードの形式が正しくありません。'
        else:
            return f'アカウント作成に失敗しました: {error_str}'
    
    @staticmethod
    def _validate_password_strength(password: str) -> bool:
        """
        パスワード強度をチェック
        
        Args:
            password: パスワード
            
        Returns:
            bool: 強度が十分かどうか
        """
        if len(password) < 8:
            return False
        
        has_letter = any(c.isalpha() for c in password)
        has_digit = any(c.isdigit() for c in password)
        
        return has_letter and has_digit 