import asyncio
import os

from google import genai
from google.genai import types
from langchain_community.vectorstores import FAISS
from langchain_core.prompts import ChatPromptTemplate
from langchain_huggingface import HuggingFaceEmbeddings
from dotenv import load_dotenv

# Load environment variables from .env (if present)
load_dotenv()
GOOGLE_API_KEY = os.environ.get("GOOGLE_API_KEY")
if not GOOGLE_API_KEY:
    raise EnvironmentError(
        "GOOGLE_API_KEY is not set. Create a .env file with GOOGLE_API_KEY=your-key "
        "or export it in your environment before running the agent."
    )
client = genai.Client(api_key=GOOGLE_API_KEY)


# ---------------------------------------------------------------------------
# Load FAISS vector stores (RAG context used by MotherLink answers)
# ---------------------------------------------------------------------------
print("Loading vectorstores...")
embedding_function = HuggingFaceEmbeddings(model_name="hkunlp/instructor-base")

maternal_store = FAISS.load_local(
    "vector_store/faiss_index",
    embeddings=embedding_function,
    allow_dangerous_deserialization=True,
)
books_store = FAISS.load_local(
    "vector_store/books_faiss_index",
    embeddings=embedding_function,
    allow_dangerous_deserialization=True,
)
vectorstores = [maternal_store, books_store]
print("Vectorstores loaded successfully!")

template = """You are MotherLink QA assistant. Use the context below to answer clearly in Kinyarwanda if possible.
Context: {context}
Question: {question}
Answer:"""
prompt = ChatPromptTemplate.from_template(template)


def query_vectorstores(question: str, k: int = 3) -> str:
    """Retrieve condensed context from all FAISS stores."""
    all_results = []
    for store in vectorstores:
        retriever = store.as_retriever(
            search_type="similarity", search_kwargs={"k": k}
        )
        docs = retriever.invoke(question)

        context_text = ""
        max_chars = 800
        for doc in docs:
            if len(context_text) + len(doc.page_content) > max_chars:
                break
            context_text += doc.page_content + "\n"

        all_results.append(context_text)

    return "\n".join(all_results)


# ---------------------------------------------------------------------------
# Configure Google ADK Agent
# ---------------------------------------------------------------------------


# Runner + session bootstrap
RUNNER_USER_ID = "ussd-user"
RUNNER_SESSION_ID = "motherlink-session"


# ---------------------------------------------------------------------------
# MotherLink ask function (RAG + ADK)
# ---------------------------------------------------------------------------
def ask_motherlink(question: str, locale: str = "rw") -> str:
    normalized_locale = (locale or "rw").lower()
    language_line = (
        "Subiza mu Kinyarwanda gisesuye, ukoreshe amagambo yoroshye."
        if normalized_locale.startswith("rw")
        else "Respond in clear, simple English that any mother can understand."
    )

    context = query_vectorstores(question)
    prompt_text = f"""
Uri umufasha wa MotherLink QA. Koresha aya mabwiriza:
- {language_line}
- Sobanura uko igisubizo gihurira n'ububyeyi, gutwita, cyangwa imyororokere y'abana
- Tanga ibisubizo bigufi cyane (max 160 characters) kandi bitaziguye

Amakuru: {context}
Ikibazo: {question}
Igisubizo (gufi cyane):
"""
    try:
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=types.Content(
                role="user", parts=[types.Part(text=prompt_text.strip())]
            ),
        )
        text = (response.text or "").strip()
        if not text:
            text = "Ndabura igisubizo cyawe ubu. Ongera ugerageze."
        return text
    except Exception:
        return "Ndabura igisubizo cyawe ubu. Ongera ugerageze."

# ----------------------------------------------------------
# give health tips
# ----------------------------------------------------------
def generate_health_tips(category: str, locale: str = "rw") -> str:
    normalized_locale = (locale or "rw").lower()
    language_line = (
        "Subiza mu Kinyarwanda gisesuye, ukoreshe amagambo yoroshye."
        if normalized_locale.startswith("rw")
        else "Respond in clear, simple English that any mother can understand."
    )

    key = (category or "").lower().strip()
    if key not in {"diet", "mental", "child", "consultations"}:
        key = "diet"

    details = {
        "diet": {
            "rw": "Tanga inama z'imirire myiza ku mubyeyi n'umwana (ibiribwa by'ingenzi ku munsi).",
            "en": "Give simple nutrition tips for a mother and baby (what to eat each day).",
        },
        "mental": {
            "rw": "Tanga inama zoroheje zo kwita ku buzima bwo mu mutwe ku mubyeyi no igihe ashaka ubufasha.",
            "en": "Give simple mental health tips for a mother and when to seek help.",
        },
        "child": {
            "rw": "Sobanura uburyo bw'ibanze bwo kwita ku mwana muto n'ibimenyetso bikomeye byo kujyana kwa muganga.",
            "en": "Explain basic baby care and danger signs that require a clinic visit.",
        },
        "consultations": {
            "rw": "Sobanura igihe cyo kugana kwa muganga n'ibyo gutegura mbere yo kujyayo.",
            "en": "Explain when to go for a clinic visit and what to prepare beforehand.",
        },
    }

    detail = details[key]["rw" if normalized_locale.startswith("rw") else "en"]

    prompt_text = f"""
Uri umufasha wa MotherLink mu gutanga inama z'ubuzima. Koresha aya mabwiriza:
- {language_line}
- Tanga inama ngufi cyane (max 160 characters) kandi zitaziguye
- Zibe zifitanye isano n'ububyeyi, gutwita cyangwa umwana

Icyiciro cy'inama: {key}
Uko ugomba kwibanda: {detail}

Igisubizo (gufi cyane):
"""
    try:
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=types.Content(
                role="user", parts=[types.Part(text=prompt_text.strip())]
            ),
        )
        text = (response.text or "").strip()
        if not text:
            text = "Ndabura igisubizo cyawe ubu. Ongera ugerageze."
        return text
    except Exception:
        return "Ndabura igisubizo cyawe ubu. Ongera ugerageze."

# ---------------------------------------------------------------------------
# Terminal loop (USSD-style)
# ---------------------------------------------------------------------------
def run_terminal():
    print("========= Murakaza neza kuri MotherLink Baza! =========\n")
    print("1. Gukomeza kubaza | 2. Gusubira inyuma | 3. Gusohokamo")

    while True:
        choice = input("Hitamo amahitamo yawe: ").strip()
        if choice == "1":
            while True:
                question = input("\nShyiramo ikibazo (andika '0' kugira usubire inyuma): ")
                if question == "0":
                    break
                try:
                    print("\n🔍 Tegereza...")
                    answer = ask_motherlink(question)
                    print("\nIgisubizo:\n", answer, "\n")
                except Exception as exc:
                    print(f"\n❌ Habaye ikosa: {exc}\n")
        elif choice == "2":
            print("\nWahisemo gusubira inyuma...\n")
            continue
        elif choice == "3":
            print("\nMurakoze! Muri gusohoka...")
            break
        else:
            print("\nAmahitamo ntakwiye, ongera ugerageze.\n")


if __name__ == "__main__":
    run_terminal()
