from flask import jsonify
from . import errors_bp

@errors_bp.app_errorhandler(404)
def not_found_error(error):
    """404エラーハンドラー"""
    return jsonify({
        'success': False,
        'error': 'リソースが見つかりません',
        'code': 404
    }), 404

@errors_bp.app_errorhandler(500)
def internal_error(error):
    """500エラーハンドラー"""
    return jsonify({
        'success': False,
        'error': 'サーバー内部エラーが発生しました',
        'code': 500
    }), 500

@errors_bp.app_errorhandler(400)
def bad_request_error(error):
    """400エラーハンドラー"""
    return jsonify({
        'success': False,
        'error': 'リクエストが不正です',
        'code': 400
    }), 400

@errors_bp.app_errorhandler(401)
def unauthorized_error(error):
    """401エラーハンドラー"""
    return jsonify({
        'success': False,
        'error': '認証が必要です',
        'code': 401
    }), 401

@errors_bp.app_errorhandler(403)
def forbidden_error(error):
    """403エラーハンドラー"""
    return jsonify({
        'success': False,
        'error': 'アクセスが拒否されました',
        'code': 403
    }), 403 