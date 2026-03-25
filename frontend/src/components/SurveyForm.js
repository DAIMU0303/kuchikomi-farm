class SurveyForm {
    constructor() {
        this.currentStep = 1;
        this.formData = {
            store_name: '',
            title: '',
            top_image_url: '',
            top_message: '',
            complete_message: '',
            gbp_link_1: '',
            gbp_link_2: '',
            questions: []
        };
        this.errors = {};
        this.questionTypes = {};
        this.customQuestionCounter = 0;
        this.enabledFixedQuestions = new Set(); // 使用中の固定設問を管理
        
        // 固定設問の定義
        this.fixedQuestionTypes = [
            { key: 'name', label: '名前', description: 'お客様のお名前を入力してください' },
            { key: 'gender', label: '性別', description: '性別を選択してください' },
            { key: 'age', label: '年齢', description: '年齢層を選択してください' },
            { key: 'recommend', label: 'おすすめするか', description: 'このサービスをおすすめしますか？' },
            { key: 'star', label: '星評価', description: '5段階で評価してください' },
            { key: 'email', label: 'メールアドレス', description: 'メールアドレスを入力してください' }
        ];
    }

    async init() {
        await this.loadQuestionTypes();
        this.render();
        this.bindEvents();
    }

    resetForm() {
        // フォームデータをリセット
        this.formData = {
            store_name: '',
            title: '',
            top_image_url: '',
            top_message: '',
            complete_message: '',
            gbp_link_1: '',
            gbp_link_2: '',
            questions: []
        };
        this.errors = {};
        this.currentStep = 1;
        this.customQuestionCounter = 0;
        this.enabledFixedQuestions.clear();
    }

    loadSurveyDataForCopy(survey) {
        // コピーしたアンケートデータをフォームに設定
        this.formData = {
            store_name: survey.store_name,
            title: `${survey.title} (コピー)`,
            top_image_url: survey.top_image_url || '',
            top_message: survey.top_message || '',
            complete_message: survey.complete_message || '',
            gbp_link_1: survey.gbp_link_1 || '',
            gbp_link_2: survey.gbp_link_2 || '',
            questions: survey.questions || []
        };
        
        // 使用中の固定設問を設定
        this.enabledFixedQuestions.clear();
        if (survey.questions) {
            survey.questions.forEach(question => {
                if (Object.keys(this.questionTypes.fixed_types || {}).includes(question.question_type)) {
                    this.enabledFixedQuestions.add(question.question_type);
                }
            });
        }
        
        // フォームを再レンダリング
        this.render();
        this.bindEvents();
    }

    async loadQuestionTypes() {
        try {
            const response = await fetch(`${window.apiConfig.baseUrl}/surveys/question-types`, {
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include'
            });
            const data = await response.json();
            this.questionTypes = data.question_types || {};
        } catch (error) {
            console.error('設問タイプの取得に失敗しました:', error);
            this.questionTypes = {};
        }
    }

    render() {
        const container = document.getElementById('survey-form-container');
        if (!container) return;

        container.innerHTML = `
            <div class="max-w-4xl mx-auto">
                <!-- ステップインジケーター -->
                <div class="mb-8">
                    <div class="flex items-center justify-center">
                        <div class="flex items-center space-x-4">
                            <div class="flex items-center ${this.currentStep >= 1 ? 'text-green-600' : 'text-gray-400'}">
                                <div class="rounded-full transition duration-500 ease-in-out h-8 w-8 py-1 border-2 ${this.currentStep >= 1 ? 'border-green-600 bg-green-600' : 'border-gray-300 bg-white'} flex items-center justify-center">
                                    <span class="${this.currentStep >= 1 ? 'text-white' : 'text-gray-500'} font-medium text-sm">1</span>
                                </div>
                                <span class="ml-2 font-medium">基本情報</span>
                            </div>
                            <div class="flex-auto border-t-2 transition duration-500 ease-in-out ${this.currentStep >= 2 ? 'border-green-600' : 'border-gray-300'} w-16"></div>
                            <div class="flex items-center ${this.currentStep >= 2 ? 'text-green-600' : 'text-gray-400'}">
                                <div class="rounded-full transition duration-500 ease-in-out h-8 w-8 py-1 border-2 ${this.currentStep >= 2 ? 'border-green-600 bg-green-600' : 'border-gray-300 bg-white'} flex items-center justify-center">
                                    <span class="${this.currentStep >= 2 ? 'text-white' : 'text-gray-500'} font-medium text-sm">2</span>
                                </div>
                                <span class="ml-2 font-medium">設問設定</span>
                            </div>
                            <div class="flex-auto border-t-2 transition duration-500 ease-in-out ${this.currentStep >= 3 ? 'border-green-600' : 'border-gray-300'} w-16"></div>
                            <div class="flex items-center ${this.currentStep >= 3 ? 'text-green-600' : 'text-gray-400'}">
                                <div class="rounded-full transition duration-500 ease-in-out h-8 w-8 py-1 border-2 ${this.currentStep >= 3 ? 'border-green-600 bg-green-600' : 'border-gray-300 bg-white'} flex items-center justify-center">
                                    <span class="${this.currentStep >= 3 ? 'text-white' : 'text-gray-500'} font-medium text-sm">3</span>
                                </div>
                                <span class="ml-2 font-medium">確認</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- フォーム内容 -->
                <div class="bg-white rounded-xl shadow-lg border border-green-100 p-8">
                    ${this.renderStep()}
                </div>

                <!-- ナビゲーションボタン -->
                <div class="flex justify-between mt-8">
                    ${this.currentStep > 1 ? `
                        <button id="prev-btn" class="bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 shadow-sm">
                            戻る
                        </button>
                    ` : `
                        <button id="cancel-btn" class="bg-gray-500 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 shadow-sm">
                            作成を中止
                        </button>
                    `}
                    
                    <button id="next-btn" class="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 shadow-sm">
                        ${this.currentStep === 3 ? '作成する' : '次へ'}
                    </button>
                </div>
            </div>
        `;
    }

    renderStep() {
        switch (this.currentStep) {
            case 1:
                return this.renderBasicInfo();
            case 2:
                return this.renderQuestions();
            case 3:
                return this.renderConfirmation();
            default:
                return '';
        }
    }

    renderBasicInfo() {
        return `
            <div>
                <h2 class="text-2xl font-bold text-gray-900 mb-6">アンケート基本情報</h2>
                
                <div class="space-y-6">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">店舗名 *</label>
                        <input type="text" id="store_name" value="${this.formData.store_name}" 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">
                        ${this.errors.store_name ? `<p class="text-red-500 text-sm mt-1">${this.errors.store_name}</p>` : ''}
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">アンケートタイトル *</label>
                        <input type="text" id="title" value="${this.formData.title}" 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">
                        ${this.errors.title ? `<p class="text-red-500 text-sm mt-1">${this.errors.title}</p>` : ''}
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">トップ画像URL</label>
                        <input type="url" id="top_image_url" value="${this.formData.top_image_url}" 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">トップメッセージ</label>
                        <textarea id="top_message" rows="3" 
                                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">${this.formData.top_message}</textarea>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">完了メッセージ</label>
                        <textarea id="complete_message" rows="3" 
                                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">${this.formData.complete_message}</textarea>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">GBPリンク1</label>
                        <input type="url" id="gbp_link_1" value="${this.formData.gbp_link_1}" 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">GBPリンク2</label>
                        <input type="url" id="gbp_link_2" value="${this.formData.gbp_link_2}" 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent">
                    </div>
                </div>
            </div>
        `;
    }

    renderQuestions() {
        return `
            <div>
                <h2 class="text-2xl font-bold text-gray-900 mb-6">設問設定</h2>
                
                <!-- 固定設問 -->
                <div class="mb-8">
                    <h3 class="text-lg font-semibold text-gray-900 mb-4">基本項目（使用する項目を選択）</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        ${this.renderFixedQuestions()}
                    </div>
                </div>

                <!-- カスタム設問 -->
                <div>
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-lg font-semibold text-gray-900">カスタム設問</h3>
                        <button id="add-question-btn" class="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200 shadow-sm">
                            設問を追加
                        </button>
                    </div>
                    
                    <div id="custom-questions-container" class="space-y-4">
                        ${this.renderCustomQuestions()}
                    </div>
                </div>
            </div>
        `;
    }

    renderFixedQuestions() {
        return this.fixedQuestionTypes.map(type => {
            const question = this.formData.questions.find(q => q.question_type === type.key);
            const isEnabled = this.enabledFixedQuestions.has(type.key);
            const currentLabel = question ? question.label : type.description;
            
            return `
                <div class="border border-gray-200 rounded-lg p-4 ${isEnabled ? 'border-green-500 bg-green-50' : 'opacity-60'}">
                    <div class="flex items-center justify-between">
                        <div class="flex-1">
                            <h4 class="font-medium text-gray-900">${type.label}</h4>
                            <div class="mt-2">
                                <label class="block text-sm font-medium text-gray-700 mb-1">設問ラベル</label>
                                <input type="text" 
                                       value="${currentLabel}" 
                                       placeholder="${type.description}"
                                       class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent ${isEnabled ? '' : 'bg-gray-100 cursor-not-allowed'}"
                                       data-fixed-question-type="${type.key}"
                                       ${isEnabled ? '' : 'disabled'}>
                            </div>
                        </div>
                        <label class="relative inline-flex items-center cursor-pointer ml-4">
                            <input type="checkbox" class="sr-only peer" data-question-type="${type.key}" ${isEnabled ? 'checked' : ''}>
                            <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                        </label>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderCustomQuestions() {
        const customQuestions = this.formData.questions.filter(q => 
            !Object.keys(this.questionTypes.fixed_types || {}).includes(q.question_type)
        );

        if (customQuestions.length === 0) {
            return `
                <div class="text-center py-8 text-gray-500">
                    <p>カスタム設問がありません</p>
                    <p class="text-sm">「設問を追加」ボタンから設問を追加してください</p>
                </div>
            `;
        }

        return customQuestions.map((question, index) => this.renderCustomQuestion(question, index)).join('');
    }

    renderCustomQuestion(question, index) {
        return `
            <div class="border border-gray-200 rounded-lg p-4" data-question-index="${index}">
                <div class="flex justify-between items-start mb-4">
                    <h4 class="font-medium text-gray-900">カスタム設問 ${index + 1}</h4>
                    <button class="text-red-500 hover:text-red-700" onclick="surveyForm.removeCustomQuestion(${index})">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </div>
                
                <div class="space-y-4">
                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">設問タイプ</label>
                        <select class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" data-field="question_type" data-question-index="${index}">
                            <option value="">選択してください</option>
                            <option value="radio" ${question.question_type === 'radio' ? 'selected' : ''}>ラジオボタン</option>
                            <option value="select" ${question.question_type === 'select' ? 'selected' : ''}>プルダウン</option>
                            <option value="checkbox" ${question.question_type === 'checkbox' ? 'selected' : ''}>チェックボックス</option>
                            <option value="text" ${question.question_type === 'text' ? 'selected' : ''}>自由記述</option>
                        </select>
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700 mb-2">設問ラベル</label>
                        <input type="text" value="${question.label || ''}" 
                               class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" 
                               data-field="label" data-question-index="${index}">
                    </div>

                    ${this.renderQuestionOptions(question, index)}
                </div>
            </div>
        `;
    }

    renderQuestionOptions(question, index) {
        if (!['radio', 'select', 'checkbox'].includes(question.question_type)) {
            return '';
        }

        const options = question.options || [''];
        return `
            <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">選択肢</label>
                <div class="space-y-2" data-options-container>
                    ${options.map((option, optionIndex) => `
                        <div class="flex items-center space-x-2">
                            <input type="text" value="${option}" 
                                   class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent" 
                                   data-option-index="${optionIndex}" data-question-index="${index}">
                            <button type="button" class="text-red-500 hover:text-red-700" onclick="surveyForm.removeOption(${index}, ${optionIndex})">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                                </svg>
                            </button>
                        </div>
                    `).join('')}
                </div>
                <button type="button" class="mt-2 text-green-600 hover:text-green-700 text-sm" onclick="surveyForm.addOption(${index})">
                    + 選択肢を追加
                </button>
            </div>
        `;
    }

    renderConfirmation() {
        return `
            <div>
                <h2 class="text-2xl font-bold text-gray-900 mb-6">確認</h2>
                
                <div class="space-y-6">
                    <div>
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">基本情報</h3>
                        <div class="bg-gray-50 rounded-lg p-4 space-y-2">
                            <div><strong>店舗名:</strong> ${this.formData.store_name}</div>
                            <div><strong>アンケートタイトル:</strong> ${this.formData.title}</div>
                            ${this.formData.top_image_url ? `<div><strong>トップ画像URL:</strong> ${this.formData.top_image_url}</div>` : ''}
                            ${this.formData.top_message ? `<div><strong>トップメッセージ:</strong> ${this.formData.top_message}</div>` : ''}
                            ${this.formData.complete_message ? `<div><strong>完了メッセージ:</strong> ${this.formData.complete_message}</div>` : ''}
                        </div>
                    </div>

                    <div>
                        <h3 class="text-lg font-semibold text-gray-900 mb-4">設問</h3>
                        <div class="space-y-2">
                            ${this.renderOrderedQuestions()}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderOrderedQuestions() {
        // 固定設問の順序を定義
        const fixedOrder = ['name', 'gender', 'age', 'recommend', 'star', 'email'];
        
        // 固定設問を順序通りに並べる
        const fixedQuestions = [];
        for (const type of fixedOrder) {
            const question = this.formData.questions.find(q => q.question_type === type);
            if (question) {
                fixedQuestions.push(question);
            }
        }
        
        // カスタム設問を取得
        const customQuestions = this.formData.questions.filter(q => 
            !Object.keys(this.questionTypes.fixed_types || {}).includes(q.question_type)
        );
        
        // 固定設問 + カスタム設問の順序で表示
        const allQuestions = [...fixedQuestions, ...customQuestions];
        
        return allQuestions.map((question, index) => `
            <div class="bg-gray-50 rounded-lg p-4">
                <div class="font-medium">設問 ${index + 1}: ${question.label}</div>
                <div class="text-sm text-gray-600">タイプ: ${this.getQuestionTypeLabel(question.question_type)}</div>
                ${this.renderQuestionOptionsForConfirmation(question)}
            </div>
        `).join('');
    }

    renderQuestionOptionsForConfirmation(question) {
        if (!question.options || question.options.length === 0) {
            return '';
        }

        // 選択肢がオブジェクトの場合はラベルを表示
        const optionLabels = question.options.map(option => {
            if (typeof option === 'object' && option.label) {
                return option.label;
            } else if (typeof option === 'object' && option.value !== undefined) {
                return option.value;
            } else {
                return option;
            }
        });

        return `<div class="text-sm text-gray-600">選択肢: ${optionLabels.join(', ')}</div>`;
    }

    getQuestionTypeLabel(type) {
        const labels = {
            'name': '名前',
            'gender': '性別',
            'age': '年齢',
            'recommend': 'おすすめするか',
            'star': '星評価',
            'email': 'メールアドレス',
            'radio': 'ラジオボタン',
            'select': 'プルダウン',
            'checkbox': 'チェックボックス',
            'text': '自由記述'
        };
        return labels[type] || type;
    }

    bindEvents() {
        // ナビゲーションボタン
        const nextBtn = document.getElementById('next-btn');
        const prevBtn = document.getElementById('prev-btn');
        const cancelBtn = document.getElementById('cancel-btn');

        if (nextBtn) {
            nextBtn.addEventListener('click', () => this.handleNext());
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', () => this.handlePrev());
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => {
                if (confirm('アンケート作成を中止しますか？')) {
                    window.location.hash = '#surveys';
                }
            });
        }

        // フォーム入力の監視
        this.bindFormEvents();
    }

    bindFormEvents() {
        if (this.currentStep === 1) {
            this.bindBasicInfoEvents();
        } else if (this.currentStep === 2) {
            this.bindQuestionsEvents();
        }
    }

    bindBasicInfoEvents() {
        const fields = ['store_name', 'title', 'top_image_url', 'top_message', 'complete_message', 'gbp_link_1', 'gbp_link_2'];
        fields.forEach(field => {
            const element = document.getElementById(field);
            if (element) {
                element.addEventListener('input', (e) => {
                    this.formData[field] = e.target.value;
                });
            }
        });
    }

    bindQuestionsEvents() {
        // 固定設問のトグル
        document.querySelectorAll('[data-question-type]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.toggleFixedQuestion(e.target.dataset.questionType, e.target.checked);
            });
        });

        // 固定設問ラベルの編集
        document.querySelectorAll('[data-fixed-question-type]').forEach(input => {
            input.addEventListener('input', (e) => {
                const questionType = e.target.dataset.fixedQuestionType;
                const question = this.formData.questions.find(q => q.question_type === questionType);
                if (question) {
                    question.label = e.target.value;
                }
            });
        });

        // 設問追加ボタン
        const addBtn = document.getElementById('add-question-btn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.addCustomQuestion());
        }

        // カスタム設問の入力監視
        this.bindCustomQuestionEvents();
    }

    bindCustomQuestionEvents() {
        // 設問タイプの変更
        document.querySelectorAll('[data-field="question_type"]').forEach(select => {
            select.addEventListener('change', (e) => {
                const questionIndex = parseInt(e.target.dataset.questionIndex);
                const customQuestions = this.getCustomQuestions();
                if (customQuestions[questionIndex]) {
                    customQuestions[questionIndex].question_type = e.target.value;
                    this.updateFormDataQuestions();
                    this.render();
                    this.bindEvents();
                }
            });
        });

        // 設問ラベルの変更
        document.querySelectorAll('[data-field="label"]').forEach(input => {
            input.addEventListener('input', (e) => {
                const questionIndex = parseInt(e.target.dataset.questionIndex);
                const customQuestions = this.getCustomQuestions();
                if (customQuestions[questionIndex]) {
                    customQuestions[questionIndex].label = e.target.value;
                    this.updateFormDataQuestions();
                }
            });
        });

        // 選択肢の変更
        document.querySelectorAll('[data-option-index]').forEach(input => {
            input.addEventListener('input', (e) => {
                const questionIndex = parseInt(e.target.dataset.questionIndex);
                const optionIndex = parseInt(e.target.dataset.optionIndex);
                const customQuestions = this.getCustomQuestions();
                if (customQuestions[questionIndex] && customQuestions[questionIndex].options) {
                    customQuestions[questionIndex].options[optionIndex] = e.target.value;
                    this.updateFormDataQuestions();
                }
            });
        });
    }

    getCustomQuestions() {
        return this.formData.questions.filter(q => 
            !Object.keys(this.questionTypes.fixed_types || {}).includes(q.question_type)
        );
    }

    updateFormDataQuestions() {
        const fixedQuestions = this.formData.questions.filter(q => 
            Object.keys(this.questionTypes.fixed_types || {}).includes(q.question_type)
        );
        const customQuestions = this.getCustomQuestions();
        this.formData.questions = [...fixedQuestions, ...customQuestions];
    }

    toggleFixedQuestion(type, enabled) {
        if (enabled) {
            // 使用中に追加
            this.enabledFixedQuestions.add(type);
            
            // 固定設問を追加（既存のラベルがあれば保持、なければ初期値）
            const existingQuestion = this.formData.questions.find(q => q.question_type === type);
            const typeConfig = this.fixedQuestionTypes.find(t => t.key === type);
            
            if (!existingQuestion) {
                const question = {
                    question_type: type,
                    label: typeConfig ? typeConfig.description : '',
                    is_required: true,
                    options: this.getFixedQuestionOptions(type)
                };
                this.formData.questions.push(question);
            }
        } else {
            // 使用中から削除
            this.enabledFixedQuestions.delete(type);
        }
        
        this.render();
        this.bindEvents();
    }

    getFixedQuestionOptions(type) {
        const options = {
            'gender': ['男性', '女性', 'その他'],
            'age': ['10代以下', '20代', '30代', '40代', '50代', '60代', '70代以上'],
            'recommend': ['おすすめ', 'おすすめしない'],
            'star': ['1', '2', '3', '4', '5']
        };
        return options[type] || [];
    }

    addCustomQuestion() {
        const question = {
            question_type: '',
            label: '',
            options: [''],
            is_required: false
        };
        this.formData.questions.push(question);
        this.customQuestionCounter++;
        this.render();
        this.bindEvents();
    }

    removeCustomQuestion(index) {
        const customQuestions = this.getCustomQuestions();
        if (customQuestions[index]) {
            const questionToRemove = customQuestions[index];
            this.formData.questions = this.formData.questions.filter(q => q !== questionToRemove);
            this.render();
            this.bindEvents();
        }
    }

    addOption(questionIndex) {
        const customQuestions = this.getCustomQuestions();
        if (customQuestions[questionIndex] && customQuestions[questionIndex].options) {
            customQuestions[questionIndex].options.push('');
            this.updateFormDataQuestions();
            this.render();
            this.bindEvents();
        }
    }

    removeOption(questionIndex, optionIndex) {
        const customQuestions = this.getCustomQuestions();
        if (customQuestions[questionIndex] && customQuestions[questionIndex].options) {
            customQuestions[questionIndex].options.splice(optionIndex, 1);
            this.updateFormDataQuestions();
            this.render();
            this.bindEvents();
        }
    }

    async handleNext() {
        if (this.currentStep === 1) {
            if (this.validateBasicInfo()) {
                this.currentStep = 2;
                this.render();
                this.bindEvents();
            }
        } else if (this.currentStep === 2) {
            if (this.validateQuestions()) {
                this.currentStep = 3;
                this.render();
                this.bindEvents();
            }
        } else if (this.currentStep === 3) {
            await this.createSurvey();
        }
    }

    handlePrev() {
        if (this.currentStep > 1) {
            this.currentStep--;
            this.render();
            this.bindEvents();
        }
    }

    validateBasicInfo() {
        this.errors = {};
        
        if (!this.formData.store_name.trim()) {
            this.errors.store_name = '店舗名は必須です';
        }
        
        if (!this.formData.title.trim()) {
            this.errors.title = 'アンケートタイトルは必須です';
        }

        if (Object.keys(this.errors).length > 0) {
            this.render();
            this.bindEvents();
            return false;
        }

        return true;
    }

    validateQuestions() {
        if (this.formData.questions.length === 0) {
            alert('少なくとも1つの設問が必要です');
            return false;
        }

        // 固定設問のバリデーション
        const fixedQuestions = this.formData.questions.filter(q => 
            Object.keys(this.questionTypes.fixed_types || {}).includes(q.question_type)
        );
        
        for (let i = 0; i < fixedQuestions.length; i++) {
            const question = fixedQuestions[i];
            if (!question.label.trim()) {
                const questionTypeLabels = {
                    'name': '名前',
                    'gender': '性別',
                    'age': '年齢',
                    'recommend': 'おすすめするか',
                    'star': '星評価',
                    'email': 'メールアドレス'
                };
                const typeLabel = questionTypeLabels[question.question_type] || question.question_type;
                alert(`${typeLabel}の設問ラベルを入力してください`);
                return false;
            }
        }

        // カスタム設問のバリデーション
        const customQuestions = this.getCustomQuestions();
        for (let i = 0; i < customQuestions.length; i++) {
            const question = customQuestions[i];
            
            if (!question.question_type) {
                alert(`カスタム設問${i + 1}のタイプを選択してください`);
                return false;
            }
            
            if (!question.label.trim()) {
                alert(`カスタム設問${i + 1}のラベルを入力してください`);
                return false;
            }

            if (['radio', 'select', 'checkbox'].includes(question.question_type)) {
                if (!question.options || question.options.length === 0) {
                    alert(`カスタム設問${i + 1}の選択肢を入力してください`);
                    return false;
                }
            }
        }

        return true;
    }

    async createSurvey() {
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
                method: 'POST',
                headers: headers,
                credentials: 'include',
                body: JSON.stringify(this.formData)
            });

            const result = await response.json();

            if (response.ok) {
                alert('アンケートを作成しました');
                // アンケート一覧ページに戻る
                window.location.hash = '#surveys';
            } else {
                if (result.errors) {
                    alert('エラー: ' + result.errors.join('\n'));
                } else {
                    alert('アンケートの作成に失敗しました');
                }
            }
        } catch (error) {
            console.error('アンケート作成エラー:', error);
            alert('アンケートの作成に失敗しました');
        }
    }
}

// グローバルに公開
window.surveyForm = new SurveyForm(); 