# Kuchifam Backend API

FlaskベースのバックエンドAPIサーバーです。Supabaseを使用した認証機能を提供します。

## 環境別の構成

### ローカル環境（開発用）
- **ファイル**: `app.py`
- **構成**: Blueprintベースの完全な機能
- **起動**: `./run.bat`
    - 仮想環境起動のみ: `source kf-test/Scripts/activate`

## プロジェクト構造

```
backend/
├── app.py                 # ローカル用（Blueprint構成）
├── wsgi.py               # Render用（単一ファイル）
├── config.py             # アプリケーション設定
├── requirements.txt      # Python依存関係
├── run.bat              # Windows用起動スクリプト
├── auth/                 # 認証機能blueprint（ローカル用）
├── surveys/              # アンケート機能blueprint（ローカル用）
├── widgets/              # ウィジェット機能blueprint（ローカル用）
├── survey_results/        # アンケート結果blueprint（ローカル用）
├── public_surveys/        # 公開アンケートblueprint（ローカル用）
├── services/             # ビジネスロジック（ローカル用）
├── utils/                # ユーティリティ（ローカル用）
└── sql/                  # SQLスキーマファイル
```

## 開発ガイド

### ローカル開発
```bash
cd backend
python app.py
```

## アーキテクチャ

### レイヤー分離
- **プレゼンテーション層** (`views.py`): HTTPリクエスト/レスポンス処理
- **ビジネスロジック層** (`services/`): ビジネスルールと処理ロジック
- **データアクセス層** (`utils/`): 外部サービス（Supabase）との連携

### 設計原則
- **関心の分離**: ビジネスロジックとHTTP処理を分離
- **単一責任**: 各クラス・関数は一つの責任のみを持つ
- **依存性注入**: 外部サービスは`utils/`で管理し、必要に応じて注入
- **エラーハンドリング**: 統一されたエラーレスポンス形式を使用

この構造により、機能の追加や保守が容易になり、スケーラブルなアプリケーション開発が可能になります。
