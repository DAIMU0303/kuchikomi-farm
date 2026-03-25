import { renderStarDisplay } from '../js/utils/starRating.js';

class SurveyResultsPage {
    constructor() {
        this.surveys = [];
        this.currentSurveyId = null;
        this.surveyId = null;  // URLパラメータから取得したsurvey_id
        this.surveyQuestions = [];  // 現在のアンケートの設問情報
        this.results = [];
        this.currentPage = 1;
        this.totalPages = 0;
        this.totalCount = 0;
        this.loading = false;
        this.filters = {};
        this.sortBy = 'submitted_at';
        this.sortOrder = 'desc';
        this.statistics = null;  // 星評価統計情報
        
        // URLパラメータからsurvey_idを取得
        const hash = window.location.hash;
        const match = hash.match(/#survey-results\/(\d+)/);
        if (match) {
            this.surveyId = parseInt(match[1]);
            this.currentSurveyId = this.surveyId;
        }
    }

    async init() {
        // アンケート一覧を読み込み
        await this.loadSurveys();
        
        // currentSurveyIdが設定されていない場合は、最新のアンケートを選択
        if (!this.currentSurveyId && this.surveys.length > 0) {
            // バージョン番号が最大のものを最新とする
            const latestSurvey = this.surveys.reduce((latest, current) => 
                current.version > latest.version ? current : latest
            );
            this.currentSurveyId = latestSurvey.id;
        }
        
        // currentSurveyIdが設定されている場合のみ結果を読み込み
        if (this.currentSurveyId) {
            await this.loadSurveyQuestions(); // 設問情報を取得
            await this.loadStatistics(); // 統計情報を取得
            await this.loadResults();
        }
        
        // レンダリング
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
            mainContent.innerHTML = this.render();
        }
        
        // イベントをバインド
        this.bindEvents();
    }

    async loadSurveys() {
        try {
            const response = await fetch(`${window.apiConfig.baseUrl}/surveys/`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.surveys = data.surveys || [];
                
                // URLパラメータでsurveyIdが指定されていない場合のみ、最新のアンケートを選択
                if (this.surveys.length > 0 && !this.surveyId) {
                    // バージョン番号が最大のものを最新とする
                    const latestSurvey = this.surveys.reduce((latest, current) => 
                        current.version > latest.version ? current : latest
                    );
                    this.currentSurveyId = latestSurvey.id;
                }
            }
        } catch (error) {
            console.error('Error loading surveys:', error);
        }
    }

