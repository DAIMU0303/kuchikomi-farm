"""
公開アンケート用のAPIエンドポイント
"""
from flask import jsonify, request, current_app, render_template_string, redirect, url_for
from . import public_surveys_bp
from .services import PublicSurveyService
from services.widget_service import WidgetService
from .utils import decrypt_user_id


@public_surveys_bp.route('/widget/<encrypted_user_id>', methods=['GET'])
def get_public_widget_settings(encrypted_user_id):
    """
    認証なしでウィジェット設定を取得
    
    Args:
        encrypted_user_id: 暗号化されたユーザーID
    
    Returns:
        ウィジェット設定のJSON
    """
    try:
        # ユーザーIDを復号化
        user_id = decrypt_user_id(encrypted_user_id)
        
        # サービスロールクライアントを使用してRLSをバイパス
        from utils.supabase_client import get_supabase_service_client
        supabase = get_supabase_service_client()
        
        # ウィジェット設定を取得
        response = supabase.table('review_widgets') \
            .select('*') \
            .eq('user_id', user_id) \
            .single() \
            .execute()
        
        if not response.data:
            return jsonify({'error': 'ウィジェット設定が見つかりません'}), 404
        
        return jsonify({
            'settings': response.data,
            'message': 'ウィジェット設定を取得しました'
        })
        
    except ValueError:
        return jsonify({'error': '無効なユーザーIDです'}), 400
    except Exception as e:
        current_app.logger.error(f"Error getting public widget settings: {e}")
        return jsonify({'error': 'ウィジェット設定の取得に失敗しました'}), 500


@public_surveys_bp.route('/survey/<encrypted_user_id>', methods=['GET'])
def get_public_survey(encrypted_user_id):
    """
    公開アンケート画面を表示
    
    Args:
        encrypted_user_id: 暗号化されたユーザーID
    
    Returns:
        アンケート画面のHTML
    """
    try:
        service = PublicSurveyService()
        survey = service.get_latest_survey_by_user_id(encrypted_user_id)
        
        if not survey:
            return render_template_string("""
                <!DOCTYPE html>
                <html lang="ja">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>アンケートが見つかりません</title>
                    <script src="https://cdn.tailwindcss.com"></script>
                </head>
                <body class="bg-gray-50 min-h-screen flex items-center justify-center">
                    <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center max-w-md">
                        <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg class="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                        </div>
                        <h2 class="text-xl font-semibold text-gray-900 mb-2">アンケートが見つかりません</h2>
                        <p class="text-gray-600">このアンケートは存在しないか、削除されています。</p>
                    </div>
                </body>
                </html>
            """)
        
        # アンケート画面のHTMLを生成（セッション管理なし）
        return render_survey_html(survey, 1, encrypted_user_id)
        
    except Exception as e:
        current_app.logger.error(f"Error getting public survey: {e}")
        return render_template_string("""
            <!DOCTYPE html>
            <html lang="ja">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>エラー</title>
                <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body class="bg-gray-50 min-h-screen flex items-center justify-center">
                <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center max-w-md">
                    <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg class="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
                        </svg>
                    </div>
                    <h2 class="text-xl font-semibold text-gray-900 mb-2">エラーが発生しました</h2>
                    <p class="text-gray-600">アンケートの読み込みに失敗しました。しばらく時間をおいて再度お試しください。</p>
                </div>
            </body>
            </html>
        """)


@public_surveys_bp.route('/survey/<encrypted_user_id>/page/<int:page>', methods=['GET'])
def get_survey_page(encrypted_user_id, page):
    """
    アンケートの特定ページを表示
    
    Args:
        encrypted_user_id: 暗号化されたユーザーID
        page: ページ番号
    
    Returns:
        アンケートページのHTML
    """
    try:
        service = PublicSurveyService()
        survey = service.get_latest_survey_by_user_id(encrypted_user_id)
        
        if not survey:
            return redirect(url_for('public_surveys.get_public_survey', encrypted_user_id=encrypted_user_id))
        
        return render_survey_html(survey, page, encrypted_user_id)
        
    except Exception as e:
        current_app.logger.error(f"Error getting survey page: {e}")
        return redirect(url_for('public_surveys.get_public_survey', encrypted_user_id=encrypted_user_id))


