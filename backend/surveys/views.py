from flask import jsonify, request, current_app
from . import surveys_bp
from services.survey_service import SurveyService
from auth.views import get_current_user
from public_surveys.utils import encrypt_user_id


@surveys_bp.route('/', methods=['GET'])
def get_surveys():
    """ユーザーのアンケート一覧を取得"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        service = SurveyService()
        surveys = service.get_user_surveys(user['id'])
        
        return jsonify({
            'surveys': surveys,
            'message': 'アンケート一覧を取得しました'
        })
    except Exception as e:
        current_app.logger.error(f"Error getting surveys: {e}")
        return jsonify({'error': 'アンケート一覧の取得に失敗しました'}), 500


@surveys_bp.route('/<int:survey_id>', methods=['GET'])
def get_survey(survey_id):
    """アンケート詳細を取得"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        service = SurveyService()
        survey = service.get_survey_with_questions(survey_id, user['id'])
        
        if not survey:
            return jsonify({'error': 'アンケートが見つかりません'}), 404
        
        return jsonify({
            'survey': survey,
            'message': 'アンケート詳細を取得しました'
        })
    except Exception as e:
        current_app.logger.error(f"Error getting survey: {e}")
        return jsonify({'error': 'アンケート詳細の取得に失敗しました'}), 500


@surveys_bp.route('/', methods=['POST'])
def create_survey():
    """新規アンケートを作成"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        data = request.get_json()
        if not data:
            return jsonify({'error': 'リクエストデータが不正です'}), 400
        
        service = SurveyService()
        
        # バリデーション
        errors = service.validate_survey_data(data)
        if errors:
            return jsonify({
                'error': 'バリデーションエラー',
                'errors': errors
            }), 400
        
        # アンケート作成
        survey = service.create_survey(user['id'], data)
        
        return jsonify({
            'survey': survey,
            'message': 'アンケートを作成しました'
        }), 201
    except Exception as e:
        current_app.logger.error(f"Error creating survey: {e}")
        return jsonify({'error': 'アンケートの作成に失敗しました'}), 500


@surveys_bp.route('/question-types', methods=['GET'])
def get_question_types():
    """設問タイプの選択肢を取得"""
    try:
        service = SurveyService()
        question_types = service.get_question_type_options()
        
        return jsonify({
            'question_types': question_types,
            'message': '設問タイプを取得しました'
        })
    except Exception as e:
        current_app.logger.error(f"Error getting question types: {e}")
        return jsonify({'error': '設問タイプの取得に失敗しました'}), 500


@surveys_bp.route('/public-url', methods=['GET'])
def get_public_url():
    """公開アンケートURLを生成"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        # ユーザーIDを暗号化
        encrypted_user_id = encrypt_user_id(user['id'])
        
        # 公開URLを生成
        base_url = request.host_url.rstrip('/')
        public_url = f"{base_url}/public/survey/{encrypted_user_id}"
        
        return jsonify({
            'public_url': public_url,
            'encrypted_user_id': encrypted_user_id,
            'message': '公開URLを生成しました'
        })
    except Exception as e:
        current_app.logger.error(f"Error generating public URL: {e}")
        return jsonify({'error': '公開URLの生成に失敗しました'}), 500 