import { renderStarDisplay } from '../js/utils/starRating.js';

class DashboardPage {
    constructor() {
        this.user = null;
        this.statistics = {
            total_ugc_count: 0,
            total_ugc_change: null,
            this_month_count: 0,
            this_month_change: null,
            average_rating: 0.0
        };
        this.recentActivities = [];
    }

    setUser(user) {
        this.user = user;
    }

    async init() {
        await Promise.all([
            this.loadStatistics(),
            this.loadRecentActivities()
        ]);
    }

    async loadRecentActivities() {
        try {
            const token = localStorage.getItem('auth_token');
            const response = await fetch(`${window.apiConfig.baseUrl}/dashboard/recent-activities`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                this.recentActivities = data.recent_activities || [];
                this.updateRecentActivitiesDisplay();
            }
        } catch (error) {
            console.error('Error loading recent activities:', error);
        }
    }

    updateRecentActivitiesDisplay() {
        const container = document.querySelector('[data-recent-activities]');
        if (!container) return;

        if (this.recentActivities.length === 0) {
            container.innerHTML = `
                <p class="text-sm text-gray-500 text-center py-4">まだアクティビティがありません</p>
            `;
            return;
        }

        container.innerHTML = this.recentActivities.map(activity => {
            // 星評価を事前に生成
            const starsHtml = activity.rating !== null ? renderStarDisplay(activity.rating, 'w-5 h-5') : '';
            
            return `
            <div class="flex items-center space-x-3 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <!-- チェックマークロゴ -->
                <div class="flex-shrink-0">
                    <div class="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                        <svg class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                        </svg>
                    </div>
                </div>
                
                <!-- コンテンツ -->
                <div class="flex-1 min-w-0">
                    <p class="text-sm font-medium text-gray-700 mb-1">新しいレビューが投稿されました</p>
                    
                    ${activity.rating !== null ? `
                        <div class="flex items-center space-x-2 mb-1">
                            <div class="flex items-center gap-0.5">
                                ${starsHtml}
                            </div>
                            <span class="text-base font-medium text-gray-900">${activity.name}様</span>
                        </div>
                    ` : `
                        <p class="text-base font-medium text-gray-900">${activity.name}様</p>
                    `}
                    
                    <p class="text-xs text-gray-500">${activity.relative_time}</p>
                </div>
            </div>
        `;
        }).join('');
    }

