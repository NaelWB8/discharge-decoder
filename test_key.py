from dotenv import load_dotenv
from google import genai

load_dotenv()  # reads GEMINI_API_KEY from .env
client = genai.Client()

interaction = client.interactions.create(
    model="gemini-3.8-flash",
    input="Reply with the word OK.",
)
print(interaction.output_text)
