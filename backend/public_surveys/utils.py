"""
公開アンケート用の暗号化・復号化ユーティリティ
"""
import base64
import os
from Crypto.Cipher import AES
from Crypto.Util.Padding import pad, unpad
from flask import current_app


def encrypt_user_id(user_id: str) -> str:
    """
    ユーザーIDを暗号化する
    
    Args:
        user_id: 暗号化するユーザーID（UUID文字列）
    
    Returns:
        暗号化された文字列（base64エンコード）
    """
    try:
        # 設定からキーを取得
        key = current_app.config['SURVEY_ENCRYPTION_KEY'].encode('utf-8')
        
        # キーが32文字でない場合は調整
        if len(key) < 32:
            key = key.ljust(32, b'0')
        elif len(key) > 32:
            key = key[:32]
        
        # AES暗号化
        cipher = AES.new(key, AES.MODE_ECB)
        padded_data = pad(user_id.encode('utf-8'), AES.block_size)
        encrypted_data = cipher.encrypt(padded_data)
        
        # base64エンコード
        return base64.urlsafe_b64encode(encrypted_data).decode('utf-8')
    
    except Exception as e:
        current_app.logger.error(f"Error encrypting user_id: {e}")
        raise


def decrypt_user_id(encrypted_user_id: str) -> str:
    """
    暗号化されたユーザーIDを復号化する
    
    Args:
        encrypted_user_id: 暗号化されたユーザーID（base64エンコード）
    
    Returns:
        復号化されたユーザーID
    
    Raises:
        ValueError: 復号化に失敗した場合
    """
    try:
        # 設定からキーを取得
        key = current_app.config['SURVEY_ENCRYPTION_KEY'].encode('utf-8')
        
        # キーが32文字でない場合は調整
        if len(key) < 32:
            key = key.ljust(32, b'0')
        elif len(key) > 32:
            key = key[:32]
        
        # base64デコード
        encrypted_data = base64.urlsafe_b64decode(encrypted_user_id.encode('utf-8'))
        
        # AES復号化
        cipher = AES.new(key, AES.MODE_ECB)
        decrypted_data = cipher.decrypt(encrypted_data)
        user_id = unpad(decrypted_data, AES.block_size).decode('utf-8')
        
        return user_id
    
    except Exception as e:
        current_app.logger.error(f"Error decrypting user_id: {e}")
        raise ValueError("Invalid encrypted user ID") 