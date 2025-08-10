from pymongo import MongoClient
import os

# If using .env
# from dotenv import load_dotenv
# load_dotenv()

# Connection details
MONGO_URI = os.getenv("Mmongodb+srv://vrutikbhoir:EDUshield_AI@cluster0.mongodb.net/?retryWrites=true&w=majority")  # or hardcode your URI here
DB_NAME = os.getenv("cluster0")      # or hardcode your DB name here

try:
    client = MongoClient(MONGO_URI)
    
    # Ping the server to check connection
    client.admin.command('ping')
    print("✅ MongoDB connection successful!")
    
    # Access your database
    db = client[DB_NAME]
    print(f"Using database: {DB_NAME}")
    
except Exception as e:
    print("❌ MongoDB connection failed!")
    print("Error:", e)
