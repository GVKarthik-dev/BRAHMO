import os
from pathlib import Path
from supabase import create_client, Client
from dotenv import load_dotenv

# Resolve .env from the project root (two levels up from this file)
_here = Path(__file__).resolve()
_root_env = _here.parent.parent.parent / ".env"
load_dotenv(dotenv_path=_root_env)
# Also try local .env as fallback
load_dotenv()

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_ANON_KEY")

if not url or not key:
    raise ValueError("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY/ANON_KEY must be set in .env")

# Single instance of supabase client
supabase_client: Client = create_client(url, key)

def get_supabase() -> Client:
    return supabase_client
