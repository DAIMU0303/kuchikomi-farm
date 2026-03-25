"""
アンケート関連のビジネスロジック
"""
from typing import List, Dict, Any, Optional
from flask import current_app, request
from utils.supabase_client import get_supabase_client
from models.question_types import FIXED_QUESTION_TYPES, CUSTOM_QUESTION_TYPES, ALL_QUESTION_TYPES


class SurveyService:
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

    def get_user_surveys(self, user_id: str) -> List[Dict[str, Any]]:
        """ユーザーのアンケート一覧を取得"""
        try:
            response = self.supabase.table('surveys') \
                .select('*') \
                .eq('user_id', user_id) \
                .order('created_at', desc=True) \
                .execute()
            
            return response.data if response.data else []
        except Exception as e:
            current_app.logger.error(f"Error getting user surveys: {e}")
            raise

    def get_survey_with_questions(self, survey_id: int, user_id: str) -> Optional[Dict[str, Any]]:
        """アンケートと設問を一緒に取得"""
        try:
            # アンケート基本情報を取得
            survey_response = self.supabase.table('surveys') \
                .select('*') \
                .eq('id', survey_id) \
                .eq('user_id', user_id) \
                .single() \
                .execute()
            
            if not survey_response.data:
                return None
            
            survey = survey_response.data
            
            # 設問を取得
            questions_response = self.supabase.table('survey_questions') \
                .select('*') \
                .eq('survey_id', survey_id) \
                .order('order') \
                .execute()
            
            survey['questions'] = questions_response.data if questions_response.data else []
            
            return survey
        except Exception as e:
            current_app.logger.error(f"Error getting survey with questions: {e}")
            raise

    def create_survey(self, user_id: str, survey_data: Dict[str, Any]) -> Dict[str, Any]:
        """新規アンケートを作成"""
        try:
            # ユーザーの最新バージョンを取得
            latest_version = 0
            existing_surveys = self.get_user_surveys(user_id)
            if existing_surveys:
                latest_version = max(s['version'] for s in existing_surveys)
            
            # 新しいバージョン番号
            new_version = latest_version + 1
            
            # アンケート基本情報を作成
            survey_insert_data = {
                'user_id': user_id,
                'version': new_version,
                'store_name': survey_data['store_name'],
                'title': survey_data['title'],
                'top_image_url': survey_data.get('top_image_url'),
                'top_message': survey_data.get('top_message'),
                'complete_message': survey_data.get('complete_message'),
                'gbp_link_1': survey_data.get('gbp_link_1'),
                'gbp_link_2': survey_data.get('gbp_link_2')
            }
            
            survey_response = self.supabase.table('surveys') \
                .insert(survey_insert_data) \
                .execute()
            
            if not survey_response.data:
                raise Exception("Failed to create survey")
            
            survey = survey_response.data[0]
            survey_id = survey['id']
            
            # 設問を作成
            questions = survey_data.get('questions', [])
            if questions:
                self._create_questions(survey_id, questions)
            
            return survey
        except Exception as e:
            current_app.logger.error(f"Error creating survey: {e}")
            raise

    def _create_questions(self, survey_id: int, questions: List[Dict[str, Any]]):
        """設問を作成"""
        try:
            # 固定設問の順序を定義
            fixed_order = ['name', 'gender', 'age', 'recommend', 'star', 'email']
            
            # 固定設問を順序通りに並べる
            fixed_questions = []
            for question_type in fixed_order:
                question = next((q for q in questions if q['question_type'] == question_type), None)
                if question:
                    fixed_questions.append(question)
            
            # カスタム設問を取得
            custom_questions = [q for q in questions if q['question_type'] not in fixed_order]
            
            # 固定設問 + カスタム設問の順序で保存
            all_questions = fixed_questions + custom_questions
            
            for i, question in enumerate(all_questions):
                question_data = {
                    'survey_id': survey_id,
                    'question_type': question['question_type'],
                    'label': question['label'],
                    'options': question.get('options'),
                    'is_required': question.get('is_required', False),
                    'order': i + 1
                }
                
                self.supabase.table('survey_questions') \
                    .insert(question_data) \
                    .execute()
        except Exception as e:
            current_app.logger.error(f"Error creating questions: {e}")
            raise

    def _copy_questions(self, new_survey_id: int, questions: List[Dict[str, Any]]):
        """設問をコピー"""
        try:
            # 固定設問の順序を定義
            fixed_order = ['name', 'gender', 'age', 'recommend', 'star', 'email']
            
            # 固定設問を順序通りに並べる
            fixed_questions = []
            for question_type in fixed_order:
                question = next((q for q in questions if q['question_type'] == question_type), None)
                if question:
                    fixed_questions.append(question)
            
            # カスタム設問を取得
            custom_questions = [q for q in questions if q['question_type'] not in fixed_order]
            
            # 固定設問 + カスタム設問の順序で保存
            all_questions = fixed_questions + custom_questions
            
            for i, question in enumerate(all_questions):
                question_data = {
                    'survey_id': new_survey_id,
                    'question_type': question['question_type'],
                    'label': question['label'],
                    'options': question.get('options'),
                    'is_required': question.get('is_required', False),
                    'order': i + 1
                }
                
                self.supabase.table('survey_questions') \
                    .insert(question_data) \
                    .execute()
        except Exception as e:
            current_app.logger.error(f"Error copying questions: {e}")
            raise

    def validate_survey_data(self, survey_data: Dict[str, Any]) -> List[str]:
        """アンケートデータのバリデーション"""
        errors = []
        
        # 必須フィールドのチェック
        if not survey_data.get('store_name'):
            errors.append('店舗名は必須です')
        
        if not survey_data.get('title'):
            errors.append('アンケートタイトルは必須です')
        
        # 設問のバリデーション
        questions = survey_data.get('questions', [])
        if not questions:
            errors.append('少なくとも1つの設問が必要です')
        
        for i, question in enumerate(questions):
            if not question.get('label'):
                errors.append(f'設問{i+1}のラベルは必須です')
            
            if not question.get('question_type'):
                errors.append(f'設問{i+1}のタイプは必須です')
            
            # カスタム設問のオプション確認
            if question.get('question_type') in ['radio', 'select', 'checkbox']:
                options = question.get('options', [])
                if not options:
                    errors.append(f'設問{i+1}の選択肢は必須です')
        
        return errors

    def get_question_type_options(self) -> Dict[str, Any]:
        """設問タイプの選択肢を取得"""
        return {
            'fixed_types': FIXED_QUESTION_TYPES,
            'custom_types': CUSTOM_QUESTION_TYPES,
            'all_types': ALL_QUESTION_TYPES
        }

    def get_user_surveys_for_results(self, user_id: str) -> List[Dict[str, Any]]:
        """結果表示用のユーザーアンケート一覧を取得"""
        try:
            response = self.supabase.table('surveys') \
                .select('id,version,store_name,title,created_at') \
                .eq('user_id', user_id) \
                .order('version', desc=True) \
                .execute()
            
            return response.data if response.data else []
        except Exception as e:
            current_app.logger.error(f"Error getting user surveys for results: {e}")
            raise

    def get_survey_questions_for_results(self, survey_id: int, user_id: str) -> List[Dict[str, Any]]:
        """結果表示用のアンケート設問を取得"""
        try:
            # ユーザーがアンケートにアクセスできるかチェック
            survey = self.supabase.table('surveys') \
                .select('id') \
                .eq('id', survey_id) \
                .eq('user_id', user_id) \
                .single() \
                .execute()
            
            if not survey.data:
                return []
            
            # 設問を取得
            questions_response = self.supabase.table('survey_questions') \
                .select('id,question_type,label,options,order') \
                .eq('survey_id', survey_id) \
                .order('order') \
                .execute()
            
            return questions_response.data if questions_response.data else []
        except Exception as e:
            current_app.logger.error(f"Error getting survey questions for results: {e}")
            return []

    def get_survey_results(self, survey_id: int, user_id: str, page: int = 1, per_page: int = 20,
                          sort_by: str = 'submitted_at', sort_order: str = 'desc',
                          filters: Dict[str, List[str]] = None) -> Dict[str, Any]:
        """特定のアンケートの結果を取得"""
        try:
            # ユーザーがそのアンケートにアクセス可能かチェック
            survey_check = self.supabase.table('surveys') \
                .select('id') \
                .eq('id', survey_id) \
                .eq('user_id', user_id) \
                .single() \
                .execute()
            
            if not survey_check.data:
                raise Exception("Survey not found or access denied")
            
            # フィルタ条件を適用して回答IDを取得
            filtered_response_ids = None
            if filters:
                filtered_response_ids = self._get_filtered_response_ids(survey_id, filters)
                if not filtered_response_ids:
                    # フィルタ条件を満たす回答がない場合
                    return {'data': [], 'total_count': 0, 'total_pages': 0}
            
            # 基本クエリを構築
            query = self.supabase.table('survey_responses') \
                .select('id,submitted_at') \
                .eq('survey_id', survey_id)
            
            # フィルタ条件を適用
            if filtered_response_ids:
                query = query.in_('id', filtered_response_ids)
            
            # ソート条件を適用
            if sort_by == 'submitted_at':
                query = query.order('submitted_at', desc=(sort_order == 'desc'))
            elif sort_by == 'star':
                # 星評価でソートする場合は、星評価の回答を含む回答のみを取得
                star_response_ids = self._get_responses_with_star_rating(survey_id)
                if star_response_ids:
                    if filtered_response_ids:
                        # フィルタ条件と星評価条件の両方を満たす
                        star_filtered_ids = list(set(filtered_response_ids) & set(star_response_ids))
                        if not star_filtered_ids:
                            return {'data': [], 'total_count': 0, 'total_pages': 0}
                        query = query.in_('id', star_filtered_ids)
                    else:
                        query = query.in_('id', star_response_ids)
                else:
                    return {'data': [], 'total_count': 0, 'total_pages': 0}
            
            # 総件数を取得
            total_count = len(query.execute().data)
            
            # ページネーションを適用
            offset = (page - 1) * per_page
            query = query.range(offset, offset + per_page - 1)
            
            responses = query.execute().data
            
            # 各回答の詳細を取得
            results = []
            for response in responses:
                response_data = self._get_response_details(response['id'])
                results.append(response_data)
            
            # 星評価でソートする場合は、星評価でソート
            if sort_by == 'star':
                results = self._sort_by_star_rating(results, sort_order)
            
            total_pages = (total_count + per_page - 1) // per_page
            
            return {
                'data': results,
                'total_count': total_count,
                'total_pages': total_pages
            }
            
        except Exception as e:
            current_app.logger.error(f"Error getting survey results: {e}")
            raise

    def _get_filtered_response_ids(self, survey_id: int, filters: Dict[str, List[str]]) -> List[int]:
        """フィルタ条件を適用して回答IDを取得"""
        try:
            # 各フィルタ条件で回答IDを取得
            response_id_sets = []
            
            for question_type, values in filters.items():
                if not values or len(values) == 0:
                    continue
                
                if question_type in ['name', 'text']:
                    # 名前とテキストは部分一致検索
                    for value in values:
                        if value and value.strip():
                            response_ids = self._get_responses_by_text_filter(survey_id, question_type, value.strip())
                            if response_ids:
                                response_id_sets.append(set(response_ids))
                else:
                    # その他の設問は選択肢でフィルタ
                    for value in values:
                        if value:
                            response_ids = self._get_responses_by_question_filter(survey_id, question_type, value)
                            if response_ids:
                                response_id_sets.append(set(response_ids))
            
            if not response_id_sets:
                return []
            
            # 全ての条件を満たす回答ID（AND条件）
            result_ids = response_id_sets[0]
            for response_ids in response_id_sets[1:]:
                result_ids = result_ids.intersection(response_ids)
            
            return list(result_ids)
            
        except Exception as e:
            current_app.logger.error(f"Error getting filtered response IDs: {e}")
            return []

    def _get_responses_by_name_filter(self, survey_id: int, name_filter: str) -> List[int]:
        """名前フィルタで回答IDを取得"""
        try:
            # 名前設問のIDを取得
            name_question = self.supabase.table('survey_questions') \
                .select('id') \
                .eq('survey_id', survey_id) \
                .eq('question_type', 'name') \
                .single() \
                .execute()
            
            if not name_question.data:
                return []
            
            question_id = name_question.data['id']
            
            # 名前にフィルタ文字列が含まれる回答を取得
            answers = self.supabase.table('survey_response_answers') \
                .select('response_id') \
                .eq('question_id', question_id) \
                .ilike('answer', f'%{name_filter}%') \
                .execute()
            
            return [answer['response_id'] for answer in answers.data] if answers.data else []
        except Exception as e:
            current_app.logger.error(f"Error getting responses by name filter: {e}")
            return []

    def _get_responses_by_text_filter(self, survey_id: int, question_type: str, text_filter: str) -> List[int]:
        """テキストフィルタで回答IDを取得（名前とテキスト設問用）"""
        try:
            # テキスト設問のIDを取得
            text_question = self.supabase.table('survey_questions') \
                .select('id') \
                .eq('survey_id', survey_id) \
                .eq('question_type', question_type) \
                .single() \
                .execute()
            
            if not text_question.data:
                return []
            
            question_id = text_question.data['id']
            
            # テキストにフィルタ文字列が含まれる回答を取得
            answers = self.supabase.table('survey_response_answers') \
                .select('response_id') \
                .eq('question_id', question_id) \
                .ilike('answer', f'%{text_filter}%') \
                .execute()
            
            return [answer['response_id'] for answer in answers.data] if answers.data else []
        except Exception as e:
            current_app.logger.error(f"Error getting responses by text filter: {e}")
            return []

    def _get_responses_by_question_filter(self, survey_id: int, question_type: str, value: str) -> List[int]:
        """設問フィルタで回答IDを取得"""
        try:
            # 設問のIDを取得
            question = self.supabase.table('survey_questions') \
                .select('id') \
                .eq('survey_id', survey_id) \
                .eq('question_type', question_type) \
                .single() \
                .execute()
            
            if not question.data:
                return []
            
            question_id = question.data['id']
            
            # おすすめ設問の場合は特別な処理
            if question_type == 'recommend':
                if value == 'おすすめ':
                    # 「おすすめ」の場合は完全一致のみ
                    answers = self.supabase.table('survey_response_answers') \
                        .select('response_id') \
                        .eq('question_id', question_id) \
                        .eq('answer', value) \
                        .execute()
                elif value == 'おすすめしない':
                    # 「おすすめしない」の場合は完全一致または「おすすめしない (理由: ...)」のパターン
                    answers = self.supabase.table('survey_response_answers') \
                        .select('response_id') \
                        .eq('question_id', question_id) \
                        .or_(f'answer.eq.{value},answer.like.{value} (理由:%') \
                        .execute()
            else:
                # その他の設問は完全一致検索
                answers = self.supabase.table('survey_response_answers') \
                    .select('response_id') \
                    .eq('question_id', question_id) \
                    .eq('answer', value) \
                    .execute()
            
            return [answer['response_id'] for answer in answers.data] if answers.data else []
        except Exception as e:
            current_app.logger.error(f"Error getting responses by question filter: {e}")
            return []

    def _get_responses_with_star_rating(self, survey_id: int) -> List[int]:
        """星評価がある回答IDを取得"""
        try:
            # 星評価設問のIDを取得
            star_question = self.supabase.table('survey_questions') \
                .select('id') \
                .eq('survey_id', survey_id) \
                .eq('question_type', 'star') \
                .single() \
                .execute()
            
            if not star_question.data:
                return []
            
            question_id = star_question.data['id']
            
            # 星評価がある回答IDを取得
            answers = self.supabase.table('survey_response_answers') \
                .select('response_id') \
                .eq('question_id', question_id) \
                .not_.is_('answer', 'null') \
                .execute()
            
            return [answer['response_id'] for answer in answers.data] if answers.data else []
        except Exception as e:
            current_app.logger.error(f"Error getting responses with star rating: {e}")
            return []

    def _get_response_details(self, response_id: int) -> Dict[str, Any]:
        """回答の詳細を取得"""
        try:
            # 回答基本情報を取得
            response = self.supabase.table('survey_responses') \
                .select('*') \
                .eq('id', response_id) \
                .single() \
                .execute()
            
            if not response.data:
                return {}
            
            # 回答内容を取得
            answers = self.supabase.table('survey_response_answers') \
                .select('question_id,answer') \
                .eq('response_id', response_id) \
                .execute()
            
            # 設問情報を取得
            question_ids = [answer['question_id'] for answer in answers.data] if answers.data else []
            questions = {}
            if question_ids:
                questions_response = self.supabase.table('survey_questions') \
                    .select('id,question_type,label,options') \
                    .in_('id', question_ids) \
                    .execute()
                
                if questions_response.data:
                    questions = {q['id']: q for q in questions_response.data}
            
            # 回答データを構築
            response_data = {
                'response_id': response_id,
                'submitted_at': response.data['submitted_at'],
                'answers': []
            }
            
            for answer in answers.data if answers.data else []:
                question = questions.get(answer['question_id'], {})
                response_data['answers'].append({
                    'question_type': question.get('question_type', ''),
                    'label': question.get('label', ''),
                    'answer': answer['answer'],
                    'options': question.get('options')
                })
            
            return response_data
            
        except Exception as e:
            current_app.logger.error(f"Error getting response details: {e}")
            return {}

    def get_star_rating_statistics(self, survey_id: int, user_id: str) -> Dict[str, Any]:
        """星評価の統計情報を取得"""
        try:
            # ユーザーがそのアンケートにアクセス可能かチェック
            survey_check = self.supabase.table('surveys') \
                .select('id') \
                .eq('id', survey_id) \
                .eq('user_id', user_id) \
                .single() \
                .execute()
            
            if not survey_check.data:
                raise Exception("Survey not found or access denied")
            
            # 星評価設問のIDを取得
            star_question = self.supabase.table('survey_questions') \
                .select('id') \
                .eq('survey_id', survey_id) \
                .eq('question_type', 'star') \
                .single() \
                .execute()
            
            if not star_question.data:
                # 星評価設問がない場合
                return {
                    'total_count': 0,
                    'average_rating': 0,
                    'rating_distribution': {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
                }
            
            question_id = star_question.data['id']
            
            # 星評価の回答を取得
            answers = self.supabase.table('survey_response_answers') \
                .select('answer') \
                .eq('question_id', question_id) \
                .not_.is_('answer', 'null') \
                .execute()
            
            if not answers.data:
                return {
                    'total_count': 0,
                    'average_rating': 0,
                    'rating_distribution': {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
                }
            
            # 統計を計算
            ratings = []
            distribution = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}
            
            for answer in answers.data:
                try:
                    rating = int(answer['answer'])
                    if 1 <= rating <= 5:
                        ratings.append(rating)
                        distribution[rating] += 1
                except (ValueError, TypeError):
                    continue
            
            total_count = len(ratings)
            average_rating = sum(ratings) / total_count if total_count > 0 else 0
            
            return {
                'total_count': total_count,
                'average_rating': round(average_rating, 2),
                'rating_distribution': distribution
            }
            
        except Exception as e:
            current_app.logger.error(f"Error getting star rating statistics: {e}")
            raise

    def _sort_by_star_rating(self, results: List[Dict[str, Any]], sort_order: str) -> List[Dict[str, Any]]:
        """星評価でソート"""
        def get_star_rating(response):
            for answer in response.get('answers', []):
                if answer['question_type'] == 'star':
                    try:
                        return int(answer['answer'])
                    except (ValueError, TypeError):
                        return 0
            return 0
        
        reverse = sort_order == 'desc'
        return sorted(results, key=get_star_rating, reverse=reverse) 