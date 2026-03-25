// 入力フィールドコンポーネント
class Input {
    constructor() {
        this.types = {
            text: 'text',
            email: 'email',
            password: 'password',
            number: 'number',
            tel: 'tel',
            url: 'url'
        };
    }

    // 入力フィールドをレンダリング
    render({
        id = '',
        name = '',
        type = 'text',
        label = '',
        placeholder = '',
        value = '',
        required = false,
        disabled = false,
        error = '',
        className = '',
        autocomplete = ''
    }) {
        const baseClasses = 'w-full px-3 py-2 border rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500';
        const errorClasses = error ? 'border-red-300 focus:ring-red-500 focus:border-red-500' : 'border-gray-300';
        const disabledClasses = disabled ? 'bg-gray-50 cursor-not-allowed' : 'bg-white';
        
        const classes = `${baseClasses} ${errorClasses} ${disabledClasses} ${className}`.trim();
        
        const errorElement = error ? `
            <p class="mt-1 text-sm text-red-600">${error}</p>
        ` : '';
        
        const labelElement = label ? `
            <label for="${id}" class="block text-sm font-medium text-gray-700 mb-1">
                ${label}${required ? ' <span class="text-red-500">*</span>' : ''}
            </label>
        ` : '';

        return `
            <div class="mb-4">
                ${labelElement}
                <input 
                    type="${type}"
                    id="${id}"
                    name="${name}"
                    placeholder="${placeholder}"
                    value="${value}"
                    ${required ? 'required' : ''}
                    ${disabled ? 'disabled' : ''}
                    ${autocomplete ? `autocomplete="${autocomplete}"` : ''}
                    class="${classes}"
                >
                ${errorElement}
            </div>
        `;
    }

    // テキスト入力
    text(id, label, options = {}) {
        return this.render({ id, label, type: 'text', ...options });
    }

    // メール入力
    email(id, label, options = {}) {
        return this.render({ id, label, type: 'email', ...options });
    }

    // パスワード入力
    password(id, label, options = {}) {
        return this.render({ id, label, type: 'password', ...options });
    }

    // 数値入力
    number(id, label, options = {}) {
        return this.render({ id, label, type: 'number', ...options });
    }

    // 電話番号入力
    tel(id, label, options = {}) {
        return this.render({ id, label, type: 'tel', ...options });
    }

    // URL入力
    url(id, label, options = {}) {
        return this.render({ id, label, type: 'url', ...options });
    }
}

// グローバルに入力コンポーネントを初期化
window.inputComponent = new Input(); 