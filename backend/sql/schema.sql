-- クチコミファーム - データベース初期化SQL
-- Supabase用 Migration Script

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- 1. USERS テーブル (Supabase Auth連携)
-- =============================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS設定
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- ユーザーは自分のデータのみアクセス可能
CREATE POLICY "Users can view own data" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON users
    FOR UPDATE USING (auth.uid() = id);

-- =============================================
-- 2. NOTIFICATIONS テーブル
-- =============================================
CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    link TEXT NOT NULL,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS設定 (全ユーザーが閲覧可能)
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All users can view notifications" ON notifications
    FOR SELECT USING (NOT is_deleted);

-- =============================================
-- 3. SURVEYS テーブル
-- =============================================
CREATE TABLE IF NOT EXISTS surveys (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    store_name TEXT NOT NULL,
    title TEXT NOT NULL,
    top_image_url TEXT,
    top_message TEXT,
    complete_message TEXT,
    gbp_link_1 TEXT,
    gbp_link_2 TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS設定
ALTER TABLE surveys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own surveys" ON surveys
    FOR ALL USING (auth.uid() = user_id);

-- インデックス
CREATE INDEX IF NOT EXISTS idx_surveys_user_id ON surveys(user_id);

-- =============================================
-- 4. SURVEY_QUESTIONS テーブル
-- =============================================
CREATE TABLE IF NOT EXISTS survey_questions (
    id SERIAL PRIMARY KEY,
    survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
    question_type TEXT NOT NULL,
    label TEXT NOT NULL,
    options JSONB,
    is_required BOOLEAN DEFAULT false,
    "order" INTEGER
);

-- RLS設定
ALTER TABLE survey_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage questions of own surveys" ON survey_questions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM surveys 
            WHERE surveys.id = survey_questions.survey_id 
            AND surveys.user_id = auth.uid()
        )
    );

-- インデックス
CREATE INDEX IF NOT EXISTS idx_survey_questions_survey_id ON survey_questions(survey_id);

-- =============================================
-- 5. SURVEY_RESPONSES テーブル
-- =============================================
CREATE TABLE IF NOT EXISTS survey_responses (
    id SERIAL PRIMARY KEY,
    survey_id INTEGER NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS設定 (レスポンスは匿名可能、オーナーのみ閲覧)
ALTER TABLE survey_responses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit responses" ON survey_responses
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Survey owners can view responses" ON survey_responses
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM surveys 
            WHERE surveys.id = survey_responses.survey_id 
            AND surveys.user_id = auth.uid()
        )
    );

-- インデックス
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_id ON survey_responses(survey_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_submitted_at ON survey_responses(submitted_at);

-- =============================================
-- 6. SURVEY_RESPONSE_ANSWERS テーブル
-- =============================================
CREATE TABLE IF NOT EXISTS survey_response_answers (
    id SERIAL PRIMARY KEY,
    response_id INTEGER NOT NULL REFERENCES survey_responses(id) ON DELETE CASCADE,
    question_id INTEGER NOT NULL REFERENCES survey_questions(id) ON DELETE CASCADE,
    answer TEXT
);

-- RLS設定
ALTER TABLE survey_response_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit answers" ON survey_response_answers
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Survey owners can view answers" ON survey_response_answers
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM survey_responses sr
            JOIN surveys s ON s.id = sr.survey_id
            WHERE sr.id = survey_response_answers.response_id 
            AND s.user_id = auth.uid()
        )
    );

-- インデックス
CREATE INDEX IF NOT EXISTS idx_survey_response_answers_response_id ON survey_response_answers(response_id);
CREATE INDEX IF NOT EXISTS idx_survey_response_answers_question_id ON survey_response_answers(question_id);

