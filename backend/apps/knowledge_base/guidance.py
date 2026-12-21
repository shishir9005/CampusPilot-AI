"""Only reviewed demo questions and published copies of approved passages go to inference."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).parent
STARTER_ARTICLES = json.loads((ROOT / "starter_articles.json").read_text())
DEMOS = json.loads((ROOT / "demo_articles.json").read_text()) + STARTER_ARTICLES

# Each intent uses a public question and an identifying phrase from its source.
TOPICS = {
    "permit": ("What documents do I need to extend my residence permit?", "original passport"),
    "payment": ("Which settings menu do I open to link my card to Alipay or WeChat?", "account & security"),
    "wifi": ("How do I connect to the campus Wi-Fi network?", "eduroam"),
    "ac": ("How do I report a broken dorm air conditioner?", "housing & psb"),
    "scholarship": ("Which category handles scholarship renewal enquiries?", "academic & registration"),
    "enrollment": ("Which service do I open to request proof of enrollment?", "official enrollment certificate"),
    "card": ("Who should I contact to suspend my lost student ID card?", "campus card office"),
    "insurance": ("Which service should I open for medical insurance claims?", "comprehensive medical insurance"),
    "airport": ("Which category handles airport pickup enquiries?", "transit & high-speed rail"),
    "housing": ("Where can I find the off-campus accommodation registration guide?", "housing & psb"),
}
QUESTIONS = {name: item[0] for name, item in TOPICS.items()}
QUESTIONS.update(price="How much does AC repair cost?", weather="What is tomorrow's weather?")


def approved(passage, topic):
    title = passage["title"].lower()
    return (any(d["body"] == passage["excerpt"] and d["title"] == passage["title"] for d in DEMOS)
            and topic in TITLE_TERMS and TITLE_TERMS[topic] in title)


TITLE_TERMS = {
    "permit": "residence permit", "payment": "alipay", "wifi": "wi-fi",
    "ac": "air conditioner", "price": "air conditioner", "scholarship": "scholarship",
    "enrollment": "enrollment certificate", "card": "student id", "insurance": "insurance",
    "airport": "airport", "housing": "accommodation registration",
}

PATTERNS = {
    "permit": r"residence permit|visa (?:extension|renewal)",
    "payment": r"alipay|wechat|unionpay",
    "wifi": r"wi[ -]?fi|eduroam|wireless network",
    "ac": r"ac|air condition(?:er|ing)|cooling",
    "scholarship": r"scholarships?",
    "enrollment": r"enroll?ment certificate|proof of enroll?ment|proof (?:that )?i.*studying|proof of student status",
    "card": r"(?:student id|campus card|student card|id card)",
    "insurance": r"insurance|hospital reimbursement|medical claim",
    "airport": r"airport|flight lands",
    "housing": r"off[ -]campus|accommodation registration|register my (?:new )?address|psb",
}


def topic_for(text):
    text = text.casefold()
    # Do not turn missing facts into a related but different question.
    if re.search(r"\b(costs?|prices?|fees?|how much|charges?|deadlines?|when(?! (?:my|our) flight lands)|how long|hours?|"
                 r"weather|library|salary|password|refund|rates?|guaranteed|phone number|"
                 r"speed|bandwidth|coverage|covers?|dental|exchange|eligibility|eligible|discount|schedule|opening|closes?|what time)\b", text):
        return None
    matches = [name for name, pattern in PATTERNS.items() if re.search(r"\b(?:" + pattern + r")\b", text)]
    if len(matches) != 1:
        return None
    topic = matches[0]
    if topic == "card" and not re.search(r"lost|stolen|suspend|missing|deactivate|misplaced", text):
        return None
    if topic == "ac" and not re.search(r"report|broken|repair|leak|cooling|fix|maintenance|working", text):
        return None
    return topic