    async loadSurveyQuestions() {
        if (!this.currentSurveyId) {
            return;
        }
        
        try {
            const response = await fetch(`${window.apiConfig.baseUrl}/surveys/${this.currentSurveyId}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.surveyQuestions = data.survey.questions || [];
            }
        } catch (error) {
            console.error('Error loading survey questions:', error);
            this.surveyQuestions = [];
        }
    }

    async loadStatistics() {
        if (!this.currentSurveyId) {
            return;
        }
        
        try {
            const response = await fetch(`${window.apiConfig.baseUrl}/survey-results/${this.currentSurveyId}/statistics`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                this.statistics = data.statistics;
            } else {
                this.statistics = null;
            }
        } catch (error) {
            console.error('Error loading statistics:', error);
            this.statistics = null;
        }
    }

    async loadResults() {
        if (!this.currentSurveyId) {
            console.error('No survey ID set');
            return;
        }
        
        try {
            const params = {
                surveyId: this.currentSurveyId,
                page: this.currentPage,
                sortBy: this.sortBy,
                sortOrder: this.sortOrder,
                filters: this.filters
            };
            
            // フィルターの値を正しくクエリパラメータに変換
            const queryParams = {
                survey_id: this.currentSurveyId,
                page: this.currentPage,
                per_page: 20,
                sort_by: this.sortBy,
                sort_order: this.sortOrder
            };
            
            // フィルターの値を配列として送信
            Object.keys(this.filters).forEach(key => {
                if (this.filters[key] && this.filters[key].length > 0) {
                    // 配列の値をカンマ区切りの文字列として送信
                    queryParams[`filter_${key}`] = this.filters[key].join(',');
                }
            });
            
            const queryString = new URLSearchParams(queryParams).toString();
            
            const response = await fetch(`${window.apiConfig.baseUrl}/survey-results/?${queryString}`, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('auth_token')}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                
                if (data.results) {
                    this.results = data.results;
                    this.totalCount = data.total_count;
                    this.totalPages = data.total_pages;
                } else {
                    this.results = [];
                    this.totalCount = 0;
                    this.totalPages = 0;
                }
            } else {
                this.results = [];
                this.totalCount = 0;
                this.totalPages = 0;
            }
        } catch (error) {
            console.error('Error loading results:', error);
            this.results = [];
            this.totalCount = 0;
            this.totalPages = 0;
        }
    }

    render() {
        return `
            <div class="p-6">
                <div class="mb-6">
                    <h1 class="text-2xl font-bold text-gray-900 mb-2">レビュー</h1>
                    <p class="text-gray-600">独自アンケートで収集した設問項目と回答の可視化・分析</p>
                </div>
                
                <!-- 評価分布エリア -->
                <div class="bg-white p-6 rounded-lg shadow-md mb-6">
                    <h2 class="text-lg font-semibold text-gray-800 mb-2">評価分布</h2>
                    <p class="text-sm text-gray-600 mb-4">星評価別のレビュー件数</p>
                    ${this.renderStatistics()}
                </div>
                
                <!-- フィルタ・ソートエリア -->
                <div class="bg-white p-6 rounded-lg shadow-md mb-6">
                    <h2 class="text-lg font-semibold text-gray-800 mb-2">フィルター・ソート</h2>
                    <p class="text-sm text-gray-600 mb-4">設問項目や評価で絞り込み・並び替えが可能です</p>
                    
                    <form id="survey-results-form">
                        <!-- ソート -->
                        <div class="mb-4">
                            <label class="block text-base font-semibold text-gray-800 mb-2">ソート</label>
                            <div class="flex space-x-2">
                                <select id="sort-by" name="sort_by" class="max-w-xs px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    <option value="submitted_at" ${this.sortBy === 'submitted_at' ? 'selected' : ''}>回答日時</option>
                                    <option value="star" ${this.sortBy === 'star' ? 'selected' : ''}>星評価</option>
                                </select>
                                <select id="sort-order" name="sort_order" class="max-w-xs px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                                    <option value="asc" ${this.sortOrder === 'asc' ? 'selected' : ''}>昇順</option>
                                    <option value="desc" ${this.sortOrder === 'desc' ? 'selected' : ''}>降順</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- フィルター -->
                        <div class="mb-4">
                            <label class="block text-base font-semibold text-gray-800 mb-2">フィルター</label>
                            <div id="filter-inputs">
                                ${this.renderFilterInputs()}
                            </div>
                        </div>
                        
                        <!-- ボタン -->
                        <div class="flex space-x-3">
                            <button type="submit" class="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                                適用
                            </button>
                            <button type="button" id="reset-filters" class="bg-gray-500 text-white px-6 py-2 rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500">
                                リセット
                            </button>
                        </div>
                    </form>
                </div>
                
                <!-- 結果エリア -->
                <div id="results-area">
                    ${this.renderResults()}
                </div>
            </div>
        `;
    }

    renderStarRating(rating) {
        return renderStarDisplay(rating, 'w-5 h-5');
    }

    renderStatistics() {
        if (!this.statistics) {
            return '<div class="text-gray-500 text-center py-4">統計情報を読み込み中...</div>';
        }
        
        const { total_count, average_rating, rating_distribution } = this.statistics;
        
        if (total_count === 0) {
            return '<div class="text-gray-500 text-center py-4">まだレビューがありません</div>';
        }
        
        return `
            <div class="flex items-start gap-6">
                <!-- 平均評価エリア（固定幅） -->
                <div class="w-48 flex-shrink-0 flex flex-col items-center justify-center min-h-[180px]">
                    <div class="text-4xl font-bold text-gray-900 mb-2">${average_rating}</div>
                    <div class="flex items-center mb-1 text-xl">
                        ${this.renderStarRating(average_rating)}
                    </div>
                    <div class="text-lg text-gray-600">${total_count}件</div>
                </div>
                
                <!-- 右側の可変エリア（評価分布） -->
                <div class="flex-1">
                    ${this.renderRatingDistribution(rating_distribution, total_count)}
                </div>
            </div>
        `;
    }

    renderRatingDistribution(rating_distribution, total_count) {
        if (total_count === 0) {
            return '<div class="text-gray-500 text-center py-4">評価データがありません</div>';
        }
        
        let distributionHtml = '';
        
        // 5星から1星の順で表示
        for (let rating = 5; rating >= 1; rating--) {
            const count = rating_distribution[rating] || 0;
            const percentage = total_count > 0 ? (count / total_count) * 100 : 0;
            
            distributionHtml += `
                <div class="flex items-center justify-between mb-3">
                    <!-- 星評価 -->
                    <div class="flex items-center w-12">
                        <span class="text-base font-medium text-gray-700">${rating}</span>
                        <svg class="w-4 h-4 star-filled ml-1" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                        </svg>
                    </div>
                    
                    <!-- 棒グラフ -->
                    <div class="flex-1 mx-4">
                        <div class="w-full bg-gray-300 rounded-full h-2">
                            <div class="bg-yellow-400 h-2 rounded-full transition-all duration-300" 
                                 style="width: ${percentage}%"></div>
                        </div>
                    </div>
                    
                    <!-- 件数 -->
                    <div class="w-12 text-right">
                        <span class="text-base font-medium text-gray-700">${count}件</span>
                    </div>
                </div>
            `;
        }
        
        return distributionHtml;
    }

    renderFilterInputs() {
        if (!this.surveyQuestions || this.surveyQuestions.length === 0) {
            return '<div class="text-gray-500 text-center py-4">設問情報を読み込み中...</div>';
        }

        // 設問をorderでソート
        const sortedQuestions = [...this.surveyQuestions].sort((a, b) => a.order - b.order);
        
        // フィルター可能な設問タイプ
        const filterableTypes = ['name', 'gender', 'age', 'recommend', 'star', 'radio', 'select', 'checkbox', 'text'];
        
        // フィルター可能な設問のみを抽出
        const filterableQuestions = sortedQuestions.filter(q => filterableTypes.includes(q.question_type));
        
        if (filterableQuestions.length === 0) {
            return '<div class="text-gray-500 text-center py-4">フィルター可能な設問がありません</div>';
        }

        // 4列ずつのグリッドでフィルター項目を生成
        let filterHtml = '<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">';
        
        filterableQuestions.forEach(question => {
            filterHtml += this.renderFilterItem(question);
        });
        
        filterHtml += '</div>';
        return filterHtml;
    }

    renderFilterItem(question) {
        const filterKey = `filter_${question.question_type}`;
        const currentValue = this.filters[question.question_type] ? this.filters[question.question_type][0] || '' : '';
        
        let inputHtml = '';
        
        switch (question.question_type) {
            case 'name':
            case 'text':
                // テキスト入力（部分一致検索）
                inputHtml = `
                    <input type="text" id="${filterKey}" name="${filterKey}" 
                           value="${currentValue}"
                           placeholder="部分一致検索" 
                           class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500">
                `;
                break;
                
            case 'gender':
            case 'age':
            case 'recommend':
            case 'star':
            case 'radio':
            case 'select':
            case 'checkbox':
                // セレクトボックス
                const options = this.getQuestionOptions(question);
                inputHtml = `
                    <select id="${filterKey}" name="${filterKey}" class="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <option value="">全て</option>
                        ${options.map(option => 
                            `<option value="${option}" ${currentValue === option ? 'selected' : ''}>${option}</option>`
                        ).join('')}
                    </select>
                `;
                break;
                
            default:
                return '';
        }
        
        return `
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">${question.label}</label>
                ${inputHtml}
            </div>
        `;
    }

    getQuestionOptions(question) {
        // 全ての設問タイプでDB上の選択肢を使用
        if (question.options && Array.isArray(question.options)) {
            return question.options;
        }
        return [];
    }

    renderResults() {
        if (!this.currentSurveyId) {
            return `
                <div class="bg-white p-8 rounded-lg shadow-md text-center">
                    <p class="text-gray-500 text-lg">アンケートが選択されていません</p>
                </div>
            `;
        }
        
        if (!this.results || this.results.length === 0) {
            return `
                <div class="bg-white p-8 rounded-lg shadow-md text-center">
                    <p class="text-gray-500 text-lg">回答がありません</p>
                </div>
            `;
        }
        
        const startIndex = (this.currentPage - 1) * 20 + 1;
        const endIndex = Math.min(this.currentPage * 20, this.totalCount);
        
        return `
            <div class="bg-white rounded-lg shadow-md">
                <div class="px-6 py-4">
                    <h2 class="text-lg font-semibold text-gray-800 mb-2">アンケート回答一覧</h2>
                    <p class="text-sm text-gray-600">全${this.totalCount}件中 ${startIndex}-${endIndex}件</p>
                </div>
                
                <div class="p-6 space-y-4">
                    ${this.results.map((result, index) => this.renderResultCard(result, index)).join('')}
                </div>
                
                ${this.renderPagination()}
            </div>
        `;
    }

    renderResultCard(result, index) {
        // 星評価と名前を取得
        const starAnswer = result.answers.find(answer => answer.question_type === 'star');
        const nameAnswer = result.answers.find(answer => answer.question_type === 'name');
        
        const starRating = starAnswer ? parseInt(starAnswer.answer) || 0 : 0;
        const name = nameAnswer ? nameAnswer.answer : '匿名';
        
        return `
            <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                <div class="flex items-start justify-between mb-4">
                    <div class="flex items-center space-x-3">
                        <div class="flex items-center text-lg">
                            ${renderStarDisplay(starRating, 'w-5 h-5')}
                        </div>
                        <span class="text-lg font-medium text-gray-800">${name} 様</span>
                    </div>
                    <div class="text-sm text-gray-500">
                        ${new Date(result.submitted_at).toLocaleString('ja-JP')}
                    </div>
                </div>
                
                <!-- 基本情報（性別、年齢、おすすめするか）を1行で表示 -->
                <div class="flex items-center space-x-8 mb-4 text-base text-gray-600">
                    ${this.renderBasicInfo(result.answers)}
                </div>
                
                <!-- その他の回答内容 -->
                <div class="space-y-3">
                    ${result.answers
                        .filter(answer => !['star', 'name', 'gender', 'age', 'recommend'].includes(answer.question_type))
                        .filter(answer => answer.answer && answer.answer.trim() !== '')
                        .sort((a, b) => a.order - b.order)
                        .map(answer => this.renderAnswer(answer))
                        .join('')}
                </div>
            </div>
        `;
    }

    renderBasicInfo(answers) {
        const basicInfo = [];
        
        // 性別
        const genderAnswer = answers.find(answer => answer.question_type === 'gender');
        if (genderAnswer && genderAnswer.answer && genderAnswer.answer.trim() !== '') {
            basicInfo.push(`
                <div class="flex items-center">
                    <span class="text-gray-600">性別：</span>
                    <span class="font-bold text-gray-900 ml-1">${genderAnswer.answer}</span>
                </div>
            `);
        }
        
        // 年齢
        const ageAnswer = answers.find(answer => answer.question_type === 'age');
        if (ageAnswer && ageAnswer.answer && ageAnswer.answer.trim() !== '') {
            basicInfo.push(`
                <div class="flex items-center">
                    <span class="text-gray-600">年齢：</span>
                    <span class="font-bold text-gray-900 ml-1">${ageAnswer.answer}</span>
                </div>
            `);
        }
        
        // おすすめするか
        const recommendAnswer = answers.find(answer => answer.question_type === 'recommend');
        if (recommendAnswer && recommendAnswer.answer && recommendAnswer.answer.trim() !== '') {
            basicInfo.push(`
                <div class="flex items-center">
                    <span class="text-gray-600">おすすめ：</span>
                    <span class="font-bold text-gray-900 ml-1">${recommendAnswer.answer}</span>
                </div>
            `);
        }
        
        return basicInfo.join('');
    }

    renderAnswer(answer) {
        let displayValue = answer.answer;
        
        // 質問タイプに応じて表示を調整
        if (answer.question_type === 'star') {
            const rating = parseInt(answer.answer) || 0;
            const stars = renderStarDisplay(rating, 'w-4 h-4');
            displayValue = `${stars} (${answer.answer})`;
        } else if (answer.question_type === 'gender') {
            const genderMap = {
                '男性': '男性',
                '女性': '女性',
                'その他': 'その他'
            };
            displayValue = genderMap[answer.answer] || answer.answer;
        }
        
        return `
            <div class="flex">
                <div class="w-1/3 text-sm font-medium text-gray-700 pr-4">
                    ${answer.label}
                </div>
                <div class="w-2/3 text-sm text-gray-900">
                    ${displayValue}
                </div>
            </div>
        `;
    }

    renderPagination() {
        if (this.totalPages <= 1) {
            return '';
        }
        
        const pages = [];
        const maxVisiblePages = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(this.totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        // 前のページ
        if (this.currentPage > 1) {
            pages.push(`
                <button onclick="window.surveyResultsPage.goToPage(${this.currentPage - 1})" 
                        class="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-l-md hover:bg-gray-50">
                    前へ
                </button>
            `);
        }
        
        // ページ番号
        for (let i = startPage; i <= endPage; i++) {
            pages.push(`
                <button onclick="window.surveyResultsPage.goToPage(${i})" 
                        class="px-3 py-2 text-sm font-medium ${i === this.currentPage 
                            ? 'text-blue-600 bg-blue-50 border-blue-500' 
                            : 'text-gray-500 bg-white border-gray-300'} border hover:bg-gray-50">
                    ${i}
                </button>
            `);
        }
        
        // 次のページ
        if (this.currentPage < this.totalPages) {
            pages.push(`
                <button onclick="window.surveyResultsPage.goToPage(${this.currentPage + 1})" 
                        class="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-r-md hover:bg-gray-50">
                    次へ
                </button>
            `);
        }
        
        return `
            <div class="px-6 py-4 border-t border-gray-200">
                <div class="flex justify-center">
                    <div class="flex">
                        ${pages.join('')}
                    </div>
                </div>
            </div>
        `;
    }

    bindEvents() {
        const form = document.getElementById('survey-results-form');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.applyForm();
            });
        }
        
        const resetButton = document.getElementById('reset-filters');
        if (resetButton) {
            resetButton.addEventListener('click', () => {
                this.resetForm();
            });
        }
    }

    async applyForm() {
        const form = document.getElementById('survey-results-form');
        const formData = new FormData(form);
        
        // フィルタを更新
        this.filters = {};
        
        // フィルター可能な設問タイプ
        const filterableTypes = ['name', 'gender', 'age', 'recommend', 'star', 'radio', 'select', 'checkbox', 'text'];
        
        // 動的にフィルターを処理
        filterableTypes.forEach(questionType => {
            const filterKey = `filter_${questionType}`;
            const filterValue = formData.get(filterKey);
            
            if (filterValue) {
                if (questionType === 'name' || questionType === 'text') {
                    // テキスト系は空白チェック
                    if (filterValue.trim()) {
                        this.filters[questionType] = [filterValue.trim()];
                    }
                } else {
                    // 選択系は空文字チェック
                    if (filterValue !== '') {
                        this.filters[questionType] = [filterValue];
                    }
                }
            }
        });
        
        // ソート条件を更新
        this.sortBy = formData.get('sort_by') || 'submitted_at';
        this.sortOrder = formData.get('sort_order') || 'desc';
        
        // ページをリセット
        this.currentPage = 1;
        
        // 結果を再読み込み
        await this.loadResults();
        
        // レンダリング結果をDOMに反映
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
            mainContent.innerHTML = this.render();
        }
        
        this.bindEvents();
    }

    async resetForm() {
        // フォームをリセット
        document.getElementById('survey-results-form').reset();
        
        // 初期値に戻す
        this.sortBy = 'submitted_at';
        this.sortOrder = 'desc';
        this.filters = {};
        this.currentPage = 1;
        
        // 結果を再読み込み
        await this.loadResults();
        
        // レンダリング結果をDOMに反映
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
            mainContent.innerHTML = this.render();
        }
        
        this.bindEvents();
    }

    async goToPage(page) {
        this.currentPage = page;
        await this.loadResults();
        
        const mainContent = document.getElementById('main-content');
        if (mainContent) {
            mainContent.innerHTML = this.render();
        }
        
        this.bindEvents();
    }
}

// グローバルに公開（クラス）
window.SurveyResultsPage = SurveyResultsPage; 