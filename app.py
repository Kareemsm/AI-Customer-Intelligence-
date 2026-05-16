from flask import Flask, render_template, request, jsonify
import json
import requests

app = Flask(__name__)

DATA_PATH = "static/ai_sentiment.json"


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/upload-json", methods=["POST"])
def upload_json():

    file = request.files["file"]

    data = json.load(file)

    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)

    return jsonify({
        "success": True,
        "rows": len(data)
    })


@app.route("/ai-summary", methods=["POST"])
def ai_summary():

    request_data = request.get_json() or {}

    user_question = request_data.get(
        "question",
        "Summarize the reviews"
    )

    with open(DATA_PATH, "r", encoding="utf-8") as f:
        reviews = json.load(f)

    sample = "\n".join([

        r["review"]
        if isinstance(r["review"], str)
        else " ".join(r["review"])

        for r in reviews[:20]

    ])

    prompt = f"""
    Analyze these customer reviews:

    {sample}

    Question:
    {user_question}

    Give concise business insights.
    """

    try:

        response = requests.post(
            "http://localhost:11434/api/generate",
            json={
                "model": "llama3",
                "prompt": prompt,
                "stream": False
            }
        )

        print(response.text)

        result = response.json()

        return jsonify({
            "summary": result.get(
                "response",
                "No response from AI"
            )
        })

    except Exception as e:

        print("OLLAMA ERROR:", e)

        return jsonify({
            "summary": f"ERROR: {str(e)}"
        })


if __name__ == "__main__":
    app.run(debug=True)