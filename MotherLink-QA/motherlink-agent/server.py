"""Lightweight HTTP wrapper around the MotherLink QA agent."""

from os import environ

from flask import Flask, jsonify, request

from agent import ask_motherlink

app = Flask(__name__)


@app.post("/ask")
def ask():
    """Handle AI requests from the Node.js USSD backend."""
    data = request.get_json(force=True, silent=True) or {}
    question = data.get("question", "")
    locale = data.get("locale", "rw")
    if not question:
        return jsonify({"error": "Missing 'question' field."}), 400

    answer = ask_motherlink(question, locale)
    return jsonify({"answer": answer})


if __name__ == "__main__":
    port = int(environ.get("PORT", 5050))
    app.run(host="0.0.0.0", port=port)