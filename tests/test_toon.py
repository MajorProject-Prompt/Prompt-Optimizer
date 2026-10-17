import pytest
from toon_utils import (
    encode_toon,
    decode_toon,
    extract_and_convert_json_in_text,
    calculate_token_savings
)


def test_uniform_object_array_tabular():
    data = [
        {"id": 1, "name": "Alice", "role": "admin"},
        {"id": 2, "name": "Bob", "role": "user"},
        {"id": 3, "name": "Charlie", "role": "editor"}
    ]
    encoded = encode_toon(data)
    expected = (
        "[3]{id,name,role}:\n"
        "  1,Alice,admin\n"
        "  2,Bob,user\n"
        "  3,Charlie,editor"
    )
    assert encoded == expected
    decoded = decode_toon(encoded)
    assert decoded == data


def test_primitive_array_inline():
    data = ["admin", "developer", "tester"]
    encoded = encode_toon(data)
    expected = "[3]: admin,developer,tester"
    assert encoded == expected
    decoded = decode_toon(encoded)
    assert decoded == data


def test_nested_dictionary():
    data = {
        "user": {
            "name": "Sarah",
            "age": 28,
            "active": True
        }
    }
    encoded = encode_toon(data)
    assert "user:" in encoded
    assert "name: Sarah" in encoded
    assert "age: 28" in encoded
    assert "active: true" in encoded
    
    decoded = decode_toon(encoded)
    assert decoded["user"]["name"] == "Sarah"
    assert decoded["user"]["age"] == 28
    assert decoded["user"]["active"] is True


def test_nested_tabular_in_dict():
    data = {
        "department": "Engineering",
        "members": [
            {"id": 101, "name": "Ada"},
            {"id": 102, "name": "Alan"}
        ]
    }
    encoded = encode_toon(data)
    assert "department: Engineering" in encoded
    assert "members[2]{id,name}:" in encoded
    assert "101,Ada" in encoded
    assert "102,Alan" in encoded

    decoded = decode_toon(encoded)
    assert decoded["department"] == "Engineering"
    assert len(decoded["members"]) == 2
    assert decoded["members"][0]["name"] == "Ada"


def test_extract_and_convert_json_in_text():
    prompt = (
        "Here is the database export to analyze:\n"
        "```json\n"
        "[\n"
        "  {\"id\": 1, \"status\": \"open\", \"priority\": \"high\"},\n"
        "  {\"id\": 2, \"status\": \"closed\", \"priority\": \"low\"}\n"
        "]\n"
        "```\n"
        "Please summarize open issues."
    )
    converted_prompt, stats = extract_and_convert_json_in_text(prompt)
    assert stats is not None
    assert stats["conversions"] == 1
    assert "```toon" in converted_prompt
    assert "[2]{id,status,priority}:" in converted_prompt
    assert "1,open,high" in converted_prompt
    assert stats["token_savings_pct"] > 0


def test_calculate_token_savings():
    data = [
        {"id": i, "name": f"User_{i}", "email": f"user{i}@example.com", "active": True}
        for i in range(20)
    ]
    savings = calculate_token_savings(data)
    assert savings["json_char_length"] > savings["toon_char_length"]
    assert savings["tokens_saved"] > 0
    # Tabular formatting typically achieves 35-60% token savings on uniform arrays
    assert savings["token_savings_pct"] >= 30.0
