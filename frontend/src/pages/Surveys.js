class SurveysPage {
    constructor() {
        this.surveys = [];
        this.loading = false;
    }

    async init() {
        await this.loadSurveys();
        this.render();
        this.bindEvents();
    }

    async loadSurveys() {
        this.loading = true;
        try {
            // JWTトークンを取得
            const token = localStorage.getItem('auth_token');
            const headers = {
                'Content-Type': 'application/json'
            };
            
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }
            
            const response = await fetch(`${window.apiConfig.baseUrl}/surveys/`, {
                headers: headers,
                credentials: 'include'
            });
            
            if (response.status === 401) {
                console.error('認証が必要です。ログインしてください。');
                this.surveys = [];
                return;
            }
            
            const data = await response.json();
            this.surveys = data.surveys || [];
        } catch (error) {
            console.error('アンケート一覧の取得に失敗しました:', error);
            this.surveys = [];
        } finally {
            this.loading = false;
        }
    }

    render() {
        return `
            <div class="page-container">
                <!-- ページヘッダー -->
                <div class="mb-8">
                    <h1 class="text-3xl font-bold text-gray-900 mb-2">アンケート管理</h1>
                    <p class="text-gray-600">アンケートの作成と管理を行います</p>
                </div>

                <!-- 作成ボタン -->
                <div class="mb-8">
                    <button id="create-survey-btn" class="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 shadow-sm flex items-center">
                        <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path>
                        </svg>
                        新しいアンケートを作成
                    </button>
                </div>

                <!-- ローディング表示 -->
                ${this.loading ? `
                    <div class="flex justify-center items-center py-12">
                        <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
                    </div>
                ` : ''}

                <!-- アンケート一覧 -->
                ${!this.loading ? this.renderSurveysList() : ''}

                <!-- 機能説明 -->
                ${this.surveys.length === 0 && !this.loading ? this.renderFeatureCards() : ''}
            </div>
        `;
    }

    renderSurveysList() {
        if (this.surveys.length === 0) {
            return `
                <div class="bg-white rounded-xl shadow-lg border border-green-100 p-6 mb-8">
                    <div class="text-center py-8">
                        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path>
                            </svg>
                        </div>
                        <h3 class="text-lg font-semibold text-gray-900 mb-2">アンケートがありません</h3>
                        <p class="text-gray-600 mb-4">最初のアンケートを作成して、顧客の声を集めましょう</p>
                        <button id="create-first-survey-btn" class="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 shadow-sm">
                            アンケートを作成
                        </button>
                    </div>
                </div>
            `;
        }

        return `
            <div class="space-y-6">
                ${this.surveys.map(survey => this.renderSurveyCard(survey)).join('')}
            </div>
        `;
    }

    renderSurveyCard(survey) {
        const createdAt = new Date(survey.created_at).toLocaleDateString('ja-JP');
        
        // 最新バージョンかどうかを判定
        const isLatestVersion = this.isLatestVersion(survey);
        
        return `
            <div class="bg-white rounded-xl shadow-lg border border-green-100 p-6 ${isLatestVersion ? '' : 'opacity-60'}">
                <div class="flex justify-between items-start mb-4">
                    <div class="flex-1">
                        <div class="flex items-center mb-2">
                            <h3 class="text-xl font-semibold text-gray-900">${survey.title}</h3>
                            <span class="ml-3 px-2 py-1 ${isLatestVersion ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'} text-xs font-medium rounded-full">
                                バージョン ${survey.version}
                            </span>
                        </div>
                        <p class="text-gray-600 mb-2">店舗名: ${survey.store_name}</p>
                        <p class="text-sm text-gray-500">作成日: ${createdAt}</p>
                    </div>
                                                                <div class="flex space-x-2">
                        <button class="text-green-600 hover:text-green-700 font-medium text-sm" onclick="window.navigationManager.getPage('surveys').copySurvey(${survey.id})">
                            コピー
                        </button>
                    </div>
                </div>
                
                <div class="border-t border-gray-200 pt-4">
                    <div class="flex justify-between items-center">
                        <div class="text-sm text-gray-600">
                            ${survey.top_image_url ? '画像あり' : '画像なし'} | 
                            ${survey.top_message ? 'メッセージあり' : 'メッセージなし'}
                        </div>
                        <div class="flex space-x-2">
                            ${isLatestVersion ? `
                                <button class="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors duration-200" onclick="window.navigationManager.getPage('surveys').openSurvey()">
                                    アンケートを開く
                                </button>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    isLatestVersion(survey) {
        // バージョン番号が最大のものを最新とする
        const maxVersion = Math.max(...this.surveys.map(s => s.version));
        return survey.version === maxVersion;
    }

    renderFeatureCards() {
        return `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div class="bg-white rounded-xl shadow-lg border border-green-100 p-6">
                    <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                        <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </div>
                    <h4 class="text-lg font-semibold text-gray-900 mb-2">簡単作成</h4>
                    <p class="text-gray-600">ドラッグ&ドロップで簡単にアンケートを作成できます</p>
                </div>

                <div class="bg-white rounded-xl shadow-lg border border-green-100 p-6">
                    <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                        <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path>
                        </svg>
                    </div>
                    <h4 class="text-lg font-semibold text-gray-900 mb-2">リアルタイム回答</h4>
                    <p class="text-gray-600">回答をリアルタイムで確認できます</p>
                </div>

                <div class="bg-white rounded-xl shadow-lg border border-green-100 p-6">
                    <div class="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                        <svg class="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                        </svg>
                    </div>
                    <h4 class="text-lg font-semibold text-gray-900 mb-2">詳細分析</h4>
                    <p class="text-gray-600">回答データの詳細な分析とレポート機能</p>
                </div>
            </div>
        `;
    }

    bindEvents() {
        // 作成ボタン
        const createBtn = document.getElementById('create-survey-btn');
        const createFirstBtn = document.getElementById('create-first-survey-btn');
        
        if (createBtn) {
            createBtn.addEventListener('click', () => this.createSurvey());
        }
        
        if (createFirstBtn) {
            createFirstBtn.addEventListener('click', () => this.createSurvey());
        }
    }

    createSurvey() {
        console.log('createSurvey called');
        // アンケート作成ページに遷移
        window.location.hash = '#survey-create';
        console.log('Hash set to:', window.location.hash);
    }

    async copySurvey(surveyId) {
        try {
            // まず、コピー元のアンケート詳細を取得
            const response = await fetch(`${window.apiConfig.baseUrl}/surveys/${surveyId}`, {
                headers: {
                    'Content-Type': 'application/json',
                },
                credentials: 'include'
            });

            if (response.ok) {
                const surveyData = await response.json();
                const survey = surveyData.survey;
                
                // アンケート作成ページに遷移し、コピーしたデータを渡す
                window.location.hash = '#survey-create';
                
                // 少し遅延を入れてからフォームにデータを設定
                setTimeout(() => {
                    if (window.surveyForm) {
                        window.surveyForm.loadSurveyDataForCopy(survey);
                    }
                }, 100);
            } else {
                alert('アンケートの取得に失敗しました');
            }
        } catch (error) {
            console.error('アンケートコピーエラー:', error);
            alert('アンケートのコピーに失敗しました');
        }
    }



    async openSurvey() {
        try {
            // 公開URLを取得
            const token = localStorage.getItem('auth_token');
            const headers = {
                'Content-Type': 'application/json'
            };
            
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }
            
            const response = await fetch(`${window.apiConfig.baseUrl}/surveys/public-url`, {
                headers: headers,
                credentials: 'include'
            });
            
            if (!response.ok) {
                throw new Error('公開URLの取得に失敗しました');
            }
            
            const data = await response.json();
            const publicUrl = data.public_url;
            
            // 新しいタブでアンケートを開く
            window.open(publicUrl, '_blank');
            
        } catch (error) {
            console.error('アンケートを開くエラー:', error);
            alert('アンケートを開くのに失敗しました。しばらく時間をおいて再度お試しください。');
        }
    }
}

// グローバルに公開（クラス）
window.SurveysPage = SurveysPage; 