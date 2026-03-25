// コンポーネントのエクスポート
export { default as Header } from './Header.js';
export { default as Footer } from './Footer.js';
export { default as Button } from './Button.js';
export { default as Input } from './Input.js';
export { default as Modal } from './Modal.js';

// コンポーネントの初期化
document.addEventListener('DOMContentLoaded', function() {
    // ヘッダーとフッターをレンダリング
    if (document.getElementById('header-container')) {
        document.getElementById('header-container').innerHTML = window.headerComponent.render();
    }
    if (document.getElementById('footer-container')) {
        document.getElementById('footer-container').innerHTML = window.footerComponent.render();
    }
});

// グローバル関数のエクスポート
window.showLoginModal = function() {
    window.modalComponent.showLogin();
};

window.hideLoginModal = function() {
    window.modalComponent.hideLogin();
};

window.showRegisterModal = function() {
    window.modalComponent.showRegister();
};

window.hideRegisterModal = function() {
    window.modalComponent.hideRegister();
};

window.handleLogout = async function() {
    const result = await window.authManager.logout();
    if (result.success) {
        window.modalComponent.closeAll();
        window.headerComponent.updateUser(null);
    }
}; 