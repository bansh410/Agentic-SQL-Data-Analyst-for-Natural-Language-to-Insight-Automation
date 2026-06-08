import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()

client = OpenAI(
    api_key=os.environ.get("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1"
)

try:
    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": "Say 'The Groq API is working!'"}]
    )
    print("SUCCESS: " + response.choices[0].message.content)
except Exception as e:
    print("ERROR: " + str(e))