@public_surveys_bp.route('/survey/<encrypted_user_id>/submit', methods=['POST'])
def submit_survey_response(encrypted_user_id):
    """
    公開アンケートの回答を送信
    
    Args:
        encrypted_user_id: 暗号化されたユーザーID
    
    Returns:
        送信結果
    """
    try:
        data = request.get_json()
        if not data or 'answers' not in data:
            return jsonify({'error': '回答データが必要です'}), 400
        
        answers = data['answers']
        if not isinstance(answers, dict):
            return jsonify({'error': '回答データの形式が不正です'}), 400
        
        service = PublicSurveyService()
        success = service.submit_survey_response(encrypted_user_id, answers)
        
        if success:
            return jsonify({
                'message': '回答を送信しました',
                'success': True
            })
        else:
            return jsonify({'error': '回答の送信に失敗しました'}), 500
            
    except Exception as e:
        current_app.logger.error(f"Error submitting public survey response: {e}")
        return jsonify({'error': '回答の送信に失敗しました'}), 500


def render_survey_html(survey, page=1, encrypted_user_id=None):
    """
    アンケート画面のHTMLを生成
    
    Args:
        survey: アンケートデータ
        page: ページ番号
        encrypted_user_id: 暗号化されたユーザーID
    
    Returns:
        アンケート画面のHTML
    """
    # 基本的なアンケート画面のHTMLテンプレート
    html_template = """
    <!DOCTYPE html>
    <html lang="ja">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>{{ survey.title }}</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <script>
            tailwind.config = {
                theme: {
                    extend: {
                        colors: {
                            primary: {
                                50: '#f0fdf4',
                                100: '#dcfce7',
                                200: '#bbf7d0',
                                300: '#86efac',
                                400: '#4ade80',
                                500: '#22c55e',
                                600: '#16a34a',
                                700: '#15803d',
                                800: '#166534',
                                900: '#14532d',
                            }
                        }
                    }
                }
            }
        </script>
    </head>
    <body class="bg-gray-50 min-h-screen">
        <div id="app" class="min-h-screen flex flex-col">
            <!-- ヘッダー（固定） -->
            <header class="bg-white shadow-sm border-b border-gray-200 py-4 px-4">
                <div class="container mx-auto max-w-2xl">
                    <h1 class="text-lg font-semibold text-gray-900 text-center">
                        {{ survey.store_name }} お客様アンケート
                    </h1>
                </div>
            </header>

            <!-- メインコンテンツ -->
            <main class="flex-1 container mx-auto px-4 py-8 max-w-2xl">
                <!-- ローディング表示 -->
                <div id="loading" class="flex justify-center items-center py-12">
                    <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
                </div>

                <!-- エラー表示 -->
                <div id="error" class="hidden bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
                    <div class="flex">
                        <div class="flex-shrink-0">
                            <svg class="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
                            </svg>
                        </div>
                        <div class="ml-3">
                            <h3 class="text-sm font-medium text-red-800" id="error-title">エラーが発生しました</h3>
                            <div class="mt-2 text-sm text-red-700" id="error-message"></div>
                        </div>
                    </div>
                </div>

                <!-- 回答画面 -->
                <div id="answer-page" class="hidden">
                    <!-- アンケート基本情報 -->
                    <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                        <div id="survey-header">
                            <!-- 画像がある場合 -->
                            <div id="survey-image" class="hidden mb-4">
                                <img id="survey-image-src" class="w-full h-48 object-cover rounded-lg" alt="アンケート画像">
                            </div>
                            
                            <!-- タイトル -->
                            <h2 id="survey-title" class="text-2xl font-bold text-gray-900 mb-4">{{ survey.title }}</h2>
                            
                            <!-- メッセージ -->
                            <div id="survey-message" class="hidden text-gray-600 mb-4"></div>
                        </div>
                    </div>

                    <!-- アンケートフォーム -->
                    <form id="survey-form">
                        <div id="questions-container" class="mb-6">
                            <!-- 設問がここに動的に追加される -->
                        </div>

                        <!-- 回答確認ボタン -->
                        <button type="submit" id="confirm-btn" class="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200 shadow-sm">
                            回答確認
                        </button>
                    </form>
                </div>

                <!-- 確認画面 -->
                <div id="confirm-page" class="hidden">
                    <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                        <h2 class="text-2xl font-bold text-gray-900 mb-6">回答内容の確認</h2>
                        <div id="confirm-answers" class="space-y-4">
                            <!-- 確認内容がここに動的に追加される -->
                        </div>
                    </div>
                    
                    <div class="flex space-x-4">
                        <button id="back-btn" class="flex-1 bg-gray-600 hover:bg-gray-700 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200 shadow-sm">
                            修正する
                        </button>
                        <button id="submit-btn" class="flex-1 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-6 rounded-lg transition-colors duration-200 shadow-sm">
                            送信する
                        </button>
                    </div>
                </div>

                <!-- 完了画面 -->
                <div id="completion-page" class="hidden">
                    <div class="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
                        <div class="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg class="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                            </svg>
                        </div>
                        <h2 class="text-xl font-semibold text-gray-900 mb-2">ご協力ありがとうございました！</h2>
                        
                        <!-- パターン1用の完了メッセージ -->
                        <div id="completion-message" class="hidden text-gray-600 mb-6"></div>
                        
                        <!-- パターン1用の自動遷移メッセージ -->
                        <div id="auto-redirect-message" class="hidden text-sm text-gray-500 mb-6">
                            5秒後に自動でGoogleレビューページに移動します<br>
                            （※投稿は任意です）
                        </div>
                        
                        <!-- Googleレビューボタン -->
                        <div id="gbp-links" class="space-y-3">
                            <a id="gbp-link-1" href="#" target="_blank" rel="noopener noreferrer" class="hidden inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200">
                                Googleでクチコミを投稿する
                            </a>
                        </div>
                    </div>
                </div>
            </main>

            <!-- フッター（固定） -->
            <footer class="bg-white shadow-sm border-t border-gray-200 py-4 px-4 mt-auto">
                <div class="container mx-auto max-w-2xl">
                    <p class="text-center text-sm text-gray-600">
                        © 2025 クチコミファーム All rights reserved.
                    </p>
                </div>
            </footer>
        </div>

        <script>
            // アンケートデータ
            const surveyData = {{ survey | tojson }};
            const currentPage = {{ page }};
            const encryptedUserId = '{{ encrypted_user_id }}';
            
            class PublicSurvey {
                constructor() {
                    this.survey = surveyData;
                    this.currentPage = currentPage;
                    this.encryptedUserId = encryptedUserId;
                    this.apiBaseUrl = window.location.hostname === 'localhost' 
                        ? 'http://localhost:5000' 
                        : '';
                    this.storageKey = `survey_${encryptedUserId}`;
                }

                async init() {
                    // 保存された回答データを復元
                    this.restoreAnswers();
                    this.renderSurvey();
                }

                // localStorageから回答データを復元
                restoreAnswers() {
                    try {
                        const savedData = localStorage.getItem(this.storageKey);
                        if (savedData) {
                            const data = JSON.parse(savedData);
                            // 保存された回答をフォームに復元
                            this.restoreFormData(data.answers || {});
                        }
                    } catch (error) {
                        console.error('Error restoring answers:', error);
                    }
                }

                // フォームデータを復元
                restoreFormData(answers) {
                    Object.keys(answers).forEach(questionId => {
                        const answer = answers[questionId];
                        const inputName = `question_${questionId}`;
                        
                        if (answer) {
                            const input = document.querySelector(`[name="${inputName}"]`);
                            if (input) {
                                if (input.type === 'checkbox') {
                                    // チェックボックスの場合、複数選択を復元
                                    const values = answer.split(', ');
                                    values.forEach(value => {
                                        const checkbox = document.querySelector(`[name="${inputName}"][value="${value}"]`);
                                        if (checkbox) checkbox.checked = true;
                                    });
                                } else if (input.type === 'radio') {
                                    // ラジオボタンの場合
                                    const radio = document.querySelector(`[name="${inputName}"][value="${answer}"]`);
                                    if (radio) radio.checked = true;
                                } else {
                                    // テキスト入力の場合
                                    input.value = answer;
                                }
                            }
                            
                            // recommend設問の理由も復元
                            const reasonKey = `reason_${questionId}`;
                            if (answers[reasonKey]) {
                                const reasonInput = document.querySelector(`[name="${reasonKey}"]`);
                                if (reasonInput) {
                                    reasonInput.value = answers[reasonKey];
                                    // 理由入力欄を表示
                                    const reasonContainer = document.getElementById(`reason-container-${questionId}`);
                                    if (reasonContainer) reasonContainer.classList.remove('hidden');
                                }
                            }
                        }
                    });
                }

                renderSurvey() {
                    if (!this.survey) return;

                    // ヘッダー情報を設定
                    this.setHeaderInfo();
                    
                    // 設問を表示
                    this.renderQuestions();
                    
                    // フォームイベントを設定
                    this.bindFormEvents();
                    
                    // 回答画面を表示
                    document.getElementById('answer-page').classList.remove('hidden');
                    document.getElementById('loading').classList.add('hidden');
                }

                setHeaderInfo() {
                    // 画像
                    if (this.survey.top_image_url) {
                        const imageEl = document.getElementById('survey-image');
                        const imageSrcEl = document.getElementById('survey-image-src');
                        imageSrcEl.src = this.survey.top_image_url;
                        imageEl.classList.remove('hidden');
                    }

                    // メッセージ
                    if (this.survey.top_message) {
                        const messageEl = document.getElementById('survey-message');
                        messageEl.textContent = this.survey.top_message;
                        messageEl.classList.remove('hidden');
                    }
                }

                renderQuestions() {
                    const container = document.getElementById('questions-container');
                    container.innerHTML = '';

                    this.survey.questions.forEach((question, index) => {
                        const questionEl = this.createQuestionElement(question, index);
                        container.appendChild(questionEl);
                    });
                }

                createQuestionElement(question, index) {
                    const div = document.createElement('div');
                    div.className = 'bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-4';
                    div.setAttribute('data-question-id', question.id);
                    
                    const isRequired = question.is_required ? ' *' : '';
                    const questionNumber = index + 1;
                    
                    div.innerHTML = `
                        <div class="mb-4">
                            <label class="block text-sm font-medium text-gray-700 mb-2">
                                ${questionNumber}. ${question.label}${isRequired}
                            </label>
                            ${this.createInputElement(question, index)}
                        </div>
                    `;
                    
                    return div;
                }

                createInputElement(question, index) {
                    const questionType = question.question_type;
                    
                    switch (questionType) {
                        case 'text':
                            return `<input type="text" name="question_${question.id}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" ${question.is_required ? 'required' : ''}>`;
                        
                        case 'email':
                            return `<input type="email" name="question_${question.id}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" ${question.is_required ? 'required' : ''}>`;
                        
                        case 'radio':
                            return this.createRadioOptions(question);
                        
                        case 'select':
                            return this.createSelectOptions(question);
                        
                        case 'checkbox':
                            return this.createCheckboxOptions(question);
                        
                        case 'name':
                            return `<input type="text" name="question_${question.id}" placeholder="お名前" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" ${question.is_required ? 'required' : ''}>`;
                        
                        case 'gender':
                            return this.createGenderOptions(question);
                        
                        case 'age':
                            return this.createAgeOptions(question);
                        
                        case 'recommend':
                            return this.createRecommendOptions(question);
                        
                        case 'star':
                            return this.createStarOptions(question);
                        
                        default:
                            return `<input type="text" name="question_${question.id}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" ${question.is_required ? 'required' : ''}>`;
                    }
                }

                createRadioOptions(question) {
                    const options = question.options || [];
                    return options.map(option => `
                        <label class="flex items-center mb-2">
                            <input type="radio" name="question_${question.id}" value="${option}" class="mr-2" ${question.is_required ? 'required' : ''}>
                            <span class="text-sm text-gray-700">${option}</span>
                        </label>
                    `).join('');
                }

                createSelectOptions(question) {
                    const options = question.options || [];
                    const optionsHtml = options.map(option => `<option value="${option}">${option}</option>`).join('');
                    return `<select name="question_${question.id}" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" ${question.is_required ? 'required' : ''}>
                        <option value="">選択してください</option>
                        ${optionsHtml}
                    </select>`;
                }

                createCheckboxOptions(question) {
                    const options = question.options || [];
                    return options.map(option => `
                        <label class="flex items-center mb-2">
                            <input type="checkbox" name="question_${question.id}" value="${option}" class="mr-2">
                            <span class="text-sm text-gray-700">${option}</span>
                        </label>
                    `).join('');
                }

                createGenderOptions(question) {
                    const options = question.options;
                    return options.map(option => `
                        <label class="flex items-center mb-2">
                            <input type="radio" name="question_${question.id}" value="${option}" class="mr-2" ${question.is_required ? 'required' : ''}>
                            <span class="text-sm text-gray-700">${option}</span>
                        </label>
                    `).join('');
                }

                createAgeOptions(question) {
                    const options = question.options;
                    return options.map(option => `
                        <label class="flex items-center mb-2">
                            <input type="radio" name="question_${question.id}" value="${option}" class="mr-2" ${question.is_required ? 'required' : ''}>
                            <span class="text-sm text-gray-700">${option}</span>
                        </label>
                    `).join('');
                }

                createRecommendOptions(question) {
                    const options = question.options || ['おすすめ', 'おすすめしない'];
                    return `
                        <div class="space-y-2">
                            ${options.map(option => `
                                <label class="flex items-center">
                                    <input type="radio" name="question_${question.id}" value="${option}" class="mr-2" ${question.is_required ? 'required' : ''}>
                                    <span class="text-sm text-gray-700">${option}</span>
                                </label>
                            `).join('')}
                        </div>
                        <!-- 理由入力欄（おすすめしない場合のみ表示） -->
                        <div id="reason-container-${question.id}" class="hidden mt-3">
                            <label class="block text-sm font-medium text-gray-700 mb-2">
                                おすすめしない理由
                            </label>
                            <textarea name="reason_${question.id}" rows="3" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500" placeholder="理由を入力してください"></textarea>
                        </div>
                    `;
                }

                createStarOptions(question) {
                    const options = question.options;
                    return `
                        <div class="flex space-x-4">
                            ${options.map(option => `
                                <label class="flex items-center">
                                    <input type="radio" name="question_${question.id}" value="${option}" class="mr-1" ${question.is_required ? 'required' : ''}>
                                    <span class="text-lg">${'★'.repeat(option)}</span>
                                </label>
                            `).join('')}
                        </div>
                    `;
                }

                bindFormEvents() {
                    const form = document.getElementById('survey-form');
                    form.addEventListener('submit', (e) => this.handleFormSubmit(e));
                    
                    // recommend設問の動的表示
                    this.bindRecommendEvents();
                    
                    // 回答変更時に自動保存
                    this.bindAutoSaveEvents();
                }

                // 回答変更時の自動保存
                bindAutoSaveEvents() {
                    this.survey.questions.forEach(question => {
                        const inputName = `question_${question.id}`;
                        const inputs = document.querySelectorAll(`[name="${inputName}"]`);
                        
                        inputs.forEach(input => {
                            input.addEventListener('change', () => {
                                this.saveAnswers();
                            });
                        });
                        
                        // recommend設問の理由入力欄も監視
                        if (question.question_type === 'recommend') {
                            const reasonInput = document.querySelector(`[name="reason_${question.id}"]`);
                            if (reasonInput) {
                                reasonInput.addEventListener('input', () => {
                                    this.saveAnswers();
                                });
                            }
                        }
                    });
                }

                // 回答データをlocalStorageに保存
                saveAnswers() {
                    try {
                        const answers = this.collectAnswers();
                        const data = {
                            answers: answers,
                            timestamp: Date.now()
                        };
                        localStorage.setItem(this.storageKey, JSON.stringify(data));
                    } catch (error) {
                        console.error('Error saving answers:', error);
                    }
                }

                bindRecommendEvents() {
                    this.survey.questions.forEach(question => {
                        if (question.question_type === 'recommend') {
                            const radioButtons = document.querySelectorAll(`input[name="question_${question.id}"]`);
                            radioButtons.forEach(radio => {
                                radio.addEventListener('change', (e) => {
                                    this.toggleReasonInput(question.id, e.target.value);
                                });
                            });
                        }
                    });
                }

                toggleReasonInput(questionId, value) {
                    const reasonContainer = document.getElementById(`reason-container-${questionId}`);
                    if (value === 'おすすめしない') {
                        reasonContainer.classList.remove('hidden');
                    } else {
                        reasonContainer.classList.add('hidden');
                    }
                }

                async handleFormSubmit(e) {
                    e.preventDefault();
                    
                    // バリデーション実行
                    if (!this.validateForm()) {
                        return;
                    }
                    
                    // 確認画面に遷移
                    this.showConfirmPage();
                }

                validateForm() {
                    let isValid = true;
                    
                    // エラーメッセージをクリア
                    this.clearValidationErrors();
                    
                    this.survey.questions.forEach(question => {
                        const inputName = `question_${question.id}`;
                        const input = document.querySelector(`[name="${inputName}"]`);
                        
                        if (question.is_required) {
                            let hasValue = false;
                            
                            if (question.question_type === 'checkbox') {
                                const checkboxes = document.querySelectorAll(`[name="${inputName}"]:checked`);
                                hasValue = checkboxes.length > 0;
                            } else if (question.question_type === 'radio') {
                                const radio = document.querySelector(`[name="${inputName}"]:checked`);
                                hasValue = radio !== null;
                            } else {
                                hasValue = input && input.value.trim() !== '';
                            }
                            
                            if (!hasValue) {
                                this.showValidationError(question.id, 'この項目は必須です');
                                isValid = false;
                            }
                        }
                    });
                    
                    return isValid;
                }

                clearValidationErrors() {
                    const errorElements = document.querySelectorAll('.validation-error');
                    errorElements.forEach(el => el.remove());
                }

                showValidationError(questionId, message) {
                    const questionContainer = document.querySelector(`[data-question-id="${questionId}"]`);
                    if (questionContainer) {
                        const errorDiv = document.createElement('div');
                        errorDiv.className = 'validation-error text-red-600 text-sm mt-1';
                        errorDiv.textContent = message;
                        questionContainer.appendChild(errorDiv);
                    }
                }

                showConfirmPage() {
                    // 回答画面を非表示
                    document.getElementById('answer-page').classList.add('hidden');
                    
                    // 確認画面を表示
                    document.getElementById('confirm-page').classList.remove('hidden');
                    
                    // 確認内容を表示
                    this.renderConfirmAnswers();
                    
                    // 確認画面のイベントを設定
                    this.bindConfirmEvents();
                }

                renderConfirmAnswers() {
                    const container = document.getElementById('confirm-answers');
                    container.innerHTML = '';
                    
                    this.survey.questions.forEach(question => {
                        const answer = this.getAnswerValue(question);
                        const confirmEl = this.createConfirmElement(question, answer);
                        container.appendChild(confirmEl);
                    });
                }

                getAnswerValue(question) {
                    const inputName = `question_${question.id}`;
                    
                    if (question.question_type === 'checkbox') {
                        const checkboxes = document.querySelectorAll(`[name="${inputName}"]:checked`);
                        return Array.from(checkboxes).map(cb => cb.value).join(', ');
                    } else if (question.question_type === 'radio' || question.question_type === 'recommend' || question.question_type === 'star' || question.question_type === 'age' || question.question_type === 'gender') {
                        const radio = document.querySelector(`[name="${inputName}"]:checked`);
                        return radio ? radio.value : '';
                    } else {
                        const input = document.querySelector(`[name="${inputName}"]`);
                        return input ? input.value : '';
                    }
                }

                createConfirmElement(question, answer) {
                    const div = document.createElement('div');
                    div.className = 'bg-gray-50 rounded-lg p-4';
                    
                    let answerText = answer || '未回答';
                    if (question.question_type === 'recommend' && answer === 'おすすめしない') {
                        const reasonInput = document.querySelector(`[name="reason_${question.id}"]`);
                        const reason = reasonInput ? reasonInput.value : '';
                        answerText = `おすすめしない${reason ? ` (理由: ${reason})` : ''}`;
                    }
                    
                    div.innerHTML = `
                        <div class="font-medium text-gray-900 mb-1">${question.label}</div>
                        <div class="text-gray-600">${answerText}</div>
                    `;
                    
                    return div;
                }

                bindConfirmEvents() {
                    // 既存のイベントリスナーを削除
                    const backBtn = document.getElementById('back-btn');
                    const submitBtn = document.getElementById('submit-btn');
                    
                    // 既存のリスナーを削除（クローンして新しい要素に置き換え）
                    const newBackBtn = backBtn.cloneNode(true);
                    const newSubmitBtn = submitBtn.cloneNode(true);
                    backBtn.parentNode.replaceChild(newBackBtn, backBtn);
                    submitBtn.parentNode.replaceChild(newSubmitBtn, submitBtn);
                    
                    // 修正するボタン
                    newBackBtn.addEventListener('click', () => {
                        this.showAnswerPage();
                    });
                    
                    // 送信するボタン
                    newSubmitBtn.addEventListener('click', () => {
                        this.submitAnswers();
                    });
                }

                showAnswerPage() {
                    // 確認画面を非表示
                    document.getElementById('confirm-page').classList.add('hidden');
                    
                    // 回答画面を表示
                    document.getElementById('answer-page').classList.remove('hidden');
                }

                async submitAnswers() {
                    try {
                        this.showLoading(true);
                        
                        const answers = this.collectAnswers();
                        
                        const response = await fetch(`${this.apiBaseUrl}/public/survey/${this.encryptedUserId}/submit`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({ answers })
                        });
                        
                        if (!response.ok) {
                            throw new Error('回答の送信に失敗しました');
                        }
                        
                        // 送信成功後、localStorageから回答データを削除
                        localStorage.removeItem(this.storageKey);
                        
                        this.showCompletionPage();
                    } catch (error) {
                        console.error('Error submitting survey:', error);
                        this.showError('エラーが発生しました', 'ネットワークエラーが発生しました。もう一度お試しください。');
                    } finally {
                        this.showLoading(false);
                    }
                }

                collectAnswers() {
                    const answers = {};
                    
                    this.survey.questions.forEach(question => {
                        const inputName = `question_${question.id}`;
                        
                        if (question.question_type === 'checkbox') {
                            const checkboxes = document.querySelectorAll(`[name="${inputName}"]:checked`);
                            const values = Array.from(checkboxes).map(cb => cb.value);
                            answers[question.id] = values.join(', ');
                        } else if (question.question_type === 'radio' || question.question_type === 'recommend' || question.question_type === 'star' || question.question_type === 'age' || question.question_type === 'gender') {
                            const radio = document.querySelector(`[name="${inputName}"]:checked`);
                            answers[question.id] = radio ? radio.value : '';
                        } else {
                            const input = document.querySelector(`[name="${inputName}"]`);
                            answers[question.id] = input ? input.value : '';
                        }
                        
                        // recommend設問の場合、理由も保存
                        if (question.question_type === 'recommend') {
                            const reasonInput = document.querySelector(`[name="reason_${question.id}"]`);
                            if (reasonInput && reasonInput.value.trim()) {
                                answers[`reason_${question.id}`] = reasonInput.value.trim();
                            }
                        }
                    });
                    
                    return answers;
                }

                showCompletionPage() {
                    // 確認画面を非表示
                    document.getElementById('confirm-page').classList.add('hidden');
                    
                    // 完了画面を表示
                    document.getElementById('completion-page').classList.remove('hidden');
                    
                    // 完了画面の設定
                    this.setupCompletionPage();
                }

                setupCompletionPage() {
                    // recommend設問の値をチェック
                    const recommendQuestion = this.survey.questions.find(q => q.question_type === 'recommend');
                    const recommendValue = recommendQuestion ? this.getAnswerValue(recommendQuestion) : null;
                    
                    if (recommendValue === 'おすすめしない') {
                        // パターン2: おすすめしない場合
                        this.showCompletionPattern2();
                    } else {
                        // パターン1: 通常の場合
                        this.showCompletionPattern1();
                    }
                }

                showCompletionPattern1() {
                    // 完了メッセージを表示
                    const messageEl = document.getElementById('completion-message');
                    if (this.survey.complete_message) {
                        messageEl.textContent = this.survey.complete_message;
                        messageEl.classList.remove('hidden');
                    }
                    
                    // 自動遷移メッセージを表示
                    document.getElementById('auto-redirect-message').classList.remove('hidden');
                    
                    // GBPリンクを設定
                    if (this.survey.gbp_link_1) {
                        const link1 = document.getElementById('gbp-link-1');
                        link1.href = this.survey.gbp_link_1;
                        link1.classList.remove('hidden');
                        
                        // 5秒後に自動遷移
                        setTimeout(() => {
                            window.open(this.survey.gbp_link_1, '_blank');
                        }, 5000);
                    }
                }

                showCompletionPattern2() {
                    // 完了メッセージは非表示
                    document.getElementById('completion-message').classList.add('hidden');
                    document.getElementById('auto-redirect-message').classList.add('hidden');
                    
                    // GBPリンクを設定
                    if (this.survey.gbp_link_1) {
                        const link1 = document.getElementById('gbp-link-1');
                        link1.href = this.survey.gbp_link_1;
                        link1.classList.remove('hidden');
                    }
                }

                showLoading(show) {
                    const loadingEl = document.getElementById('loading');
                    if (show) {
                        loadingEl.classList.remove('hidden');
                    } else {
                        loadingEl.classList.add('hidden');
                    }
                }

                showError(title, message) {
                    document.getElementById('loading').classList.add('hidden');
                    document.getElementById('answer-page').classList.add('hidden');
                    document.getElementById('confirm-page').classList.add('hidden');
                    document.getElementById('completion-page').classList.add('hidden');
                    
                    const errorEl = document.getElementById('error');
                    const titleEl = document.getElementById('error-title');
                    const messageEl = document.getElementById('error-message');
                    
                    titleEl.textContent = title;
                    messageEl.textContent = message;
                    errorEl.classList.remove('hidden');
                }
            }

            // アプリケーションを初期化
            document.addEventListener('DOMContentLoaded', () => {
                const app = new PublicSurvey();
                app.init();
            });
        </script>
    </body>
    </html>
    """
    
    return render_template_string(html_template, 
                                survey=survey, 
                                page=page, 
                                encrypted_user_id=encrypted_user_id) 