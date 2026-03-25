// 認証状態管理（APIベース）
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.apiConfig = window.apiConfig;
        this.init();
    }

    // 初期化
    async init() {
        // 認証状態をチェック
        await this.checkAuthStatus();
    }

    // 認証状態をチェック
    async checkAuthStatus() {
        try {
            // JWTトークンを取得
            const token = localStorage.getItem('auth_token');
            
            if (!token) {
                this.currentUser = null;
                this.updateUI();
                return;
            }
            
            const response = await fetch(`${this.apiConfig.baseUrl}${this.apiConfig.endpoints.check}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            const data = await response.json();
            
            if (data.success && data.authenticated) {
                this.currentUser = data.user;
                // ルートアクセス時はログイン画面を表示するため、updateUIは呼ばない
                // 代わりに、ハッシュが指定されている場合のみページ遷移
                this.handleAuthenticatedUser();
            } else {
                // トークンが無効な場合は削除
                localStorage.removeItem('auth_token');
                this.currentUser = null;
                this.updateUI();
            }
        } catch (error) {
            console.error('認証状態チェックエラー:', error);
            // エラー時はトークンを削除
            localStorage.removeItem('auth_token');
            this.currentUser = null;
            this.updateUI();
        }
    }

    // 認証済みユーザーの処理
    handleAuthenticatedUser() {
        const hash = window.location.hash.substring(1);
        if (hash) {
            // ハッシュが指定されている場合は該当ページに遷移
            this.updateUI();
        } else {
            // ハッシュが指定されていない場合はログイン画面を表示
            this.currentUser = null;
            this.updateUI();
        }
    }

    // ログイン
    async login(email, password) {
        try {
            const requestBody = JSON.stringify({ email, password });
            
            const response = await fetch(`${this.apiConfig.baseUrl}${this.apiConfig.endpoints.login}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: requestBody,
                credentials: 'include'
            });

            // レスポンスのJSONを先に読み取る
            const data = await response.json();

            if (data.success) {
                this.currentUser = data.user;
                // JWTトークンを保存
                if (data.token) {
                    localStorage.setItem('auth_token', data.token);
                }
                this.updateUI();
                this.showMessage('ログインに成功しました！', 'success');
                return { success: true, data };
            } else {
                // バックエンドから返されたエラーメッセージを表示
                let errorMessage = data.error || 'ログインに失敗しました。';
                
                // メール確認エラーの場合、より詳細な案内を表示
                if (data.error && data.error.includes('メールアドレスの確認')) {
                    errorMessage = 'メールアドレスの確認が必要です。登録時に送信されたメールを確認して、アカウントを有効化してください。';
                }
                
                this.showMessage(errorMessage, 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            let errorMessage = 'ログインに失敗しました。';
            if (error.name === 'TypeError' && error.message.includes('fetch')) {
                errorMessage = 'ネットワークエラー: バックエンドサーバーに接続できません。サーバーが起動しているか確認してください。';
            } else if (error.name === 'SyntaxError') {
                errorMessage = 'レスポンスの解析に失敗しました。サーバーからの応答が不正です。';
            }
            
            this.showMessage(errorMessage, 'error');
            return { success: false, error: error.message };
        }
    }

    // 新規登録
    async register(email, password) {
        try {
            const response = await fetch(`${this.apiConfig.baseUrl}${this.apiConfig.endpoints.register}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password }),
                credentials: 'include'
            });

            const data = await response.json();

            if (data.success) {
                this.showMessage(data.message, 'success');
                return { success: true, data };
            } else {
                this.showMessage(data.error || 'アカウント作成に失敗しました。', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('登録エラー:', error);
            this.showMessage('アカウント作成に失敗しました。ネットワークエラーを確認してください。', 'error');
            return { success: false, error: error.message };
        }
    }

    // ログアウト
    async logout() {
        try {
            const response = await fetch(`${this.apiConfig.baseUrl}${this.apiConfig.endpoints.logout}`, {
                method: 'POST',
                credentials: 'include'
            });

            const data = await response.json();

            if (data.success) {
                this.currentUser = null;
                // JWTトークンを削除
                localStorage.removeItem('auth_token');
                this.updateUI();
                this.showMessage('ログアウトしました。', 'success');
                return { success: true };
            } else {
                this.showMessage('ログアウトに失敗しました。', 'error');
                return { success: false, error: data.error };
            }
        } catch (error) {
            console.error('ログアウトエラー:', error);
            this.showMessage('ログアウトに失敗しました。', 'error');
            return { success: false, error: error.message };
        }
    }

    // UI更新
    updateUI() {
        const authElements = document.querySelectorAll('[data-auth]');
        const userElements = document.querySelectorAll('[data-user]');
        const guestElements = document.querySelectorAll('[data-guest]');

        if (this.currentUser) {
            // ログイン済みの場合
            authElements.forEach(el => el.style.display = 'none');
            userElements.forEach(el => el.style.display = 'block');
            guestElements.forEach(el => el.style.display = 'none');

            // ユーザー情報を表示
            const userEmailElements = document.querySelectorAll('[data-user-email]');
            userEmailElements.forEach(el => el.textContent = this.currentUser.email);

            // ユーザーIDを表示
            const userIdElements = document.querySelectorAll('[data-user-id]');
            userIdElements.forEach(el => el.textContent = this.currentUser.id);
        } else {
            // 未ログインの場合
            authElements.forEach(el => el.style.display = 'block');
            userElements.forEach(el => el.style.display = 'none');
            guestElements.forEach(el => el.style.display = 'block');
        }
    }

    // メッセージ表示
    showMessage(message, type = 'info') {
        const messageContainer = document.getElementById('message-container');
        if (!messageContainer) {
            return;
        }

        const messageElement = document.createElement('div');
        messageElement.className = `p-4 rounded-md mb-2 shadow-lg transform transition-all duration-300 ease-in-out ${
            type === 'error' ? 'bg-red-50 border border-red-200 text-red-700' :
            type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' :
            'bg-blue-50 border border-blue-200 text-blue-700'
        }`;
        messageElement.textContent = message;

        // 初期状態（上からスライドイン）
        messageElement.style.transform = 'translateY(-100%)';
        messageElement.style.opacity = '0';

        messageContainer.appendChild(messageElement);

        // アニメーション開始
        setTimeout(() => {
            messageElement.style.transform = 'translateY(0)';
            messageElement.style.opacity = '1';
        }, 10);

        // 1.5秒後に自動削除（短縮）
        setTimeout(() => {
            if (messageElement.parentNode) {
                messageElement.style.transform = 'translateY(-100%)';
                messageElement.style.opacity = '0';
                
                // アニメーション完了後に要素を削除
                setTimeout(() => {
                    if (messageElement.parentNode) {
                        messageElement.parentNode.removeChild(messageElement);
                    }
                }, 300);
            }
        }, 5000);
    }

    // 現在のユーザーを取得
    getCurrentUser() {
        return this.currentUser;
    }

    // ログイン状態をチェック
    isLoggedIn() {
        return this.currentUser !== null;
    }
}

// グローバルに認証マネージャーを初期化
window.authManager = new AuthManager(); 