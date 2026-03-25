// モーダルコンポーネント
class Modal {
    constructor() {
        this.activeModals = new Set();
    }

    // モーダルをレンダリング
    render({
        id = '',
        title = '',
        content = '',
        showCloseButton = true,
        onClose = null,
        size = 'md', // sm, md, lg, xl
        className = ''
    }) {
        const sizeClasses = {
            sm: 'max-w-sm',
            md: 'max-w-md',
            lg: 'max-w-lg',
            xl: 'max-w-xl'
        };

        const modalSize = sizeClasses[size] || sizeClasses.md;
        
        return `
            <div id="${id}" class="fixed inset-0 bg-gray-600 bg-opacity-50 hidden z-50 ${className}">
                <div class="flex items-center justify-center min-h-screen p-4">
                    <div class="bg-white rounded-lg shadow-xl ${modalSize} w-full p-6">
                        <div class="flex justify-between items-center mb-6">
                            <h3 class="text-2xl font-bold text-gray-900">${title}</h3>
                            ${showCloseButton ? `
                                <button onclick="window.modalComponent.close('${id}')" class="text-gray-400 hover:text-gray-600 transition-colors">
                                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                                    </svg>
                                </button>
                            ` : ''}
                        </div>
                        <div class="modal-content">
                            ${content}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // モーダルを表示
    show(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.remove('hidden');
            this.activeModals.add(id);
            
            // モーダル外クリックで閉じる
            modal.addEventListener('click', (e) => {
                if (e.target.id === id) {
                    this.close(id);
                }
            });
        }
    }

    // モーダルを閉じる
    close(id) {
        const modal = document.getElementById(id);
        if (modal) {
            modal.classList.add('hidden');
            this.activeModals.delete(id);
        }
    }

    // すべてのモーダルを閉じる
    closeAll() {
        this.activeModals.forEach(id => {
            this.close(id);
        });
    }

    // ログインモーダルを表示
    showLogin() {
        this.show('loginModal');
    }

    // 新規登録モーダルを表示
    showRegister() {
        this.show('registerModal');
    }

    // ログインモーダルを閉じる
    hideLogin() {
        this.close('loginModal');
    }

    // 新規登録モーダルを閉じる
    hideRegister() {
        this.close('registerModal');
    }
}

// グローバルにモーダルコンポーネントを初期化
window.modalComponent = new Modal(); 