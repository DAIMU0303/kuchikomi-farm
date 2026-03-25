from flask import jsonify, current_app
from . import dashboard_bp
from auth.views import get_current_user
from services.dashboard_service import DashboardService


@dashboard_bp.route('/', methods=['GET'])
def dashboard_index():
    """ホーム画面の統計情報を取得"""
    try:
        # ユーザー認証
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        user_id = user['id']
        
        # サービスクラスから統計情報を取得
        service = DashboardService()
        statistics = service.get_dashboard_statistics(user_id)
        
        return jsonify(statistics)
        
    except Exception as e:
        current_app.logger.error(f"Error getting dashboard statistics: {e}")
        return jsonify({'error': '統計情報の取得に失敗しました'}), 500


@dashboard_bp.route('/recent-activities', methods=['GET'])
def recent_activities():
    """最近のアクティビティを取得"""
    try:
        # ユーザー認証
        user = get_current_user()
        if not user:
            return jsonify({'error': '認証が必要です'}), 401
        
        user_id = user['id']
        
        # サービスクラスから最近のアクティビティを取得
        service = DashboardService()
        activities = service.get_recent_activities(user_id)
        
        return jsonify(activities)
        
    except Exception as e:
        current_app.logger.error(f"Error getting recent activities: {e}")
        return jsonify({'error': '最近のアクティビティの取得に失敗しました'}), 500 