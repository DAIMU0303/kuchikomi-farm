class SidebarComponent {
    constructor() {
        this.currentPage = 'dashboard';
    }

    setCurrentPage(page) {
        this.currentPage = page;
        this.render();
    }

    render() {
        return `
            <div class="h-full bg-white flex flex-col">
                <!-- メニューリスト -->
                <nav class="flex-1 px-4 py-4">
                    <div class="space-y-1">
                        <a href="#" onclick="navigateToPage('dashboard')" 
                           class="flex items-center px-3 h-8 text-sm font-medium rounded-lg transition-colors duration-200 ${this.currentPage === 'dashboard' ? 'bg-green-600 text-white shadow-sm' : 'text-gray-700 hover:bg-green-50 hover:text-green-600'}">
                            <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
                            </svg>
                            <span class="truncate">ホーム</span>
                        </a>
                        
                        <a href="#" onclick="navigateToPage('survey-results')" 
                           class="flex items-center px-3 h-8 text-sm font-medium rounded-lg transition-colors duration-200 ${this.currentPage === 'survey-results' ? 'bg-green-600 text-white shadow-sm' : 'text-gray-700 hover:bg-green-50 hover:text-green-600'}">
                            <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path>
                            </svg>
                            <span class="truncate">レビュー</span>
                        </a>
                        
                        <!-- Eメール・SMS送信（開発中） -->
                        <div class="flex items-center px-3 h-8 text-sm font-medium rounded-lg text-gray-400 cursor-not-allowed">
                            <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path>
                            </svg>
                            <span class="truncate flex-1">Eメール・SMS送信</span>
                            <span class="text-xs text-gray-400 ml-2">開発中</span>
                        </div>
                        
                        <!-- SNS連携（開発中） -->
                        <div class="flex items-center px-3 h-8 text-sm font-medium rounded-lg text-gray-400 cursor-not-allowed">
                            <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                            </svg>
                            <span class="truncate flex-1">SNS連携</span>
                            <span class="text-xs text-gray-400 ml-2">開発中</span>
                        </div>
                        
                        <a href="#" onclick="navigateToPage('surveys')" 
                           class="flex items-center px-3 h-8 text-sm font-medium rounded-lg transition-colors duration-200 ${this.currentPage === 'surveys' ? 'bg-green-600 text-white shadow-sm' : 'text-gray-700 hover:bg-green-50 hover:text-green-600'}">
                            <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path>
                            </svg>
                            <span class="truncate">アンケート管理</span>
                        </a>
                        
                        <a href="#" onclick="navigateToPage('widgets')" 
                           class="flex items-center px-3 h-8 text-sm font-medium rounded-lg transition-colors duration-200 ${this.currentPage === 'widgets' ? 'bg-green-600 text-white shadow-sm' : 'text-gray-700 hover:bg-green-50 hover:text-green-600'}">
                            <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"></path>
                            </svg>
                            <span class="truncate">ウィジェット</span>
                        </a>
                        
                        <!-- アナリティクス（開発中） -->
                        <div class="flex items-center px-3 h-8 text-sm font-medium rounded-lg text-gray-400 cursor-not-allowed">
                            <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                            </svg>
                            <span class="truncate flex-1">アナリティクス</span>
                            <span class="text-xs text-gray-400 ml-2">開発中</span>
                        </div>
                        
                        <!-- インサイト（開発中） -->
                        <div class="flex items-center px-3 h-8 text-sm font-medium rounded-lg text-gray-400 cursor-not-allowed">
                            <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                            </svg>
                            <span class="truncate flex-1">インサイト</span>
                            <span class="text-xs text-gray-400 ml-2">開発中</span>
                        </div>
                        
                    </div>
                </nav>

                <!-- フッターセクション -->
                <div class="p-3 border-t border-green-200">
                    <button onclick="handleLogout()" 
                            class="w-full flex items-center px-3 h-8 text-sm font-medium text-gray-700 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors duration-200">
                        <svg class="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
                        </svg>
                        <span class="truncate">ログアウト</span>
                    </button>
                </div>
            </div>
        `;
    }


}

// グローバルに公開
window.sidebarComponent = new SidebarComponent(); 