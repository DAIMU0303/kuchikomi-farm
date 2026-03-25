from flask import jsonify, request, current_app
from . import survey_results_bp
from services.survey_service import SurveyService
from auth.views import get_current_user


@survey_results_bp.route('/', methods=['GET'])
def survey_results_index():
    """アンケート結果一覧を取得"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        # クエリパラメータを取得
        survey_id = request.args.get('survey_id', type=int)
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        sort_by = request.args.get('sort_by', 'submitted_at')
        sort_order = request.args.get('sort_order', 'desc')
        
        # フィルタパラメータを取得
        filters = {}
        for key, value in request.args.items():
            if key.startswith('filter_') and value:
                question_type = key.replace('filter_', '')
                # カンマ区切りの値を配列に変換
                if ',' in value:
                    filters[question_type] = [v.strip() for v in value.split(',') if v.strip()]
                else:
                    filters[question_type] = [value.strip()] if value.strip() else []
        
        service = SurveyService()
        
        # survey_idが指定されていない場合はエラー
        if not survey_id:
            return jsonify({'error': 'survey_idパラメータが必要です'}), 400
        
        # 特定のアンケートの結果を取得
        results = service.get_survey_results(
            survey_id, user['id'], page, per_page, sort_by, sort_order, filters
        )
        
        return jsonify({
            'results': results['data'],
            'total_count': results['total_count'],
            'current_page': page,
            'per_page': per_page,
            'total_pages': results['total_pages'],
            'message': 'アンケート結果を取得しました'
        })
    except Exception as e:
        return jsonify({'error': 'アンケート結果の取得に失敗しました'}), 500


@survey_results_bp.route('/surveys', methods=['GET'])
def get_user_surveys_for_results():
    """結果表示用のユーザーアンケート一覧を取得"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        service = SurveyService()
        surveys = service.get_user_surveys_for_results(user['id'])
        
        return jsonify({
            'surveys': surveys,
            'message': 'アンケート一覧を取得しました'
        })
    except Exception as e:
        return jsonify({'error': 'アンケート一覧の取得に失敗しました'}), 500


@survey_results_bp.route('/<int:survey_id>/questions', methods=['GET'])
def get_survey_questions_for_results(survey_id):
    """結果表示用のアンケート設問を取得"""
    try:
        # ユーザー認証
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        service = SurveyService()
        questions = service.get_survey_questions_for_results(survey_id, user['id'])
        
        return jsonify({
            'questions': questions,
            'message': '設問一覧を取得しました'
        })
        
    except Exception as e:
        return jsonify({'error': '設問一覧の取得に失敗しました'}), 500


@survey_results_bp.route('/<int:survey_id>/statistics', methods=['GET'])
def get_survey_statistics(survey_id):
    """アンケートの統計情報を取得"""
    try:
        # ユーザー認証
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        service = SurveyService()
        statistics = service.get_star_rating_statistics(survey_id, user['id'])
        
        return jsonify({
            'statistics': statistics,
            'message': '統計情報を取得しました'
        })
        
    except Exception as e:
        return jsonify({'error': '統計情報の取得に失敗しました'}), 500


@survey_results_bp.route('/<int:survey_id>', methods=['GET'])
def get_survey_results_by_id(survey_id):
    """特定のアンケートの結果を取得"""
    try:
        # ユーザー認証
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        # クエリパラメータを取得
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 20, type=int)
        sort_by = request.args.get('sort_by', 'submitted_at')
        sort_order = request.args.get('sort_order', 'desc')
        
        # フィルタパラメータを取得
        filters = {}
        for key, value in request.args.items():
            if key.startswith('filter_') and value:
                question_type = key[7:]  # 'filter_' を除去
                # カンマ区切りの値を配列に変換
                if ',' in value:
                    filters[question_type] = [v.strip() for v in value.split(',') if v.strip()]
                else:
                    filters[question_type] = [value.strip()] if value.strip() else []
        
        # サービスから結果を取得
        service = SurveyService()
        results = service.get_survey_results(
            survey_id, user['id'], page, per_page, sort_by, sort_order, filters
        )
        
        return jsonify({
            'message': 'アンケート結果を取得しました',
            'results': results['data'],
            'total_count': results['total_count'],
            'total_pages': results['total_pages'],
            'current_page': page,
            'per_page': per_page
        })
        
    except Exception as e:
        return jsonify({'error': 'アンケート結果の取得に失敗しました'}), 500 