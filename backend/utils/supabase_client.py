from supabase.client import create_client, Client
import os
from config import Config

def get_supabase_client() -> Client:
    """Supabaseクライアントを取得"""
    supabase_url = Config.SUPABASE_URL
    supabase_key = Config.SUPABASE_ANON_KEY
    
    if not supabase_url or not supabase_key:
        raise ValueError("SUPABASE_URL and SUPABASE_ANON_KEY must be set in environment variables")
    
    return create_client(supabase_url, supabase_key)

def get_supabase_service_client() -> Client:
    """公開アンケート用のSupabaseサービスロールクライアントを取得"""
    supabase_url = Config.SUPABASE_URL
    supabase_service_key = Config.SUPABASE_SERVICE_KEY
    
    if not supabase_url or not supabase_service_key:
        raise ValueError("SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in environment variables")
    
    return create_client(supabase_url, supabase_service_key)

# グローバルなSupabaseクライアントインスタンス
supabase = get_supabase_client() 