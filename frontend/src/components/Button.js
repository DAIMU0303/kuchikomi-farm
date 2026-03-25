// ボタンコンポーネント
class Button {
    constructor() {
        this.variants = {
            primary: 'bg-green-600 hover:bg-green-700 text-white',
            secondary: 'bg-gray-500 hover:bg-gray-600 text-white',
            danger: 'bg-red-500 hover:bg-red-600 text-white',
            outline: 'bg-transparent border border-green-600 text-green-600 hover:bg-green-50',
            ghost: 'bg-transparent text-green-600 hover:bg-green-50'
        };
        
        this.sizes = {
            sm: 'px-3 py-1.5 text-sm',
            md: 'px-4 py-2 text-sm',
            lg: 'px-6 py-3 text-base',
            xl: 'px-8 py-4 text-lg'
        };
    }

    // ボタンをレンダリング
    render({
        text = '',
        variant = 'primary',
        size = 'md',
        onClick = null,
        type = 'button',
        disabled = false,
        fullWidth = false,
        className = '',
        icon = null
    }) {
        const baseClasses = 'font-medium rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2';
        const variantClasses = this.variants[variant] || this.variants.primary;
        const sizeClasses = this.sizes[size] || this.sizes.md;
        const widthClasses = fullWidth ? 'w-full' : '';
        const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer';
        
        const classes = `${baseClasses} ${variantClasses} ${sizeClasses} ${widthClasses} ${disabledClasses} ${className}`.trim();
        
        const iconElement = icon ? `<span class="mr-2">${icon}</span>` : '';
        
        return `
            <button 
                type="${type}"
                class="${classes}"
                ${onClick ? `onclick="${onClick}"` : ''}
                ${disabled ? 'disabled' : ''}
            >
                ${iconElement}${text}
            </button>
        `;
    }

    // プライマリボタン
    primary(text, options = {}) {
        return this.render({ text, variant: 'primary', ...options });
    }

    // セカンダリボタン
    secondary(text, options = {}) {
        return this.render({ text, variant: 'secondary', ...options });
    }

    // 危険ボタン
    danger(text, options = {}) {
        return this.render({ text, variant: 'danger', ...options });
    }

    // アウトラインボタン
    outline(text, options = {}) {
        return this.render({ text, variant: 'outline', ...options });
    }

    // ゴーストボタン
    ghost(text, options = {}) {
        return this.render({ text, variant: 'ghost', ...options });
    }
}

// グローバルにボタンコンポーネントを初期化
window.buttonComponent = new Button(); 