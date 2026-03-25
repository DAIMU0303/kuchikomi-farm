// ヘッダーコンポーネント
class Header {
    constructor() {
        this.currentUser = null;
    }

    // ヘッダーをレンダリング
    render() {
        return `
            <header class="bg-white shadow-sm border-b border-green-100">
                <!-- 未ログインユーザー向けヘッダー（中央寄せ） -->
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" data-guest>
                    <div class="flex justify-between h-16">
                        <div class="flex items-center">
                            <a href="#" class="flex items-center">
                                <img src="./assets/kuchifam-logo.png" alt="クチコミファーム" class="h-8 w-auto">
                            </a>
                        </div>
                        <div class="flex items-center space-x-4">
                            <button onclick="showLoginModal()" 
                                    class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">
                                ログイン
                            </button>
                            <button onclick="showRegisterModal()" 
                                    class="ml-2 bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">
                                新規登録
                            </button>
                        </div>
                    </div>
                </div>
                
                <!-- ログイン済みユーザー向けヘッダー（画面端寄せ） -->
                <div class="px-4" data-user style="display: none;">
                    <div class="flex justify-between h-16">
                        <div class="flex items-center">
                            <a href="#" class="flex items-center">
                                <img src="./assets/kuchifam-logo.png" alt="クチコミファーム" class="h-8 w-auto">
                            </a>
                        </div>
                        <div class="flex items-center space-x-4">
                            <span class="text-gray-700" data-user-email></span>
                            <button onclick="handleLogout()" 
                                    class="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors">
                                ログアウト
                            </button>
                        </div>
                    </div>
                </div>
            </header>
        `;
    }

    // ユーザー情報を更新
    updateUser(user) {
        this.currentUser = user;
        this.updateUI();
    }

    // UI更新
    updateUI() {
        const userElements = document.querySelectorAll('[data-user]');
        const guestElements = document.querySelectorAll('[data-guest]');

        if (this.currentUser) {
            // ログイン済みの場合
            userElements.forEach(el => el.style.display = 'block');
            guestElements.forEach(el => el.style.display = 'none');

            // ユーザー情報を表示
            const userEmailElements = document.querySelectorAll('[data-user-email]');
            userEmailElements.forEach(el => el.textContent = this.currentUser.email);
        } else {
            // 未ログインの場合
            userElements.forEach(el => el.style.display = 'none');
            guestElements.forEach(el => el.style.display = 'block');
        }
    }
}

// グローバルにヘッダーコンポーネントを初期化
window.headerComponent = new Header(); 