class NavigationManager {
    constructor() {
        this.currentPage = 'dashboard';
        this.pages = {}; // 遅延初期化のため、空のオブジェクトに変更
        this.initializedPages = new Set(); // 初期化済みページを追跡
    }

    // ページ遷移関数
    async navigateToPage(pageName, params = {}) {
        
        // survey-createページの処理
        if (pageName === 'survey-create') {
            this.currentPage = pageName;
            this.updateSidebar();
            await this.renderSurveyCreatePage();
            return;
        }
        
        // survey-results/パターンの処理
        if (pageName.startsWith('survey-results/')) {
            const surveyId = pageName.split('/')[1];
            this.currentPage = pageName;
            this.updateSidebar();
            await this.renderSurveyResultsPage(surveyId);
            return;
        }
        
        const page = this.getPage(pageName);
        if (page) {
            this.currentPage = pageName;
            this.updateSidebar();
            await this.fetchAndRenderCurrentPage(params);
        } else {
            console.error('Unknown page:', pageName);
        }
    }

    // ページインスタンスを取得（遅延初期化）
    getPage(pageName) {
        if (!this.pages[pageName]) {
            switch (pageName) {
                case 'dashboard':
                    this.pages[pageName] = new window.DashboardPage();
                    break;
                case 'widgets':
                    this.pages[pageName] = new window.WidgetsPage();
                    break;
                case 'surveys':
                    this.pages[pageName] = new window.SurveysPage();
                    break;
                case 'survey-results':
                    this.pages[pageName] = new window.SurveyResultsPage();
                    break;
                default:
                    console.error(`Unknown page: ${pageName}`);
                    return null;
            }
        }
        return this.pages[pageName];
    }

    // バックエンドからデータを取得してページをレンダリング
    async fetchAndRenderCurrentPage(params = {}) {
        const mainContent = document.getElementById('main-content');
        const currentPageInstance = this.getPage(this.currentPage);
        
        // survey-resultsページの場合は、fetchAndRenderCurrentPageをスキップ
        if (this.currentPage === 'survey-results') {
            if (mainContent && currentPageInstance) {
                // ページの初期化処理を実行（init()内でレンダリングが行われる）
                if (currentPageInstance.init) {
                    await currentPageInstance.init();
                }
            }
            return;
        }
        
        let apiUrl = '';
        switch (this.currentPage) {
            case 'dashboard':
                apiUrl = window.apiConfig.baseUrl + '/dashboard/';
                break;
            case 'widgets':
                apiUrl = window.apiConfig.baseUrl + '/widgets/';
                break;
            case 'surveys':
                apiUrl = window.apiConfig.baseUrl + '/surveys/';
                break;
            default:
                break;
        }
        let data = null;
        try {
            if (apiUrl) {
                // JWTトークンを取得
                const token = localStorage.getItem('auth_token');
                const headers = {};
                
                if (token) {
                    headers['Authorization'] = `Bearer ${token}`;
                }
                
                const response = await fetch(apiUrl, { 
                    headers: headers,
                    credentials: 'include' 
                });
                data = await response.json();
            }
        } catch (e) {
            data = { message: 'バックエンドへのリクエストに失敗しました。' };
        }
        // ページごとにデータをセット
        if (this.currentPage === 'dashboard') {
            currentPageInstance.setUser(window.authManager.getCurrentUser());
            // 必要に応じて currentPageInstance.setData(data) など拡張可
        } else if (this.currentPage === 'widgets') {
            // WidgetsPageは独自のloadData()メソッドを持つため、ここでのデータ設定は不要
        } else if (this.currentPage === 'surveys') {
            currentPageInstance.surveys = data && data.surveys ? data.surveys : [];
        }
        if (mainContent && currentPageInstance) {
            // widgetsページの場合は、init()を先に実行してからrender()
            if (this.currentPage === 'widgets') {
                if (currentPageInstance.init) {
                    await currentPageInstance.init();
                }
                mainContent.innerHTML = currentPageInstance.render();
            } else {
                mainContent.innerHTML = currentPageInstance.render();
                // ページの初期化処理を実行
                if (currentPageInstance.init) {
                    await currentPageInstance.init();
                }
            }
        }
    }

    // アンケート作成ページのレンダリング
    async renderSurveyCreatePage() {
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
            mainContent.innerHTML = `
                <div id="survey-form-container" class="page-container">
                    <!-- アンケート作成フォームがここに表示されます -->
                </div>
            `;
            // アンケート作成フォームを初期化
            if (window.surveyForm) {
                // 新規作成時はフォームをリセット
                window.surveyForm.resetForm();
                await window.surveyForm.init();
            } else {
                console.error('SurveyForm component not found');
            }
        }
    }

    // レビューページのレンダリング
    async renderSurveyResultsPage(surveyId) {
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
            // レビューページを初期化
            if (window.surveyResultsPage) {
                // survey_idを設定してから初期化
                window.surveyResultsPage.currentSurveyId = parseInt(surveyId);
                window.surveyResultsPage.currentPage = 1;
                await window.surveyResultsPage.init();
                // init()内でレンダリングが行われるため、ここでは何もしない
            } else {
                console.error('SurveyResultsPage component not found');
                mainContent.innerHTML = `
                    <div class="page-container">
                        <div class="mb-8">
                            <h1 class="text-3xl font-bold text-gray-900 mb-2">レビュー</h1>
                            <p class="text-gray-600">アンケートID: ${surveyId}</p>
                        </div>
                        <div class="bg-white rounded-xl shadow-lg border border-green-100 p-6">
                            <p class="text-center text-gray-500">結果表示機能は今後実装予定です</p>
                        </div>
                    </div>
                `;
            }
        }
    }

    // サイドバーの更新
    updateSidebar() {
        const sidebarContainer = document.getElementById('sidebar-container');
        if (sidebarContainer) {
            window.sidebarComponent.setCurrentPage(this.currentPage);
            sidebarContainer.innerHTML = window.sidebarComponent.render();
            // サイドバーコンテナの表示を確実にする
            sidebarContainer.style.display = 'block';
            sidebarContainer.style.width = '16rem'; // w-64 = 16rem
        }
    }

    // 現在のページをレンダリング（静的なものは廃止）
    renderCurrentPage() {
        // 何もしない（fetchAndRenderCurrentPageに統合）
    }

    // 初期化
    init() {
        this.updateSidebar();
        this.renderCurrentPage();
    }

    // ユーザー情報の更新
    updateUser(user) {
        if (this.currentPage === 'dashboard') {
            const dashboardPage = this.getPage('dashboard');
            if (dashboardPage) {
                dashboardPage.setUser(user);
                this.renderCurrentPage();
            }
        }
    }
}

// グローバルに公開
window.navigationManager = new NavigationManager();

// グローバル関数として公開（HTMLから呼び出し可能）
async function navigateToPage(pageName, params = {}) {
    await window.navigationManager.navigateToPage(pageName, params);
}
window.navigateToPage = navigateToPage; 