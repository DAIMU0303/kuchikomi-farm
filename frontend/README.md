# クチコミファーム - フロントエンド

信頼できる口コミプラットフォーム「クチコミファーム」のフロントエンドアプリケーションです。

## 🎨 デザインコンセプト

- **ファームテーマ**: 緑色を基調とした自然で信頼感のあるデザイン
- **洗練されたUI**: モダンで使いやすいインターフェース
- **レスポンシブデザイン**: あらゆるデバイスに対応
- **アクセシビリティ**: 誰でも使いやすい設計

## 🚀 機能

### 認証機能
- ユーザーログイン
- 新規ユーザー登録
- ログアウト
- 認証状態管理

### UIコンポーネント
- **Header**: ナビゲーションヘッダー（ロゴ、メニュー）
- **Footer**: フッター（リンク、著作権情報）
- **Button**: 再利用可能なボタンコンポーネント
- **Input**: フォーム入力フィールド
- **Modal**: モーダルダイアログ

## 🛠️ 技術スタック

- **HTML5**: セマンティックなマークアップ
- **CSS3**: Tailwind CSS + カスタムスタイル
- **JavaScript**: バニラJS + コンポーネントベース設計
- **フォント**: Noto Sans JP（日本語対応）

## 📁 プロジェクト構造

```
frontend/
├── src/
│   ├── assets/
│   │   └── kuchifam-logo.png    # ロゴ画像
│   ├── components/
│   │   ├── Header.js            # ヘッダーコンポーネント
│   │   ├── Footer.js            # フッターコンポーネント
│   │   ├── Button.js            # ボタンコンポーネント
│   │   ├── Input.js             # 入力フィールドコンポーネント
│   │   ├── Modal.js             # モーダルコンポーネント
│   │   └── index.js             # コンポーネントエクスポート
│   ├── js/
│   │   ├── auth.js              # 認証管理
│   │   └── config.js            # 設定ファイル
│   └── styles/
│       └── input.css            # Tailwind CSS + カスタムスタイル
├── dist/
│   └── output.css               # ビルド済みCSS
├── index.html                   # メインHTMLファイル
├── tailwind.config.js           # Tailwind設定
└── package.json                 # 依存関係
```

## 🎨 カラーパレット

### メインカラー（緑）
- `farm-50`: #f0fdf4 (最も薄い緑)
- `farm-500`: #22c55e (メイングリーン)
- `farm-600`: #16a34a (ホバー用)
- `farm-900`: #14532d (最も濃い緑)

### アクセントカラー
- `emerald-400`: #34d399 (エメラルドグリーン)
- `emerald-600`: #059669 (濃いエメラルド)

## 🚀 セットアップ

### 前提条件
- Node.js (v14以上)
- npm

### インストール
```bash
npm install
```

### 開発サーバー起動
```bash
npm run dev
```

### CSSビルド
```bash
npm run build:css
```

### 本番ビルド
```bash
npm run build
```

## 📱 レスポンシブ対応

- **モバイル**: 320px以上
- **タブレット**: 768px以上
- **デスクトップ**: 1024px以上
- **大画面**: 1280px以上

## 🎯 コンポーネント使用例

### ボタンコンポーネント
```javascript
// プライマリボタン
window.buttonComponent.primary('ログイン', {
    onClick: 'handleLogin()',
    fullWidth: true
});

// セカンダリボタン
window.buttonComponent.secondary('キャンセル', {
    onClick: 'handleCancel()'
});
```

### 入力フィールドコンポーネント
```javascript
// メール入力
window.inputComponent.email('email', 'メールアドレス', {
    required: true,
    placeholder: 'your@email.com'
});
```

### モーダルコンポーネント
```javascript
// モーダル表示
window.modalComponent.show('myModal');

// モーダル非表示
window.modalComponent.close('myModal');
```

## 🔧 カスタマイズ

### カラーテーマの変更
`tailwind.config.js`の`colors`セクションを編集してカラーパレットを変更できます。

### フォントの変更
`tailwind.config.js`の`fontFamily`セクションでフォントを変更できます。

### アニメーションの追加
`src/styles/input.css`の`@keyframes`セクションに新しいアニメーションを追加できます。

## 📄 ライセンス

このプロジェクトはMITライセンスの下で公開されています。

## 🤝 コントリビューション

1. このリポジトリをフォーク
2. 機能ブランチを作成 (`git checkout -b feature/amazing-feature`)
3. 変更をコミット (`git commit -m 'Add some amazing feature'`)
4. ブランチにプッシュ (`git push origin feature/amazing-feature`)
5. プルリクエストを作成

## 📞 サポート

ご質問やご要望がございましたら、お気軽にお問い合わせください。 