-- =============================================
-- 7. REVIEW_WIDGETS テーブル
-- =============================================
CREATE TABLE IF NOT EXISTS review_widgets (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    widget_type TEXT NOT NULL,
    is_fixed BOOLEAN DEFAULT false,
    fixed_items JSONB,
    star_filter INTEGER DEFAULT 1,
    keyword_filter TEXT,
    question_id INTEGER REFERENCES survey_questions(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS設定
ALTER TABLE review_widgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own review widgets" ON review_widgets
    FOR ALL USING (auth.uid() = user_id);

-- インデックス
CREATE INDEX IF NOT EXISTS idx_review_widgets_user_id ON review_widgets(user_id);
CREATE INDEX IF NOT EXISTS idx_review_widgets_widget_type ON review_widgets(widget_type);

-- =============================================
-- 8. GBP_PERFORMANCE_METRICS テーブル
-- =============================================
CREATE TABLE IF NOT EXISTS gbp_performance_metrics (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    location_id TEXT NOT NULL,
    year_month TEXT NOT NULL,
    impressions_desktop_maps INTEGER DEFAULT 0,
    impressions_desktop_search INTEGER DEFAULT 0,
    impressions_mobile_maps INTEGER DEFAULT 0,
    impressions_mobile_search INTEGER DEFAULT 0,
    direction_requests INTEGER DEFAULT 0,
    website_clicks INTEGER DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS設定
ALTER TABLE gbp_performance_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own performance metrics" ON gbp_performance_metrics
    FOR ALL USING (auth.uid() = user_id);

-- インデックス
CREATE INDEX IF NOT EXISTS idx_gbp_performance_metrics_user_id ON gbp_performance_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_gbp_performance_metrics_location_id ON gbp_performance_metrics(location_id);
CREATE INDEX IF NOT EXISTS idx_gbp_performance_metrics_year_month ON gbp_performance_metrics(year_month);

-- ユニーク制約 (同じユーザー・ロケーション・年月の重複を防ぐ)
CREATE UNIQUE INDEX IF NOT EXISTS idx_gbp_performance_unique 
    ON gbp_performance_metrics(user_id, location_id, year_month);

-- =============================================
-- 9. GBP_REVIEWS テーブル
-- =============================================
CREATE TABLE IF NOT EXISTS gbp_reviews (
    id SERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    location_id TEXT NOT NULL,
    reviewer_name TEXT,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    review_datetime TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS設定
ALTER TABLE gbp_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own reviews" ON gbp_reviews
    FOR ALL USING (auth.uid() = user_id);

-- インデックス
CREATE INDEX IF NOT EXISTS idx_gbp_reviews_user_id ON gbp_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_gbp_reviews_location_id ON gbp_reviews(location_id);
CREATE INDEX IF NOT EXISTS idx_gbp_reviews_rating ON gbp_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_gbp_reviews_review_datetime ON gbp_reviews(review_datetime);

-- =============================================
-- 10. 追加の制約とトリガー
-- =============================================

-- survey_questionsのwidget_type制約
ALTER TABLE review_widgets ADD CONSTRAINT check_widget_type 
    CHECK (widget_type IN ('google_review', 'survey'));

-- star_filterの制約
ALTER TABLE review_widgets ADD CONSTRAINT check_star_filter 
    CHECK (star_filter >= 1 AND star_filter <= 5);

-- survey_questionsのquestion_type制約（必要に応じて追加）
-- ALTER TABLE survey_questions ADD CONSTRAINT check_question_type 
--     CHECK (question_type IN ('text', 'select', 'radio', 'checkbox'));

-- =============================================
-- 11. 初期データ挿入（必要に応じて）
-- =============================================

-- 初期お知らせの挿入（例）
INSERT INTO notifications (title, link, is_deleted) VALUES
    ('GBP運用サポートアプリへようこそ', 'https://example.com/welcome', false),
    ('サービス開始のお知らせ', 'https://example.com/service-start', false)
ON CONFLICT DO NOTHING;

-- =============================================
-- 12. 関数とトリガー（オプション）
-- =============================================

-- ユーザー作成時の自動users挿入トリガー
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.users (id, email)
    VALUES (NEW.id, NEW.email);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Supabase Authのユーザー作成時にトリガー実行
CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- 完了メッセージ
-- =============================================
DO $$
BEGIN
    RAISE NOTICE 'GBP運用サポートアプリのデータベース初期化が完了しました。';
    RAISE NOTICE 'RLS (Row Level Security) がすべてのテーブルで有効になっています。';
    RAISE NOTICE 'Supabase Auth連携のトリガーが設定されました。';
END $$;
