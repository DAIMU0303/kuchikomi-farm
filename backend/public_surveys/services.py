"""
公開アンケート用のビジネスロジック
"""
from typing import Dict, Any, Optional
from flask import current_app
from utils.supabase_client import get_supabase_service_client
from .utils import decrypt_user_id


class PublicSurveyService:
    def __init__(self):
        # サービスロールクライアントを使用してRLSをバイパス
        self.supabase = get_supabase_service_client()

    def get_latest_survey_by_user_id(self, encrypted_user_id: str) -> Optional[Dict[str, Any]]:
        """
        暗号化されたユーザーIDから最新のアンケートを取得
        
        Args:
            encrypted_user_id: 暗号化されたユーザーID
        
        Returns:
            アンケートと設問の情報、またはNone
        """
        try:
            # ユーザーIDを復号化
            user_id = decrypt_user_id(encrypted_user_id)
            
            # そのユーザーの最新バージョンのアンケートを取得
            survey_response = self.supabase.table('surveys') \
                .select('*') \
                .eq('user_id', user_id) \
                .order('version', desc=True) \
                .limit(1) \
                .single() \
                .execute()
            
            if not survey_response.data:
                return None
            
            survey = survey_response.data
            survey_id = survey['id']
            
            # 設問を取得
            questions_response = self.supabase.table('survey_questions') \
                .select('*') \
                .eq('survey_id', survey_id) \
                .order('order') \
                .execute()
            
            survey['questions'] = questions_response.data if questions_response.data else []
            
            return survey
            
        except ValueError:
            # 復号化エラーの場合
            return None
        except Exception as e:
            current_app.logger.error(f"Error getting latest survey: {e}")
            return None

    def submit_survey_response(self, encrypted_user_id: str, answers: Dict[str, Any]) -> bool:
        """
        アンケート回答を送信
        
        Args:
            encrypted_user_id: 暗号化されたユーザーID
            answers: 回答データ
        
        Returns:
            送信成功時True、失敗時False
        """
        try:
            # 最新のアンケートを取得
            survey = self.get_latest_survey_by_user_id(encrypted_user_id)
            if not survey:
                return False
            
            survey_id = survey['id']
            
            # 回答レコードを作成
            response_data = {
                'survey_id': survey_id
            }
            
            response_result = self.supabase.table('survey_responses') \
                .insert(response_data) \
                .execute()
            
            if not response_result.data:
                return False
            
            response_id = response_result.data[0]['id']
            
            # 各設問の回答を保存
            for question_id, answer in answers.items():
                # reason_で始まるキーは理由データとして処理
                if str(question_id).startswith('reason_'):
                    continue  # 理由データは後で処理
                
                # おすすめ設問で理由がある場合、回答に統合
                reason_key = f"reason_{question_id}"
                if reason_key in answers and answers[reason_key]:
                    answer = f"{answer} (理由: {answers[reason_key]})"
                
                answer_data = {
                    'response_id': response_id,
                    'question_id': int(question_id),
                    'answer': str(answer)
                }
                
                self.supabase.table('survey_response_answers') \
                    .insert(answer_data) \
                    .execute()
            
            return True
            
        except Exception as e:
            current_app.logger.error(f"Error submitting survey response: {e}")
            return False 