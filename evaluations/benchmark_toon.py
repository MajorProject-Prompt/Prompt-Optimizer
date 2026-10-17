"""
Benchmark TOON (Token-Oriented Object Notation) vs JSON across representative schemas.
Measures character savings, token savings using HuggingFace T5 tokenizer, and compression ratio.
Outputs a clean Markdown report and table for academic reporting.
"""

import os
import sys
import json

# Ensure project root is on sys.path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from transformers import AutoTokenizer
from toon_utils import encode_toon, calculate_token_savings

def run_toon_benchmark(output_md="evaluations/toon_benchmark_report.md"):
    print("=" * 70)
    print("BENCHMARKING TOON (Token-Oriented Object Notation) vs RAW JSON")
    print("=" * 70)

    tokenizer = AutoTokenizer.from_pretrained("t5-small")

    # Diverse test payloads representing real-world LLM context
    test_schemas = [
        {
            "name": "E-Commerce Order Catalog (Uniform Tabular Array)",
            "description": "5 items with identical scalar keys (id, product, price, qty, status)",
            "data": [
                {"id": 101, "product": "Wireless Mechanical Keyboard", "price": 89.99, "qty": 1, "status": "Shipped"},
                {"id": 102, "product": "Ergonomic Vertical Mouse", "price": 49.50, "qty": 2, "status": "Delivered"},
                {"id": 103, "product": "USB-C Dual 4K Docking Station", "price": 149.00, "qty": 1, "status": "Processing"},
                {"id": 104, "product": "Braided Thunderbolt 4 Cable 2m", "price": 29.95, "qty": 3, "status": "Shipped"},
                {"id": 105, "product": "Aluminum Monitor Riser Stand", "price": 39.99, "qty": 1, "status": "Delivered"}
            ]
        },
        {
            "name": "Server Infrastructure Telemetry (Sensor Array)",
            "description": "6 cluster nodes reporting load and hardware states",
            "data": [
                {"host": "prod-api-01", "cpu_pct": 42.1, "mem_pct": 68.4, "active_conn": 1420, "healthy": True},
                {"host": "prod-api-02", "cpu_pct": 39.8, "mem_pct": 65.2, "active_conn": 1380, "healthy": True},
                {"host": "prod-api-03", "cpu_pct": 88.5, "mem_pct": 91.0, "active_conn": 3100, "healthy": False},
                {"host": "prod-db-01", "cpu_pct": 55.0, "mem_pct": 82.3, "active_conn": 540, "healthy": True},
                {"host": "prod-db-02", "cpu_pct": 21.4, "mem_pct": 44.1, "active_conn": 210, "healthy": True},
                {"host": "prod-cache-01", "cpu_pct": 15.2, "mem_pct": 78.9, "active_conn": 8900, "healthy": True}
            ]
        },
        {
            "name": "Security Roles & Access Permissions (Primitive Lists)",
            "description": "Nested object with multiple string/tag arrays",
            "data": {
                "user_id": "usr_99824",
                "department": "Infrastructure Security",
                "clearance_level": "Tier-3",
                "assigned_roles": ["secops_admin", "audit_viewer", "incident_responder", "firewall_manager"],
                "allowed_subnets": ["10.0.0.0/16", "172.16.0.0/12", "192.168.1.0/24"],
                "mfa_verified": True
            }
        },
        {
            "name": "Hierarchical Cloud Configuration (Nested Dicts)",
            "description": "Deep nested service configuration without arrays",
            "data": {
                "service": "prompt-optimizer-gateway",
                "deployment": {
                    "cluster": "us-east-k8s",
                    "replicas": 4,
                    "autoscaling": {
                        "min_replicas": 2,
                        "max_replicas": 12,
                        "target_cpu_pct": 75
                    }
                },
                "security": {
                    "tls_enabled": True,
                    "cipher_suite": "TLS_AES_256_GCM_SHA384",
                    "cors_allowed": False
                }
            }
        },
        {
            "name": "Customer Support Ticket Backlog (Mixed Schema)",
            "description": "Dictionary containing metadata plus array of ticket records",
            "data": {
                "queue": "Enterprise Support Escalations",
                "sla_hours": 4,
                "tickets": [
                    {"ticket_id": "T-401", "priority": "Urgent", "customer": "Acme Corp", "agent": "Alice", "status": "Investigating"},
                    {"ticket_id": "T-402", "priority": "High", "customer": "Global Logistics", "agent": "Bob", "status": "Awaiting Customer"},
                    {"ticket_id": "T-403", "priority": "Critical", "customer": "FinTech Hub", "agent": "Charlie", "status": "Patch Deployed"},
                    {"ticket_id": "T-404", "priority": "Medium", "customer": "Retail Flow", "agent": "Alice", "status": "Resolved"}
                ]
            }
        }
    ]

    results = []
    total_json_chars = 0
    total_toon_chars = 0
    total_json_tokens = 0
    total_toon_tokens = 0

    for idx, schema in enumerate(test_schemas, 1):
        raw_json_str = json.dumps(schema["data"], indent=2)
        toon_str = encode_toon(schema["data"])

        json_chars = len(raw_json_str)
        toon_chars = len(toon_str)

        json_tokens = len(tokenizer.encode(raw_json_str, add_special_tokens=False))
        toon_tokens = len(tokenizer.encode(toon_str, add_special_tokens=False))

        char_savings_pct = ((json_chars - toon_chars) / json_chars) * 100
        token_savings_pct = ((json_tokens - toon_tokens) / json_tokens) * 100

        total_json_chars += json_chars
        total_toon_chars += toon_chars
        total_json_tokens += json_tokens
        total_toon_tokens += toon_tokens

        results.append({
            "idx": idx,
            "name": schema["name"],
            "description": schema["description"],
            "json_chars": json_chars,
            "toon_chars": toon_chars,
            "char_savings_pct": char_savings_pct,
            "json_tokens": json_tokens,
            "toon_tokens": toon_tokens,
            "token_savings_pct": token_savings_pct,
            "sample_json": raw_json_str,
            "sample_toon": toon_str
        })

    aggregate_char_savings = ((total_json_chars - total_toon_chars) / total_json_chars) * 100
    aggregate_token_savings = ((total_json_tokens - total_toon_tokens) / total_json_tokens) * 100

    print(f"\nAggregate JSON Tokens: {total_json_tokens}")
    print(f"Aggregate TOON Tokens: {total_toon_tokens}")
    print(f"Aggregate Token Savings: {aggregate_token_savings:.2f}%")
    print(f"Aggregate Character Savings: {aggregate_char_savings:.2f}%")

    # Generate Report
    os.makedirs(os.path.dirname(output_md) or ".", exist_ok=True)
    with open(output_md, "w", encoding="utf-8") as f:
        f.write("# TOON (Token-Oriented Object Notation) Empirical Benchmark Report\n\n")
        f.write("## 1. Executive Summary\n")
        f.write(f"Across 5 representative structured data schemas tested against the HuggingFace T5 tokenizer:\n")
        f.write(f"- **Total Baseline JSON Tokens:** {total_json_tokens}\n")
        f.write(f"- **Total TOON Tokens:** {total_toon_tokens}\n")
        f.write(f"- **Aggregate Token Reduction:** **{aggregate_token_savings:.2f}%**\n")
        f.write(f"- **Aggregate Character Reduction:** **{aggregate_char_savings:.2f}%**\n\n")
        f.write("---\n\n")
        f.write("## 2. Quantitative Results by Schema\n\n")
        f.write("| Schema / Payload Type | JSON Tokens | TOON Tokens | Token Savings (%) | JSON Chars | TOON Chars | Char Savings (%) |\n")
        f.write("| :--- | :---: | :---: | :---: | :---: | :---: | :---: |\n")
        for r in results:
            f.write(f"| **{r['name']}** | {r['json_tokens']} | {r['toon_tokens']} | **{r['token_savings_pct']:.2f}%** | {r['json_chars']} | {r['toon_chars']} | {r['char_savings_pct']:.2f}% |\n")
        f.write(f"| **AGGREGATE TOTAL** | **{total_json_tokens}** | **{total_toon_tokens}** | **{aggregate_token_savings:.2f}%** | **{total_json_chars}** | **{total_toon_chars}** | **{aggregate_char_savings:.2f}%** |\n\n")
        f.write("---\n\n")
        f.write("## 3. Schema Transformation Samples\n\n")
        for r in results:
            f.write(f"### {r['idx']}. {r['name']}\n")
            f.write(f"*{r['description']}*\n\n")
            f.write(f"**Token Reduction:** {r['json_tokens']} tokens -> {r['toon_tokens']} tokens (**{r['token_savings_pct']:.2f}% saved**)\n\n")
            f.write("#### JSON Format:\n```json\n" + r['sample_json'] + "\n```\n\n")
            f.write("#### TOON Format:\n```toon\n" + r['sample_toon'] + "\n```\n\n")
            f.write("---\n\n")

    print(f"\n[OK] TOON Benchmark Report saved to: {output_md}")
    return results, aggregate_token_savings

if __name__ == "__main__":
    run_toon_benchmark()
