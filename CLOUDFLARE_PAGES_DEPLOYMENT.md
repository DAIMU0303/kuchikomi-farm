# Cloudflare Pages デプロイ手順書

## 前提条件
- Cloudflareアカウント
- GitHubリポジトリへのアクセス権限
- バックエンド（Render）が稼働中

## デプロイ手順

### 1. Cloudflare Pagesプロジェクトの作成

1. [Cloudflare Dashboard](https://dash.cloudflare.com/)にログイン
2. 「Pages」を選択
3. 「Create a project」をクリック
4. 「Connect to Git」を選択
5. GitHubリポジトリを選択

### 2. ビルド設定

**Project name**: `kuchifam-frontend`

**Framework preset**: `Vite`

**Build command**: 
```bash
npm run build
```

**Build output directory**: 
```
frontend/dist
```

**Root directory**: 
```
frontend
```

### 3. 環境変数設定

Cloudflare Pages Dashboardで以下の環境変数を設定：

```
NODE_VERSION=18
```

### 4. デプロイ

1. 「Save and Deploy」をクリック
2. 初回ビルドが開始される
3. ビルド完了後、自動的にデプロイされる

### 5. カスタムドメイン設定（オプション）

1. Pages Dashboardで「Custom domains」を選択
2. 「Set up a custom domain」をクリック
3. ドメイン名を入力
4. DNS設定を完了

## ローカル開発

### 開発サーバー起動
```bash
cd frontend
npm run dev
```

### ビルド確認
```bash
cd frontend
npm run build
npm run preview
```

## トラブルシューティング

### ビルドエラー
- Node.jsバージョンを18に設定
- 依存関係を再インストール: `npm install`

### ルーティングエラー
- `_redirects`ファイルが正しく配置されているか確認
- SPAルーティング設定を確認

### API接続エラー
- バックエンド（Render）が稼働中か確認
- CORS設定を確認

## ファイル構成

```
frontend/
├── public/
│   ├── _redirects          # Cloudflare Pages用リダイレクト設定
│   └── survey.html         # 公開アンケートページ
├── src/
│   ├── main.js            # Viteエントリーポイント
│   ├── js/
│   │   └── config.js      # API設定
│   └── styles/
│       └── input.css      # Tailwind CSS
├── vite.config.js         # Vite設定
├── package.json           # 依存関係とスクリプト
└── dist/                  # ビルド出力（自動生成）

wrangler.toml              # Cloudflare Pages設定
```

## 注意事項

- バックエンドAPIは引き続きRenderで稼働
- フロントエンドのみCloudflare Pagesに移行
- 環境変数はCloudflare Pages Dashboardで管理
- ビルドはGitHub連携で自動実行
