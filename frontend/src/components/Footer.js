// フッターコンポーネント
class Footer {
    constructor() {
        this.currentYear = new Date().getFullYear();
    }

    // フッターをレンダリング
    render() {
        return `
            <footer class="bg-green-50 border-t border-green-100 mt-auto h-16 flex items-center">
                <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                    <div class="text-center">
                        <p class="text-sm text-gray-600 mb-1">
                            © ${this.currentYear} クチコミファーム. All rights reserved.
                        </p>
                        <div class="space-x-4 text-sm">
                            <a href="#" class="text-green-600 hover:text-green-800 transition-colors">プライバシーポリシー</a>
                            <a href="#" class="text-green-600 hover:text-green-800 transition-colors">利用規約</a>
                            <a href="#" class="text-green-600 hover:text-green-800 transition-colors">お問い合わせ</a>
                        </div>
                    </div>
                </div>
            </footer>
        `;
    }
}

// グローバルにフッターコンポーネントを初期化
window.footerComponent = new Footer(); 