"""
ダッシュボード関連のビジネスロジック
"""
from typing import Dict, Any
from flask import current_app, request
from utils.supabase_client import get_supabase_client
from datetime import datetime, timedelta


class DashboardService:
    def __init__(self):
        # 現在のユーザーのアクセストークンを取得
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            access_token = auth_header.split(' ')[1]
            # アクセストークン付きのSupabaseクライアントを作成
            from supabase.client import create_client
            from config import Config
            self.supabase = create_client(Config.SUPABASE_URL, Config.SUPABASE_ANON_KEY)
            self.supabase.auth.set_session(access_token, "")
        else:
            self.supabase = get_supabase_client()

    def get_dashboard_statistics(self, user_id: str) -> Dict[str, Any]:
        """ホーム画面の統計情報を取得"""
        try:
            # 最新バージョンのアンケートを取得
            latest_survey = self.supabase.table('surveys') \
                .select('id') \
                .eq('user_id', user_id) \
                .order('version', desc=True) \
                .limit(1) \
                .execute()
            
            if not latest_survey.data:
                # アンケートが存在しない場合
                return {
                    'total_ugc_count': 0,
                    'total_ugc_change': None,
                    'this_month_count': 0,
                    'this_month_change': None,
                    'average_rating': 0.0
                }
            
            survey_id = latest_survey.data[0]['id']
            
            # 総UGC収集数と今月の新規収集を取得
            total_count, this_month_count = self._get_ugc_counts(survey_id)
            
            # 前月比を計算
            total_ugc_change = self._calculate_total_ugc_change(survey_id)
            this_month_change = self._calculate_this_month_change(survey_id)
            
            # 平均評点を取得
            average_rating = self._get_average_rating(survey_id)
            
            return {
                'total_ugc_count': total_count,
                'total_ugc_change': total_ugc_change,
                'this_month_count': this_month_count,
                'this_month_change': this_month_change,
                'average_rating': round(average_rating, 1) if average_rating else 0.0
            }
            
        except Exception as e:
            current_app.logger.error(f"Error getting dashboard statistics: {e}")
            raise

    def _get_ugc_counts(self, survey_id: int) -> tuple:
        """UGC収集数を取得（総数と今月）"""
        # 現在の年月
        now = datetime.now()
        current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # 総数
        total_response = self.supabase.table('survey_responses') \
            .select('id', count='exact') \
            .eq('survey_id', survey_id) \
            .execute()
        total_count = total_response.count if hasattr(total_response, 'count') else len(total_response.data) if total_response.data else 0
        
        # 今月
        this_month_response = self.supabase.table('survey_responses') \
            .select('id', count='exact') \
            .eq('survey_id', survey_id) \
            .gte('submitted_at', current_month_start.isoformat()) \
            .execute()
        this_month_count = this_month_response.count if hasattr(this_month_response, 'count') else len(this_month_response.data) if this_month_response.data else 0
        
        return total_count, this_month_count

    def _calculate_total_ugc_change(self, survey_id: int) -> float:
        """総UGC収集数の前月比を計算（今月の累計と先月の累計を比較）"""
        now = datetime.now()
        
        # 今月の開始
        current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # 先月の開始と終了
        last_month_start = (current_month_start - timedelta(days=1)).replace(day=1)
        last_month_end = current_month_start - timedelta(seconds=1)
        
        # 今月までの累計カウント
        current_response = self.supabase.table('survey_responses') \
            .select('id', count='exact') \
            .eq('survey_id', survey_id) \
            .lte('submitted_at', now.isoformat()) \
            .execute()
        current_count = current_response.count if hasattr(current_response, 'count') else len(current_response.data) if current_response.data else 0
        
        # 先月までの累計カウント
        last_month_response = self.supabase.table('survey_responses') \
            .select('id', count='exact') \
            .eq('survey_id', survey_id) \
            .lte('submitted_at', last_month_end.isoformat()) \
            .execute()
        last_month_count = last_month_response.count if hasattr(last_month_response, 'count') else len(last_month_response.data) if last_month_response.data else 0
        
        # 前月が0の場合はNoneを返す
        if last_month_count == 0:
            return None
        
        # 前月比を計算（小数点第1位まで）
        change = ((current_count - last_month_count) / last_month_count) * 100
        return round(change, 1)

    def _calculate_this_month_change(self, survey_id: int) -> float:
        """今月の新規収集の前月比を計算（今月の新規と先月の新規を比較）"""
        now = datetime.now()
        
        # 今月の開始
        current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # 先月の開始と終了
        last_month_start = (current_month_start - timedelta(days=1)).replace(day=1)
        last_month_end = current_month_start - timedelta(seconds=1)
        
        # 今月の新規カウント
        current_response = self.supabase.table('survey_responses') \
            .select('id', count='exact') \
            .eq('survey_id', survey_id) \
            .gte('submitted_at', current_month_start.isoformat()) \
            .execute()
        current_count = current_response.count if hasattr(current_response, 'count') else len(current_response.data) if current_response.data else 0
        
        # 先月の新規カウント
        last_month_response = self.supabase.table('survey_responses') \
            .select('id', count='exact') \
            .eq('survey_id', survey_id) \
            .gte('submitted_at', last_month_start.isoformat()) \
            .lte('submitted_at', last_month_end.isoformat()) \
            .execute()
        last_month_count = last_month_response.count if hasattr(last_month_response, 'count') else len(last_month_response.data) if last_month_response.data else 0
        
        # 前月が0の場合はNoneを返す
        if last_month_count == 0:
            return None
        
        # 前月比を計算（小数点第1位まで）
        change = ((current_count - last_month_count) / last_month_count) * 100
        return round(change, 1)

    def _get_average_rating(self, survey_id: int) -> float:
        """平均評点を取得"""
        # 星評価設問のIDを取得
        star_question = self.supabase.table('survey_questions') \
            .select('id') \
            .eq('survey_id', survey_id) \
            .eq('question_type', 'star') \
            .single() \
            .execute()
        
        if not star_question.data:
            return 0.0
        
        question_id = star_question.data['id']
        
        # 星評価の回答を取得
        answers = self.supabase.table('survey_response_answers') \
            .select('answer') \
            .eq('question_id', question_id) \
            .not_.is_('answer', 'null') \
            .execute()
        
        if not answers.data:
            return 0.0
        
        # 平均を計算
        ratings = []
        for answer in answers.data:
            try:
                rating = int(answer['answer'])
                if 1 <= rating <= 5:
                    ratings.append(rating)
            except (ValueError, TypeError):
                continue
        
        if not ratings:
            return 0.0
        
        return sum(ratings) / len(ratings)

    def get_recent_activities(self, user_id: str) -> Dict[str, Any]:
        """最近のアクティビティを取得"""
        try:
            # 最新バージョンのアンケートを取得
            latest_survey = self.supabase.table('surveys') \
                .select('id') \
                .eq('user_id', user_id) \
                .order('version', desc=True) \
                .limit(1) \
                .execute()
            
            if not latest_survey.data:
                return {'recent_activities': []}
            
            survey_id = latest_survey.data[0]['id']
            
            # 最新3件の回答を取得
            responses = self.supabase.table('survey_responses') \
                .select('id, submitted_at') \
                .eq('survey_id', survey_id) \
                .order('submitted_at', desc=True) \
                .limit(3) \
                .execute()
            
            if not responses.data:
                return {'recent_activities': []}
            
            recent_activities = []
            for response in responses.data:
                # 星評価と名前を取得
                rating = self._get_response_rating(response['id'], survey_id)
                name = self._get_response_name(response['id'], survey_id)
                
                # 相対時間を計算
                relative_time = self._calculate_relative_time(response['submitted_at'])
                
                recent_activities.append({
                    'response_id': response['id'],
                    'submitted_at': response['submitted_at'],
                    'rating': rating,
                    'name': name,
                    'relative_time': relative_time
                })
            
            return {'recent_activities': recent_activities}
            
        except Exception as e:
            current_app.logger.error(f"Error getting recent activities: {e}")
            raise

    def _get_response_rating(self, response_id: int, survey_id: int) -> int:
        """回答の星評価を取得"""
        try:
            # 星評価設問のIDを取得
            star_question = self.supabase.table('survey_questions') \
                .select('id') \
                .eq('survey_id', survey_id) \
                .eq('question_type', 'star') \
                .execute()
            
            if not star_question.data:
                return None
            
            star_question_ids = [q['id'] for q in star_question.data]
            
            # 星評価の回答を取得
            answers = self.supabase.table('survey_response_answers') \
                .select('answer, question_id') \
                .eq('response_id', response_id) \
                .in_('question_id', star_question_ids) \
                .execute()
            
            if not answers.data:
                return None
            
            for answer in answers.data:
                try:
                    rating = int(answer['answer'])
                    if 1 <= rating <= 5:
                        return rating
                except (ValueError, TypeError):
                    continue
            
            return None
        except Exception as e:
            current_app.logger.error(f"Error getting response rating: {e}")
            return None

    def _get_response_name(self, response_id: int, survey_id: int) -> str:
        """回答の名前を取得"""
        try:
            # 名前設問のIDを取得
            name_question = self.supabase.table('survey_questions') \
                .select('id') \
                .eq('survey_id', survey_id) \
                .eq('question_type', 'name') \
                .execute()
            
            if not name_question.data:
                return '匿名'
            
            name_question_ids = [q['id'] for q in name_question.data]
            
            # 名前設問の回答を取得
            answers = self.supabase.table('survey_response_answers') \
                .select('answer') \
                .eq('response_id', response_id) \
                .in_('question_id', name_question_ids) \
                .execute()
            
            if not answers.data:
                return '匿名'
            
            # 最初の回答を取得
            answer_text = answers.data[0]['answer']
            return answer_text if answer_text and answer_text.strip() else '匿名'
            
        except Exception as e:
            current_app.logger.error(f"Error getting response name: {e}")
            return '匿名'

    def _calculate_relative_time(self, submitted_at: str) -> str:
        """相対時間を計算して文字列で返す"""
        try:
            from datetime import timezone, timedelta
            
            # JST (UTC+9)
            jst = timezone(timedelta(hours=9))
            
            # 現在時刻をJSTで取得
            now = datetime.now(jst)
            
            # submitted_atをdatetimeに変換
            if submitted_at.endswith('Z'):
                submitted_time_str = submitted_at.replace('Z', '+00:00')
            else:
                submitted_time_str = submitted_at
                
            submitted_time = datetime.fromisoformat(submitted_time_str)
            
            # タイムゾーンがない場合はUTCと仮定
            if submitted_time.tzinfo is None:
                submitted_time = submitted_time.replace(tzinfo=timezone.utc)
            
            # JSTに変換
            submitted_time_jst = submitted_time.astimezone(jst)
            
            # 差分を計算
            diff = now - submitted_time_jst
            
            hours = diff.total_seconds() / 3600
            days = diff.days
            
            if hours < 24:
                # 1日以内：〇時間前
                return f"{int(hours)}時間前" if hours >= 1 else "1時間前"
            elif days < 7:
                # 1週間以内：〇日前
                return f"{days}日前"
            else:
                # それ以外：日付 yyyy/mm/dd hh:mm
                return submitted_time_jst.strftime('%Y/%m/%d %H:%M')
                
        except Exception as e:
            current_app.logger.error(f"Error calculating relative time: {e}")
            return submitted_at

