"""
アンケート設問のタイプ定数定義
"""

# アンケートにつき1つまで、使用するかどうかを選択する種別
FIXED_QUESTION_TYPES = {
    'name': 'name',           # 名前
    'gender': 'gender',       # 性別
    'age': 'age',            # 年齢
    'recommend': 'recommend', # おすすめするか
    'star': 'star',          # 星評価
    'email': 'email'         # メールアドレス
}

# 何問でも追加で作成可能な種別
CUSTOM_QUESTION_TYPES = {
    'radio': 'radio',         # ラジオボタン
    'select': 'select',       # プルダウン
    'checkbox': 'checkbox',   # チェックボックス
    'text': 'text'           # 自由記述
}

# 全ての設問タイプ
ALL_QUESTION_TYPES = {**FIXED_QUESTION_TYPES, **CUSTOM_QUESTION_TYPES}