    async loadStatistics() {
        try {
            const token = localStorage.getItem('auth_token');
            const response = await fetch(`${window.apiConfig.baseUrl}/dashboard/`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                credentials: 'include'
            });

            if (response.ok) {
                const data = await response.json();
                this.statistics = data;
                // 統計を更新
                this.updateStatisticsDisplay();
            }
        } catch (error) {
            console.error('Error loading dashboard statistics:', error);
        }
    }

    updateStatisticsDisplay() {
        const elements = {
            total_ugc_count: document.querySelector('[data-total-ugc-count]'),
            total_ugc_change: document.querySelector('[data-total-ugc-change]'),
            this_month_count: document.querySelector('[data-this-month-count]'),
            this_month_change: document.querySelector('[data-this-month-change]'),
            average_rating_display: document.querySelector('[data-average-rating-display]')
        };

        // 総UGC収集数
        if (elements.total_ugc_count) {
            elements.total_ugc_count.textContent = this.statistics.total_ugc_count || 0;
        }

        // 総UGC収集数の前月比
        if (elements.total_ugc_change) {
            if (this.statistics.total_ugc_change !== null) {
                const change = this.statistics.total_ugc_change;
                const isPositive = change >= 0;
                const className = isPositive ? 'text-green-600' : 'text-red-600';
                const icon = isPositive ? '↗' : '↘';
                elements.total_ugc_change.innerHTML = `
                    <span class="text-xs font-medium ${className}">
                        ${icon} ${Math.abs(change).toFixed(1)}%
                    </span>
                `;
            } else {
                elements.total_ugc_change.innerHTML = '';
            }
        }

        // 今月の新規収集
        if (elements.this_month_count) {
            elements.this_month_count.textContent = this.statistics.this_month_count || 0;
        }

        // 今月の新規収集の前月比
        if (elements.this_month_change) {
            if (this.statistics.this_month_change !== null) {
                const change = this.statistics.this_month_change;
                const isPositive = change >= 0;
                const className = isPositive ? 'text-green-600' : 'text-red-600';
                const icon = isPositive ? '↗' : '↘';
                elements.this_month_change.innerHTML = `
                    <span class="text-xs font-medium ${className}">
                        ${icon} ${Math.abs(change).toFixed(1)}%
                    </span>
                `;
            } else {
                elements.this_month_change.innerHTML = '';
            }
        }

        // 平均評点（星評価）
        if (elements.average_rating_display) {
            const avgRating = this.statistics.average_rating || 0.0;
            elements.average_rating_display.innerHTML = `
                <span class="text-3xl font-bold text-gray-900">${avgRating.toFixed(1)}</span>
                <div class="flex items-center gap-0.5 mt-2">
                    ${renderStarDisplay(avgRating, 'w-5 h-5')}
                </div>
            `;
        }
    }

    render() {
        return `
            <div class="max-w-7xl mx-auto px-6 py-8 min-h-[calc(100vh-128px)]">
                <!-- ページヘッダー -->
                <div class="mb-8">
                    <h1 class="text-3xl font-bold text-gray-900 mb-2">ホーム</h1>
                    <p class="text-gray-600">ダッシュボード</p>
                </div>

                <!-- 統計カード（1行目） -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <!-- 総UGC収集数 -->
                    <div class="bg-white rounded-xl shadow-lg p-8 relative">
                        <!-- ロゴ（右上） -->
                        <div class="absolute top-4 right-4">
                            <svg class="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                            </svg>
                        </div>
                        <!-- コンテンツ -->
                        <div>
                            <p class="text-base font-semibold text-gray-700 mb-4">総UGC収集数</p>
                            <p class="text-3xl font-bold text-gray-900" data-total-ugc-count>0</p>
                            <div class="mt-2" data-total-ugc-change></div>
                        </div>
                    </div>

                    <!-- 今月の新規収集 -->
                    <div class="bg-white rounded-xl shadow-lg p-8 relative">
                        <!-- ロゴ（右上） -->
                        <div class="absolute top-4 right-4">
                            <svg class="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
                            </svg>
                        </div>
                        <!-- コンテンツ -->
                        <div>
                            <p class="text-base font-semibold text-gray-700 mb-4">今月の新規収集</p>
                            <p class="text-3xl font-bold text-gray-900" data-this-month-count>0</p>
                            <div class="mt-2" data-this-month-change></div>
                        </div>
                    </div>

                    <!-- 平均評点 -->
                    <div class="bg-white rounded-xl shadow-lg p-8 relative">
                        <!-- ロゴ（右上） -->
                        <div class="absolute top-4 right-4">
                            <svg class="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path>
                            </svg>
                        </div>
                        <!-- コンテンツ -->
                        <div>
                            <p class="text-base font-semibold text-gray-700 mb-4">平均評点</p>
                            <div class="flex flex-col items-start" data-average-rating-display>
                                <span class="text-3xl font-bold text-gray-900">${(this.statistics.average_rating || 0.0).toFixed(1)}</span>
                                <div class="flex items-center gap-0.5 mt-2">
                                    ${renderStarDisplay(this.statistics.average_rating || 0.0, 'w-5 h-5')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- アクティビティ・ニュースカード（2行目） -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <!-- 最近のアクティビティ -->
                    <div class="bg-white rounded-xl shadow-lg p-6" style="min-height: 400px;">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">最近のアクティビティ</h3>
                        <div class="space-y-3 overflow-y-auto max-h-80" data-recent-activities>
                            <!-- データがここに動的に挿入されます -->
                            <p class="text-sm text-gray-500 text-center py-4">読み込み中...</p>
                        </div>
                    </div>

                    <!-- リリースニュース -->
                    <div class="bg-white rounded-xl shadow-lg p-6" style="min-height: 400px;">
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">リリースニュース</h3>
                        <div class="space-y-4">
                            <!-- 仮配置のコンテンツ -->
                            <p class="text-sm text-gray-500">最新の機能追加とアップデート情報</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

// グローバルに公開（クラスとインスタンス）
window.DashboardPage = DashboardPage; 