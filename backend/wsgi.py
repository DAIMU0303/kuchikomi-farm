"""
Render用のWSGIエントリーポイント
既存のapp.pyを使用
"""
from app import create_app

app = create_app()

if __name__ == '__main__':
    app.run() 