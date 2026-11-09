import sys
import os
import json
import argparse

# Ensure knowledge-rag packages from hermes venv are accessible
hermes_site_packages = "F:/Download_file/hermess/hermes-agent/venv/Lib/site-packages"
if hermes_site_packages not in sys.path:
    sys.path.insert(0, hermes_site_packages)

# Ensure working directory is project root
project_root = "C:/xampp/htdocs/CAPSTONE1"
os.chdir(project_root)

import mcp_server.server as s

def query_rag(query_text: str, top_k: int = 5):
    raw_res = s.search_knowledge(query=query_text)
    try:
        data = json.loads(raw_res)
    except Exception:
        print(raw_res)
        return

    print("=" * 70)
    print(f"🔍 TRUY VẤN RAG: '{data.get('query')}'")
    print(f"📊 Phân loại danh mục (Route): {data.get('results', [{}])[0].get('routed_by', 'general')}")
    print(f"🎯 Số kết quả tìm thấy: {data.get('result_count', 0)}")
    print("=" * 70)

    for i, item in enumerate(data.get("results", [])[:top_k], 1):
        source = item.get("filename", item.get("source", "N/A"))
        chunk_idx = item.get("chunk_index", 0)
        rerank_score = item.get("reranker_score", 0.0)
        content = item.get("content", "").strip()

        print(f"\n[{i}] 📄 Nguồn: {source} (Chunk #{chunk_idx}) | Rerank Score: {rerank_score:.3f}")
        print("-" * 50)
        # Indent content slightly
        lines = content.splitlines()
        preview = "\n".join(lines[:8])
        if len(lines) > 8:
            preview += f"\n... [còn tiếp {len(lines) - 8} dòng]"
        print(preview)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Query CustomCakeAI Local RAG")
    parser.add_argument("query", type=str, help="Search query string")
    parser.add_argument("-k", "--top-k", type=int, default=3, help="Number of results to display")
    args = parser.parse_args()

    query_rag(args.query, args.top_k)
