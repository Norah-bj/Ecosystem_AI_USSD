# How to Run MotherLink QA Agent (Terminal UI)

This guide explains how to run the Python AI model that uses the terminal as a user interface.

## Prerequisites

1. **Python 3.8 or higher** installed on your system
2. **Google ADK API Key** (for Gemini model access)

## Step 1: Install Dependencies

Open your terminal/command prompt and navigate to the `MotherLink-QA` directory:

```bash
cd MotherLink-QA
```

Install the required Python packages:

```bash
pip install -r requirements.txt
```

**Note:** If you're using Python 3, you might need to use `pip3` instead of `pip`:
```bash
pip3 install -r requirements.txt
```

## Step 2: Set Up Environment Variables

The script uses Google ADK (Agent Development Kit) which requires API credentials. You may need to:

1. Set up Google Cloud credentials, OR
2. Configure the Google ADK with your API key

Check the Google ADK documentation for the exact setup method. You might need to:
- Set `GOOGLE_APPLICATION_CREDENTIALS` environment variable, OR
- Configure authentication through `gcloud auth application-default login`

## Step 3: Run the Script

From the `MotherLink-QA` directory, run:

```bash
python motherlink-agent/agent.py
```

Or if you're using Python 3 explicitly:

```bash
python3 motherlink-agent/agent.py
```

**Important:** Make sure you run the script from the `MotherLink-QA` directory (not from inside `motherlink-agent`) because the script uses relative paths like `"vector_store/faiss_index"` which are relative to the `MotherLink-QA` folder.

## Step 4: Using the Terminal UI

Once the script starts, you'll see:

```
========= Murakaza neza kuri MotherLink Baza! =========

1. Gukomeza kubaza | 2. Gusubira inyuma | 3. Gusohokamo
Hitamo amahitamo yawe:
```

**Menu Options:**
- **Option 1**: Continue asking questions (Gukomeza kubaza)
- **Option 2**: Go back (Gusubira inyuma)
- **Option 3**: Exit (Gusohokamo)

When you select option 1, you can ask questions in Kinyarwanda. Type `0` to go back to the main menu.

## Troubleshooting

### Issue: ModuleNotFoundError
**Solution:** Make sure all dependencies are installed:
```bash
pip install -r requirements.txt
```

### Issue: Vector store not found
**Solution:** Ensure you're running from the `MotherLink-QA` directory, not from `motherlink-agent`:
```bash
cd MotherLink-QA
python motherlink-agent/agent.py
```

### Issue: Google ADK authentication error
**Solution:** Set up Google Cloud credentials:
```bash
gcloud auth application-default login
```

### Issue: FAISS loading error
**Solution:** Make sure the vector store files exist in:
- `MotherLink-QA/vector_store/faiss_index/`
- `MotherLink-QA/vector_store/books_faiss_index/`

## Alternative: Running from Project Root

If you want to run from the project root (`USSD-AI`), you can use:

```bash
cd MotherLink-QA
python -m motherlink-agent.agent
```

Or modify the script to use absolute paths for the vector stores.

