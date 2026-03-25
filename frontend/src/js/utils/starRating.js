// 星評価の共通ユーティリティ

// 表示専用の星評価
export function renderStarDisplay(rating, size = 'w-5 h-5') {
    const filledStars = Math.floor(rating);
    let stars = '';
    
    for (let i = 1; i <= 5; i++) {
        const isFilled = i <= filledStars;
        const colorClass = isFilled ? 'star-filled' : 'star-empty';
        stars += `
            <svg class="${size} ${colorClass}" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
            </svg>
        `;
    }
    return stars;
}

// インタラクティブな星評価
export function renderStarInput(selectedValue, name = 'star_filter', size = 'w-6 h-6') {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        const checked = i <= selectedValue ? 'checked' : '';
        const color = i <= selectedValue ? 'star-filled' : 'star-empty';
        stars += `
            <label class="cursor-pointer">
                <input type="radio" name="${name}" value="${i}" ${checked} class="hidden">
                <svg class="${size} ${color} hover:star-hover transition-colors" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/>
                </svg>
            </label>
        `;
    }
    return stars;
}
