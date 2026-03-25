// メインエントリーポイント - Vite用
import './styles/input.css'
import './js/config.js'
import './js/auth.js'
import './components/Header.js'
import './components/Footer.js'
import './components/Button.js'
import './components/Input.js'
import './components/Modal.js'
import './components/Sidebar.js'
import './pages/Dashboard.js'
import './pages/Surveys.js'
import './pages/SurveyResults.js'
import './pages/Widgets.js'
import './components/SurveyForm.js'
import './js/navigation.js'

// SurveyFormのグローバルインスタンスを確実に作成
if (typeof SurveyForm !== 'undefined' && !window.surveyForm) {
    window.surveyForm = new SurveyForm();
}

// ページ読み込み時の初期化
document.addEventListener('DOMContentLoaded', function() {
    // 初期レンダリング
    renderLayout();
    
    // 認証状態チェック後にハッシュが指定されていない場合はログイン画面を表示
    setTimeout(() => {
        if (window.authManager.currentUser) {
            const hash = window.location.hash.substring(1);
            if (!hash) {
                // ハッシュが指定されていない場合はログイン画面のまま
                console.log('No hash specified, staying on login page');
            }
        }
    }, 100);
});

// レイアウトのレンダリング
function renderLayout() {
    const guestLayout = document.querySelector('[data-guest]');
    const userLayout = document.querySelector('[data-user]');
    
    // ヘッダーとフッターをレンダリング
    const headerContainers = document.querySelectorAll('#header-container');
    const footerContainers = document.querySelectorAll('#footer-container');
    
    headerContainers.forEach(container => {
        container.innerHTML = window.headerComponent.render();
    });
    
    footerContainers.forEach(container => {
        container.innerHTML = window.footerComponent.render();
    });
}

// モーダル制御
function showLoginModal() {
    document.getElementById('loginModal').classList.remove('hidden');
}

function hideLoginModal() {
    document.getElementById('loginModal').classList.add('hidden');
}

function showRegisterModal() {
    document.getElementById('registerModal').classList.remove('hidden');
}

function hideRegisterModal() {
    document.getElementById('registerModal').classList.add('hidden');
}

// ログアウト処理
async function handleLogout() {
    const result = await window.authManager.logout();
    if (result.success) {
        hideLoginModal();
        hideRegisterModal();
        // ヘッダーのユーザー情報を更新
        window.headerComponent.updateUser(null);
    }
}

// フォームイベントリスナー
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    const result = await window.authManager.login(email, password);
    
    if (result.success) {
        hideLoginModal();
        document.getElementById('loginForm').reset();
        
        // ヘッダーのユーザー情報を更新
        window.headerComponent.updateUser(window.authManager.getCurrentUser());
        // ホーム画面に遷移
        window.navigationManager.navigateToPage('dashboard');
    }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (password !== confirmPassword) {
        window.authManager.showMessage('パスワードが一致しません。', 'error');
        return;
    }
    
    const result = await window.authManager.register(email, password);
    if (result.success) {
        hideRegisterModal();
        document.getElementById('registerForm').reset();
    }
});

// モーダル外クリックで閉じる
document.getElementById('loginModal').addEventListener('click', (e) => {
    if (e.target.id === 'loginModal') {
        hideLoginModal();
    }
});

document.getElementById('registerModal').addEventListener('click', (e) => {
    if (e.target.id === 'registerModal') {
        hideRegisterModal();
    }
});

// 認証状態が変更されたときにUIを更新
const originalUpdateUI = window.authManager.updateUI;
window.authManager.updateUI = function() {
    originalUpdateUI.call(this);
    
    // レイアウトを再レンダリング
    renderLayout();
    
    // ヘッダーのユーザー情報を更新
    window.headerComponent.updateUser(this.currentUser);
    
    // ログイン済みユーザーの場合、サイドバーとナビゲーションを初期化
    if (this.currentUser) {
        window.navigationManager.updateUser(this.currentUser);
        window.navigationManager.init();
        
        // ハッシュが指定されている場合のみページ遷移
        const hash = window.location.hash.substring(1);
        if (hash) {
            window.navigationManager.navigateToPage(hash);
        }
        // ハッシュが指定されていない場合は何もしない（ログイン画面のまま）
    }
};

// ハッシュ変更を監視
window.addEventListener('hashchange', function() {
    if (window.authManager.currentUser && window.navigationManager) {
        const hash = window.location.hash.substring(1); // #を除去
        if (hash) {
            window.navigationManager.navigateToPage(hash);
        }
    }
});

// グローバル関数をエクスポート
window.showLoginModal = showLoginModal;
window.hideLoginModal = hideLoginModal;
window.showRegisterModal = showRegisterModal;
window.hideRegisterModal = hideRegisterModal;
window.handleLogout = handleLogout;