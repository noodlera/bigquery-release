import xml.etree.ElementTree as ET
import re
from flask import Flask, render_template, jsonify
import requests

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
NS = {'atom': 'http://www.w3.org/2005/Atom'}

def clean_html(html_content):
    # Remove HTML tags for plain text snippet
    clean_text = re.sub(r'<[^>]+>', ' ', html_content)
    clean_text = re.sub(r'\s+', ' ', clean_text).strip()
    return clean_text

def parse_categories(html_content):
    # Extract tags from <h3> headers like <h3>Feature</h3>, <h3>Change</h3>, <h3>Issue</h3>
    categories = re.findall(r'<h3>(.*?)</h3>', html_content, re.IGNORECASE)
    cleaned_cats = list(dict.fromkeys([cat.strip() for cat in categories if cat.strip()]))
    return cleaned_cats if cleaned_cats else ["General"]

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=10)
        response.raise_for_status()

        root = ET.fromstring(response.content)
        entries = []

        for entry in root.findall('atom:entry', NS):
            title_elem = entry.find('atom:title', NS)
            id_elem = entry.find('atom:id', NS)
            updated_elem = entry.find('atom:updated', NS)
            link_elem = entry.find('atom:link', NS)
            content_elem = entry.find('atom:content', NS)

            title = title_elem.text if title_elem is not None else "Untitled"
            entry_id = id_elem.text if id_elem is not None else ""
            updated = updated_elem.text if updated_elem is not None else ""
            link = link_elem.attrib.get('href', '') if link_elem is not None else ""
            content_html = content_elem.text if content_elem is not None else ""

            categories = parse_categories(content_html)
            snippet = clean_html(content_html)
            if len(snippet) > 280:
                snippet_preview = snippet[:277] + "..."
            else:
                snippet_preview = snippet

            entries.append({
                'id': entry_id,
                'date': title,
                'updated': updated,
                'link': link,
                'content_html': content_html,
                'snippet': snippet_preview,
                'full_snippet': snippet,
                'categories': categories
            })

        return jsonify({
            'success': True,
            'count': len(entries),
            'notes': entries
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
