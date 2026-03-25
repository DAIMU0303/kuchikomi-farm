from flask import jsonify, request, current_app
from . import widgets_bp
from services.widget_service import WidgetService
from auth.views import get_current_user


@widgets_bp.route('/', methods=['GET'])
def get_widget_settings():
    """現在のウィジェット設定を取得"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        service = WidgetService()
        settings = service.get_widget_settings(user['id'])
        
        # textタイプの設問も取得
        text_questions = service.get_text_questions_for_user(user['id'])
        
        response_data = {
            'settings': settings,
            'text_questions': text_questions,
            'message': 'ウィジェット設定を取得しました'
        }
        
        return jsonify(response_data)
    except Exception as e:
        current_app.logger.error(f"Error getting widget settings: {e}")
        return jsonify({'error': 'ウィジェット設定の取得に失敗しました'}), 500


@widgets_bp.route('/text-questions', methods=['GET'])
def get_text_questions():
    """textタイプの設問一覧を取得"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        service = WidgetService()
        questions = service.get_text_questions_for_user(user['id'])
        
        return jsonify({
            'questions': questions,
            'message': '設問一覧を取得しました'
        })
    except Exception as e:
        current_app.logger.error(f"Error getting text questions: {e}")
        return jsonify({'error': '設問一覧の取得に失敗しました'}), 500


@widgets_bp.route('/', methods=['POST'])
def create_widget_settings():
    """新規ウィジェット設定を作成"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        data = request.get_json()
        if not data:
            return jsonify({'error': 'リクエストデータが不正です'}), 400
        
        service = WidgetService()
        
        # ウィジェット設定を作成
        settings = service.create_widget_settings(user['id'], data)
        
        return jsonify({
            'settings': settings,
            'message': 'ウィジェット設定を作成しました'
        }), 201
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        current_app.logger.error(f"Error creating widget settings: {e}")
        return jsonify({'error': 'ウィジェット設定の作成に失敗しました'}), 500


@widgets_bp.route('/', methods=['PUT'])
def update_widget_settings():
    """既存のウィジェット設定を更新"""
    try:
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        data = request.get_json()
        if not data:
            return jsonify({'error': 'リクエストデータが不正です'}), 400
        
        service = WidgetService()
        
        # ウィジェット設定を更新
        settings = service.update_widget_settings(user['id'], data)
        
        return jsonify({
            'settings': settings,
            'message': 'ウィジェット設定を更新しました'
        })
    except ValueError as e:
        return jsonify({'error': str(e)}), 400
    except Exception as e:
        current_app.logger.error(f"Error updating widget settings: {e}")
        return jsonify({'error': 'ウィジェット設定の更新に失敗しました'}), 500 