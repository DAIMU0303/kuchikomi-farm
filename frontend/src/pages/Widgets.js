import { renderStarInput } from '../js/utils/starRating.js';

class WidgetsPage {
    constructor() {
        // シングルトンパターン: 既存のインスタンスがあれば返す
        if (WidgetsPage.instance) {
            return WidgetsPage.instance;
        }
        
        this.settings = null;
        this.textQuestions = [];
        this.errors = {};
        this.isLoading = false;
        this.isInitialized = false;
        
        // インスタンスを保存
        WidgetsPage.instance = this;
        
        // 自動初期化を削除 - 手動でinit()を呼び出す
    }

    async init() {
        // 既に初期化済みの場合はスキップ
        if (this.isInitialized) {
            return;
        }
        
        try {
            await this.loadData();
            this.setupEventListeners();
            this.isInitialized = true;
        } catch (error) {
            console.error('Error initializing WidgetsPage:', error);
        }
    }

    async loadData() {
        try {
            this.isLoading = true;
            
            const token = localStorage.getItem('auth_token');
            const response = await fetch(`${window.apiConfig.baseUrl}/widgets/`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (response.ok) {
                const data = await response.json();
                
                this.settings = data.settings;
                this.textQuestions = data.text_questions || [];
                
            } else {
                console.error('Failed to load widget settings');
            }
        } catch (error) {
            console.error('Error loading widget data:', error);
        } finally {
            this.isLoading = false;
        }
    }

    async refreshData() {
        await this.loadData();
        // 画面を再レンダリングする必要がある場合は、ここでトリガー
    }

    setupEventListeners() {
        // 既存のイベントリスナーを削除（重複防止）
        this.removeEventListeners();
        
        // タイプ選択の変更イベント
        document.addEventListener('change', this.handleChangeEvent.bind(this));

        // キーワードフィルターの変更イベント
        document.addEventListener('input', this.handleInputEvent.bind(this));

        // フォーム送信イベント
        document.addEventListener('submit', this.handleSubmitEvent.bind(this));

        // 星評価のクリックイベント（動的に追加）
        this.setupStarRatingEvents();
    }

    removeEventListeners() {
        // 既存のイベントリスナーを削除する処理
        // 注意: 実際の削除は難しいため、フラグで制御
        this.eventListenersRemoved = true;
    }

    handleChangeEvent(e) {
        if (e.target.name === 'widget_type') {
            this.handleWidgetTypeChange(e.target.value);
        } else if (e.target.name === 'question_id') {
            this.handleQuestionChange(e.target.value);
        }
    }

    handleInputEvent(e) {
        if (e.target.name === 'keyword_filter') {
            this.handleKeywordFilterChange(e.target.value);
        }
    }

    handleSubmitEvent(e) {
        if (e.target.id === 'widget-form') {
            e.preventDefault();
            // 重複送信防止
            if (this.isLoading) {
                return;
            }
            this.handleSubmit();
        }
    }

    setupStarRatingEvents() {
        // 星評価のクリックイベントを設定
        document.addEventListener('click', (e) => {
            if (e.target.closest('.star-rating')) {
                const starLabel = e.target.closest('label');
                if (starLabel) {
                    const radioInput = starLabel.querySelector('input[type="radio"]');
                    if (radioInput) {
                        radioInput.checked = true;
                        this.updateStarDisplay(parseInt(radioInput.value));
                        this.handleStarFilterChange(radioInput.value);
                    }
                }
            }
        });
    }

    updateStarDisplay(selectedValue) {
        // 星の表示を更新
        const starLabels = document.querySelectorAll('.star-rating label');
        starLabels.forEach((label, index) => {
            const star = label.querySelector('svg');
            const starIndex = index + 1;
            if (starIndex <= selectedValue) {
                star.classList.remove('star-empty');
                star.classList.add('star-filled');
            } else {
                star.classList.remove('star-filled');
                star.classList.add('star-empty');
            }
        });
    }

    handleWidgetTypeChange(value) {
        // キーワードフィルターの有効/無効切り替え
        const keywordInput = document.getElementById('keyword_filter');
        if (keywordInput) {
            keywordInput.disabled = value !== 'google_review';
            if (value !== 'google_review') {
                keywordInput.value = '';
            }
        }

        // 表示設問の有効/無効切り替え
        const questionSelect = document.getElementById('question_id');
        if (questionSelect) {
            questionSelect.disabled = value !== 'survey';
            if (value !== 'survey') {
                questionSelect.value = '';
            }
        }

        // 表示設定エリアを動的に更新
        this.updateDisplaySettingsArea(value);

        // ボタンの有効/無効を更新
        this.updateSubmitButton(value);

        this.clearErrors();
    }

    updateDisplaySettingsArea(widgetType) {
        const displaySettingsArea = document.querySelector('.display-settings-area');
        if (!displaySettingsArea) return;

        const hasTextQuestions = this.textQuestions.length > 0;
        const questionId = this.settings?.question_id || '';

        if (widgetType === 'survey') {
            if (hasTextQuestions) {
                displaySettingsArea.innerHTML = `
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">表示設問</label>
                        <select id="question_id" name="question_id" 
                                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent">
                            <option value="">設問を選択してください</option>
                            ${this.textQuestions.map(q => `
                                <option value="${q.id}" ${questionId == q.id ? 'selected' : ''}>
                                    ${q.label}
                                </option>
                            `).join('')}
                        </select>
                        <p class="text-sm text-gray-500 mt-1">表示する設問を選択してください</p>
                    </div>
                `;
            } else {
                displaySettingsArea.innerHTML = `
                    <div class="bg-red-50 border border-red-200 rounded-md p-4">
                        <div class="flex">
                            <div class="flex-shrink-0">
                                <svg class="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
                                </svg>
                            </div>
                            <div class="ml-3">
                                <h3 class="text-sm font-medium text-red-800">
                                    テキストタイプの設問が無いため設定できません
                                </h3>
                                <div class="mt-2 text-sm text-red-700">
                                    <p>タイプ選択でGoogleクチコミを選択するか、テキストタイプの設問を持つアンケートを作成してください。</p>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
            }
        } else {
            displaySettingsArea.innerHTML = `
                <div class="bg-gray-50 border border-gray-200 rounded-md p-4">
                    <div class="flex">
                        <div class="flex-shrink-0">
                            <svg class="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/>
                            </svg>
                        </div>
                        <div class="ml-3">
                            <h3 class="text-sm font-medium text-gray-800">
                                表示設問の設定
                            </h3>
                            <div class="mt-2 text-sm text-gray-700">
                                <p>アンケートタイプを選択した場合のみ設定可能です。</p>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        }
    }

    updateSubmitButton(widgetType) {
        const submitButton = document.querySelector('#widget-form button[type="submit"]');
        if (!submitButton) return;

        const hasTextQuestions = this.textQuestions.length > 0;
        const shouldDisable = widgetType === 'survey' && !hasTextQuestions;

        submitButton.disabled = shouldDisable;
        if (shouldDisable) {
            submitButton.classList.add('disabled:bg-gray-400', 'disabled:cursor-not-allowed');
        } else {
            submitButton.classList.remove('disabled:bg-gray-400', 'disabled:cursor-not-allowed');
        }
    }

    handleStarFilterChange(value) {
        this.clearErrors();
    }

    handleKeywordFilterChange(value) {
        this.clearErrors();
        // 32文字制限のチェック
        if (value.trim().length > 32) {
            this.showError('keyword_filter', 'キーワードは32文字以内で入力してください');
        }
    }

    handleQuestionChange(value) {
        this.clearErrors();
    }

    clearErrors() {
        this.errors = {};
        // エラー表示をクリア
        const errorElements = document.querySelectorAll('.error-message');
        errorElements.forEach(el => el.remove());
        
        const errorInputs = document.querySelectorAll('.error-input');
        errorInputs.forEach(el => el.classList.remove('error-input'));
    }

    showError(fieldName, message) {
        this.errors[fieldName] = message;
        
        // エラーメッセージを表示
        const field = document.getElementById(fieldName);
        if (field) {
            field.classList.add('error-input');
            
            const errorDiv = document.createElement('div');
            errorDiv.className = 'error-message text-red-600 text-sm mt-1';
            errorDiv.textContent = message;
            
            field.parentNode.appendChild(errorDiv);
        }
    }

    validateForm() {
        this.clearErrors();
        let isValid = true;

        const formData = new FormData(document.getElementById('widget-form'));
        const widgetType = formData.get('widget_type');
        const starFilter = parseInt(formData.get('star_filter'));
        const keywordFilter = formData.get('keyword_filter') ? formData.get('keyword_filter').trim() : '';
        const questionId = formData.get('question_id');

        // ウィジェットタイプのチェック
        if (!widgetType) {
            this.showError('widget_type', 'ウィジェットタイプを選択してください');
            isValid = false;
        }

        // 星評価のチェック
        if (starFilter < 1 || starFilter > 5) {
            this.showError('star_filter', '星評価は1から5の間で選択してください');
            isValid = false;
        }

        // キーワードフィルターのチェック
        if (widgetType === 'google_review' && keywordFilter.length > 32) {
            this.showError('keyword_filter', 'キーワードは32文字以内で入力してください');
            isValid = false;
        }

        // 表示設問のチェック
        if (widgetType === 'survey' && !questionId) {
            this.showError('question_id', '表示設問を選択してください');
            isValid = false;
        }

        return isValid;
    }

    async handleSubmit() {
        // 重複送信防止
        if (this.isLoading) {
            return;
        }

        if (!this.validateForm()) {
            return;
        }

        try {
            this.isLoading = true;

            const formData = new FormData(document.getElementById('widget-form'));
            const data = {
                widget_type: formData.get('widget_type'),
                star_filter: parseInt(formData.get('star_filter')),
                keyword_filter: formData.get('keyword_filter') ? formData.get('keyword_filter').trim() : '',
                question_id: formData.get('question_id') ? parseInt(formData.get('question_id')) : null
            };

            const method = this.settings ? 'PUT' : 'POST';
            const token = localStorage.getItem('auth_token');
            const response = await fetch(`${window.apiConfig.baseUrl}/widgets/`, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                const result = await response.json();
                this.settings = result.settings;
                
                // 成功メッセージを表示
                this.showSuccessMessage(result.message);
                
                // ボタンテキストを更新
                this.updateButtonText();
            } else {
                const errorData = await response.json();
                this.showErrorMessage(errorData.error || '設定の保存に失敗しました');
            }
        } catch (error) {
            console.error('Error saving widget settings:', error);
            this.showErrorMessage('設定の保存に失敗しました');
        } finally {
            this.isLoading = false;
        }
    }

    showSuccessMessage(message) {
        // 成功メッセージを表示
        const successDiv = document.createElement('div');
        successDiv.className = 'success-message bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4';
        successDiv.textContent = message;
        
        const form = document.getElementById('widget-form');
        form.parentNode.insertBefore(successDiv, form);
        
        // 3秒後にメッセージを削除
        setTimeout(() => {
            successDiv.remove();
        }, 3000);
    }

    showErrorMessage(message) {
        // エラーメッセージを表示
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4';
        errorDiv.textContent = message;
        
        const form = document.getElementById('widget-form');
        form.parentNode.insertBefore(errorDiv, form);
        
        // 5秒後にメッセージを削除
        setTimeout(() => {
            errorDiv.remove();
        }, 5000);
    }

    updateButtonText() {
        const submitButton = document.querySelector('#widget-form button[type="submit"]');
        if (submitButton) {
            submitButton.textContent = this.settings ? '更新する' : '設定する';
        }
    }

    renderStarRating(selectedValue) {
        return renderStarInput(selectedValue, 'star_filter', 'w-6 h-6');
    }

    render() {
        // 初期化が完了していない場合はローディング表示
        if (!this.isInitialized) {
            return `
                <div class="page-container">
                    <div class="mb-8">
                        <h1 class="text-3xl font-bold text-gray-900 mb-2">ウィジェット設定</h1>
                        <p class="text-gray-600">ウィジェットの表示設定を行います</p>
                    </div>
                    
                    <div class="bg-white rounded-xl shadow-lg border border-green-100 p-6 mb-8">
                        <div class="text-center py-8">
                            <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg class="w-8 h-8 text-green-600 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                                </svg>
                            </div>
                            <h3 class="text-lg font-semibold text-gray-900 mb-2">データを読み込み中...</h3>
                            <p class="text-gray-600">しばらくお待ちください</p>
                        </div>
                    </div>
                </div>
            `;
        }

        const hasSettings = !!this.settings;
        const hasTextQuestions = this.textQuestions.length > 0;
        const widgetType = this.settings?.widget_type || 'survey';
        const starFilter = this.settings?.star_filter || 1;
        const keywordFilter = this.settings?.keyword_filter || '';
        const questionId = this.settings?.question_id || '';

        return `
            <div class="page-container">
                <!-- ページヘッダー -->
                <div class="mb-8">
                    <h1 class="text-3xl font-bold text-gray-900 mb-2">ウィジェット設定</h1>
                    <p class="text-gray-600">ウィジェットの表示設定を行います</p>
                </div>

                <!-- 設定フォーム -->
                <div class="bg-white rounded-xl shadow-lg border border-green-100 p-6 mb-8">
                    <form id="widget-form" class="space-y-6">
                        <!-- タイプ選択 -->
                        <div>
                            <label class="block text-sm font-medium text-gray-700 mb-3">ウィジェットタイプ</label>
                            <div class="space-y-2">
                                <label class="flex items-center">
                                    <input type="radio" name="widget_type" value="survey" 
                                           ${widgetType === 'survey' ? 'checked' : ''} 
                                           class="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500">
                                    <span class="ml-2 text-gray-700">アンケート</span>
                                </label>
                                <label class="flex items-center">
                                    <input type="radio" name="widget_type" value="google_review" 
                                           ${widgetType === 'google_review' ? 'checked' : ''} 
                                           class="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500">
                                    <span class="ml-2 text-gray-700">Googleクチコミ</span>
                                </label>
                            </div>
                        </div>

                        <!-- フィルタ機能 -->
                        <div class="border-t pt-6">
                            <h3 class="text-lg font-medium text-gray-900 mb-4">フィルタ機能</h3>
                            
                            <!-- 星評価 -->
                            <div class="mb-6">
                                <label class="block text-sm font-medium text-gray-700 mb-3">星評価</label>
                                <div class="flex items-center space-x-1 star-rating">
                                    ${this.renderStarRating(starFilter)}
                                    <span class="ml-2 text-gray-600">以上</span>
                                </div>
                            </div>

                            <!-- キーワードフィルター -->
                            <div class="mb-6">
                                <label class="block text-sm font-medium text-gray-700 mb-2">キーワードフィルター</label>
                                <input type="text" id="keyword_filter" name="keyword_filter" 
                                       value="${keywordFilter}" 
                                       placeholder="キーワードを入力（32文字以内）"
                                       maxlength="32"
                                       ${widgetType !== 'google_review' ? 'disabled' : ''}
                                       class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent disabled:bg-gray-100 disabled:text-gray-500">
                                <p class="text-sm text-gray-500 mt-1">Googleクチコミタイプの場合のみ設定可能</p>
                            </div>
                        </div>

                        <!-- カスタム設問選択 -->
                        <div class="border-t pt-6 display-settings-area">
                            <h3 class="text-lg font-medium text-gray-900 mb-4">表示設定</h3>
                            
                            ${widgetType === 'survey' ? `
                                ${hasTextQuestions ? `
                                    <div>
                                        <label class="block text-sm font-medium text-gray-700 mb-2">表示設問</label>
                                        <select id="question_id" name="question_id" 
                                                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent">
                                            <option value="">設問を選択してください</option>
                                            ${this.textQuestions.map(q => `
                                                <option value="${q.id}" ${questionId == q.id ? 'selected' : ''}>
                                                    ${q.label}
                                                </option>
                                            `).join('')}
                                        </select>
                                        <p class="text-sm text-gray-500 mt-1">表示する設問を選択してください</p>
                                    </div>
                                ` : `
                                    <div class="bg-red-50 border border-red-200 rounded-md p-4">
                                        <div class="flex">
                                            <div class="flex-shrink-0">
                                                <svg class="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd"/>
                                                </svg>
                                            </div>
                                            <div class="ml-3">
                                                <h3 class="text-sm font-medium text-red-800">
                                                    テキストタイプの設問が無いため設定できません
                                                </h3>
                                                <div class="mt-2 text-sm text-red-700">
                                                    <p>タイプ選択でGoogleクチコミを選択するか、テキストタイプの設問を持つアンケートを作成してください。</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                `}
                            ` : `
                                <div class="bg-gray-50 border border-gray-200 rounded-md p-4">
                                    <div class="flex">
                                        <div class="flex-shrink-0">
                                            <svg class="h-5 w-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd"/>
                                            </svg>
                                        </div>
                                        <div class="ml-3">
                                            <h3 class="text-sm font-medium text-gray-800">
                                                表示設問の設定
                                            </h3>
                                            <div class="mt-2 text-sm text-gray-700">
                                                <p>アンケートタイプを選択した場合のみ設定可能です。</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            `}
                        </div>

                        <!-- 送信ボタン -->
                        <div class="border-t pt-6">
                            <button type="submit" 
                                    ${widgetType === 'survey' && !hasTextQuestions ? 'disabled' : ''}
                                    class="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 shadow-sm">
                                ${this.isLoading ? '保存中...' : (hasSettings ? '更新する' : '設定する')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    }
}

// グローバルに公開（クラス）
window.WidgetsPage = WidgetsPage;