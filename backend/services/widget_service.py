"""
ウィジェット管理用のビジネスロジック
"""
from typing import Dict, Any, Optional, List
from flask import current_app, request
from utils.supabase_client import get_supabase_client
from models.question_types import CUSTOM_QUESTION_TYPES


class WidgetService:
    def __init__(self):
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            access_token = auth_header.split(' ')[1]
            from supabase.client import create_client
            from config import Config
            self.supabase = create_client(Config.SUPABASE_URL, Config.SUPABASE_ANON_KEY)
            self.supabase.auth.set_session(access_token, "")
        else:
            self.supabase = get_supabase_client()

    def get_widget_settings(self, user_id: str) -> Optional[Dict[str, Any]]:
        """
        ユーザーのウィジェット設定を取得
        
        Args:
            user_id: ユーザーID
        
        Returns:
            ウィジェット設定、またはNone
        """
        try:
            response = self.supabase.table('review_widgets') \
                .select('*') \
                .eq('user_id', user_id) \
                .maybe_single() \
                .execute()
            
            if response is None or not response.data:
                return None
            
            return response.data
            
        except Exception as e:
            current_app.logger.error(f"Error getting widget settings: {e}")
            return None

    def create_widget_settings(self, user_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        ウィジェット設定を作成
        
        Args:
            user_id: ユーザーID
            data: ウィジェット設定データ
        
        Returns:
            作成されたウィジェット設定、またはNone
        """
        try:
            # バリデーション
            errors = self.validate_widget_data(data)
            if errors:
                raise ValueError(f"Validation errors: {errors}")
            
            # 既存の設定があるかチェック
            existing = self.get_widget_settings(user_id)
            if existing:
                raise ValueError("Widget settings already exist for this user")
            
            # データを準備
            widget_data = {
                'user_id': user_id,
                'widget_type': data['widget_type'],
                'star_filter': data.get('star_filter', 1),
                'keyword_filter': data.get('keyword_filter', '').strip(),
                'question_id': data.get('question_id')
            }
            
            # データベースに保存
            response = self.supabase.table('review_widgets') \
                .insert(widget_data) \
                .execute()
            
            if response.data:
                return response.data[0]
            return None
            
        except Exception as e:
            current_app.logger.error(f"Error creating widget settings: {e}")
            raise

    def update_widget_settings(self, user_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        ウィジェット設定を更新
        
        Args:
            user_id: ユーザーID
            data: ウィジェット設定データ
        
        Returns:
            更新されたウィジェット設定、またはNone
        """
        try:
            # バリデーション
            errors = self.validate_widget_data(data)
            if errors:
                raise ValueError(f"Validation errors: {errors}")
            
            # 既存の設定を取得
            existing = self.get_widget_settings(user_id)
            if not existing:
                raise ValueError("Widget settings not found")
            
            # データを準備
            widget_data = {
                'widget_type': data['widget_type'],
                'star_filter': data.get('star_filter', 1),
                'keyword_filter': data.get('keyword_filter', '').strip(),
                'question_id': data.get('question_id')
            }
            
            # データベースを更新
            response = self.supabase.table('review_widgets') \
                .update(widget_data) \
                .eq('user_id', user_id) \
                .execute()
            
            if response.data:
                return response.data[0]
            return None
            
        except Exception as e:
            current_app.logger.error(f"Error updating widget settings: {e}")
            raise

    def get_text_questions_for_user(self, user_id: str) -> List[Dict[str, Any]]:
        """
        ユーザーの最新バージョンのアンケートから、textタイプの設問を取得
        
        Args:
            user_id: ユーザーID
        
        Returns:
            textタイプの設問リスト
        """
        try:
            survey_response = self.supabase.table('surveys') \
                .select('id') \
                .eq('user_id', user_id) \
                .order('version', desc=True) \
                .limit(1) \
                .maybe_single() \
                .execute()
            
            if survey_response is None or not survey_response.data:
                return []
            
            survey_id = survey_response.data['id']
            
            questions_response = self.supabase.table('survey_questions') \
                .select('id, label') \
                .eq('survey_id', survey_id) \
                .eq('question_type', 'text') \
                .order('order') \
                .execute()
            
            return questions_response.data if questions_response.data else []
            
        except Exception as e:
            current_app.logger.error(f"Error getting text questions: {e}")
            return []

    def validate_widget_data(self, data: Dict[str, Any]) -> List[str]:
        """
        ウィジェット設定データのバリデーション
        
        Args:
            data: バリデーション対象のデータ
        
        Returns:
            エラーメッセージのリスト
        """
        errors = []
        
        # widget_typeのチェック
        if 'widget_type' not in data:
            errors.append("ウィジェットタイプは必須です")
        elif data['widget_type'] not in ['google_review', 'survey']:
            errors.append("無効なウィジェットタイプです")
        
        # star_filterのチェック
        star_filter = data.get('star_filter', 1)
        if not isinstance(star_filter, int) or star_filter < 1 or star_filter > 5:
            errors.append("星評価は1から5の間で指定してください")
        
        # keyword_filterのチェック
        keyword_filter = data.get('keyword_filter', '').strip()
        if len(keyword_filter) > 32:
            errors.append("キーワードは32文字以内で入力してください")
        
        # surveyタイプの場合のquestion_idチェック
        if data.get('widget_type') == 'survey':
            if not data.get('question_id'):
                errors.append("アンケートタイプの場合は表示設問を選択してください")
        
        return errors 