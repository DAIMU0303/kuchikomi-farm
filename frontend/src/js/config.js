// API設定 - Cloudflare Pages + Render環境に対応
const isProduction = window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';
const API_BASE_URL = isProduction 
    ? 'https://kuchifam-test.onrender.com/api'  // RenderのバックエンドURL
    : 'http://localhost:5000/api';

// API設定をエクスポート
window.apiConfig = {
    baseUrl: API_BASE_URL,
    endpoints: {
        login: '/auth/login',
        register: '/auth/register',
        logout: '/auth/logout',
        user: '/auth/user',
        check: '/auth/check'
    }
};

// 認証トークンを取得
function getAuthToken() {
    return localStorage.getItem('auth_token');
}

// 認証トークンを設定
function setAuthToken(token) {
    localStorage.setItem('auth_token', token);
}

// 認証トークンを削除
function removeAuthToken() {
    localStorage.removeItem('auth_token');
}

// 認証状態をチェック
function isAuthenticated() {
    return !!getAuthToken();
}
