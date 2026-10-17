"""
TOON (Token-Oriented Object Notation) Engine for Prompt Optimization
--------------------------------------------------------------------
Provides encoding, decoding, JSON extraction, and token savings calculation
to drastically reduce token usage (30% to 60%) when structured data is passed
to Large Language Models (LLMs).
"""

import json
import re
from typing import Any, Dict, List, Tuple, Union, Optional


def _is_primitive(val: Any) -> bool:
    return isinstance(val, (int, float, bool, str)) or val is None


def _format_primitive(val: Any) -> str:
    if val is None:
        return "null"
    if isinstance(val, bool):
        return "true" if val else "false"
    val_str = str(val)
    # Quote if string contains delimiters or whitespace requiring protection
    if isinstance(val, str):
        if any(c in val_str for c in [",", "\n", ":", "{", "}", "[", "]"]) or val_str.strip() != val_str:
            escaped = val_str.replace('"', '\\"')
            return f'"{escaped}"'
        if val_str.lower() in ("true", "false", "null") or val_str == "":
            return f'"{val_str}"'
    return val_str


def _is_uniform_dict_array(arr: List[Any]) -> Tuple[bool, List[str]]:
    """Checks if an array consists uniformly of dictionaries sharing identical keys."""
    if not arr or not all(isinstance(item, dict) for item in arr):
        return False, []
    
    # Check if all items are dicts with all primitive values
    keys = list(arr[0].keys())
    if not keys:
        return False, []
    
    for item in arr:
        if list(item.keys()) != keys:
            return False, []
        if not all(_is_primitive(v) for v in item.values()):
            return False, []
            
    return True, keys


def encode_toon(data: Any, indent_level: int = 0, key_name: Optional[str] = None) -> str:
    """
    Serializes a Python dict, list, or primitive into standard TOON format.
    
    - Uniform object arrays -> Tabular form: `key[N]{col1,col2}:` followed by rows
    - Primitive arrays -> Inline form: `key[N]: val1,val2,val3`
    - Dictionaries -> Clean indentation (2 spaces) without curly braces or quotes
    """
    indent = "  " * indent_level
    lines: List[str] = []

    # 1. Uniform Object Arrays -> Tabular representation
    if isinstance(data, list):
        if len(data) == 0:
            header = f"{key_name}[0]:" if key_name else "[0]:"
            return f"{indent}{header}"
            
        is_uniform, fields = _is_uniform_dict_array(data)
        if is_uniform:
            field_str = ",".join(fields)
            header = f"{key_name}[{len(data)}]{{{field_str}}}:" if key_name else f"[{len(data)}]{{{field_str}}}:"
            lines.append(f"{indent}{header}")
            row_indent = "  " * (indent_level + 1)
            for row in data:
                row_vals = [_format_primitive(row[f]) for f in fields]
                lines.append(f"{row_indent}{','.join(row_vals)}")
            return "\n".join(lines)
            
        # 2. Primitive Array -> Inline representation
        if all(_is_primitive(item) for item in data):
            vals = [_format_primitive(item) for item in data]
            header = f"{key_name}[{len(data)}]:" if key_name else f"[{len(data)}]:"
            return f"{indent}{header} {','.join(vals)}"
            
        # 3. Mixed / Complex Array
        header = f"{key_name}[{len(data)}]:" if key_name else f"[{len(data)}]:"
        lines.append(f"{indent}{header}")
        for item in data:
            lines.append(encode_toon(item, indent_level=indent_level + 1))
        return "\n".join(lines)

    # 4. Dictionary / Object
    elif isinstance(data, dict):
        if key_name:
            lines.append(f"{indent}{key_name}:")
            sub_indent_level = indent_level + 1
        else:
            sub_indent_level = indent_level

        sub_indent = "  " * sub_indent_level
        for k, v in data.items():
            if isinstance(v, (dict, list)):
                lines.append(encode_toon(v, indent_level=sub_indent_level, key_name=str(k)))
            else:
                lines.append(f"{sub_indent}{k}: {_format_primitive(v)}")
        return "\n".join(lines)

    # 5. Primitive
    else:
        prefix = f"{indent}{key_name}: " if key_name else indent
        return f"{prefix}{_format_primitive(data)}"


def _parse_primitive(val_str: Any) -> Any:
    if not isinstance(val_str, str):
        return val_str
    val_str = val_str.strip()
    if val_str == "null":
        return None
    if val_str == "true":
        return True
    if val_str == "false":
        return False
    if (val_str.startswith('"') and val_str.endswith('"')) or (val_str.startswith("'") and val_str.endswith("'")):
        return val_str[1:-1].replace('\\"', '"')
    # Try parsing int or float
    try:
        if "." in val_str:
            return float(val_str)
        return int(val_str)
    except ValueError:
        return val_str


def _split_csv_row(row_str: str) -> List[str]:
    """Splits a comma-separated row considering quoted strings."""
    tokens = []
    current = []
    in_quotes = False
    escape = False
    
    for ch in row_str:
        if escape:
            current.append(ch)
            escape = False
        elif ch == '\\':
            escape = True
        elif ch == '"':
            in_quotes = not in_quotes
            current.append(ch)
        elif ch == ',' and not in_quotes:
            tokens.append("".join(current).strip())
            current = []
        else:
            current.append(ch)
    tokens.append("".join(current).strip())
    return tokens


def decode_toon(toon_str: str) -> Any:
    """
    Parses a TOON-formatted string back into native Python types (dict, list, etc.).
    """
    lines = [line for line in toon_str.splitlines() if line.strip()]
    if not lines:
        return {}

    first_line = lines[0].strip()

    # Case 1: Tabular array at root e.g. [N]{fields}: or key[N]{fields}:
    tab_match = re.match(r'^(?:([\w\.\-]+))?\[(\d+)\]\{([^}]+)\}:', first_line)
    if tab_match:
        key_name, count, fields_str = tab_match.groups()
        fields = [f.strip() for f in fields_str.split(",")]
        rows = []
        for line in lines[1:]:
            line_content = line.strip()
            if not line_content:
                continue
            vals = _split_csv_row(line_content)
            row_dict = {f: _parse_primitive(v) for f, v in zip(fields, vals)}
            rows.append(row_dict)
        if key_name:
            return {key_name: rows}
        return rows

    # Case 2: Inline primitive array at root e.g. [N]: v1,v2 or key[N]: v1,v2
    inline_match = re.match(r'^(?:([\w\.\-]+))?\[(\d+)\]:\s*(.*)', first_line)
    if inline_match:
        key_name, count, values_str = inline_match.groups()
        if values_str.strip():
            vals = [_parse_primitive(v) for v in _split_csv_row(values_str)]
        else:
            vals = []
        if key_name:
            return {key_name: vals}
        return vals

    # Case 3: Indented dictionary
    result: Dict[str, Any] = {}
    i = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        
        # Check for tabular array within object
        tab_sub = re.match(r'^([\w\.\-]+)\[(\d+)\]\{([^}]+)\}:', stripped)
        if tab_sub:
            key, count, fields_str = tab_sub.groups()
            fields = [f.strip() for f in fields_str.split(",")]
            sub_rows = []
            i += 1
            while i < len(lines) and (len(lines[i]) - len(lines[i].lstrip())) > (len(line) - len(line.lstrip())):
                sub_row_str = lines[i].strip()
                if sub_row_str:
                    vals = [_parse_primitive(v) for v in _split_csv_row(sub_row_str)]
                    sub_rows.append({f: v for f, v in zip(fields, vals)})
                i += 1
            result[key] = sub_rows
            continue

        # Check for inline array within object
        inline_sub = re.match(r'^([\w\.\-]+)\[(\d+)\]:\s*(.*)', stripped)
        if inline_sub:
            key, count, vals_str = inline_sub.groups()
            result[key] = [_parse_primitive(v) for v in _split_csv_row(vals_str)] if vals_str.strip() else []
            i += 1
            continue

        # Simple key-value
        if ":" in stripped:
            key, val = stripped.split(":", 1)
            key = key.strip()
            val = val.strip()
            if val:
                result[key] = _parse_primitive(val)
            else:
                # Nested object
                sub_block = []
                base_indent = len(line) - len(line.lstrip())
                i += 1
                while i < len(lines) and (len(lines[i]) - len(lines[i].lstrip())) > base_indent:
                    sub_block.append(lines[i])
                    i += 1
                result[key] = decode_toon("\n".join(sub_block))
                continue
        i += 1

    return result


def extract_and_convert_json_in_text(prompt_text: str) -> Tuple[str, Optional[Dict[str, Any]]]:
    """
    Scans a prompt string for JSON blocks (either markdown ```json ... ``` code blocks
    or raw JSON arrays/objects) and converts them into TOON format.
    
    Returns:
        (transformed_prompt, savings_stats_dict_or_None)
    """
    total_json_chars = 0
    total_toon_chars = 0
    conversions_made = 0

    # 1. Match markdown code blocks ```json ... ```
    def replace_json_codeblock(match: re.Match) -> str:
        nonlocal total_json_chars, total_toon_chars, conversions_made
        json_content = match.group(1).strip()
        try:
            parsed = json.loads(json_content)
            toon_encoded = encode_toon(parsed)
            total_json_chars += len(json_content)
            total_toon_chars += len(toon_encoded)
            conversions_made += 1
            return f"```toon\n{toon_encoded}\n```"
        except Exception:
            return match.group(0)

    pattern_codeblock = r"```(?:json)?\s*(\[\s*\{.*?\}\s*\]|\{.*?\})\s*```"
    modified_text = re.sub(pattern_codeblock, replace_json_codeblock, prompt_text, flags=re.DOTALL)

    # 2. Match raw standalone JSON arrays of objects if not already converted
    if conversions_made == 0:
        pattern_raw_array = r"(\[\s*\{[\s\S]*?\}\s*\])"
        
        def replace_raw_json(match: re.Match) -> str:
            nonlocal total_json_chars, total_toon_chars, conversions_made
            raw_str = match.group(1).strip()
            try:
                parsed = json.loads(raw_str)
                toon_encoded = encode_toon(parsed)
                total_json_chars += len(raw_str)
                total_toon_chars += len(toon_encoded)
                conversions_made += 1
                return f"\n```toon\n{toon_encoded}\n```\n"
            except Exception:
                return match.group(0)

        modified_text = re.sub(pattern_raw_array, replace_raw_json, modified_text)

    if conversions_made > 0:
        # Approximate tokens as chars / 4
        approx_json_tokens = max(1, total_json_chars // 4)
        approx_toon_tokens = max(1, total_toon_chars // 4)
        saved_tokens = max(0, approx_json_tokens - approx_toon_tokens)
        pct_savings = round((saved_tokens / approx_json_tokens) * 100, 1)

        stats = {
            "conversions": conversions_made,
            "raw_json_chars": total_json_chars,
            "toon_chars": total_toon_chars,
            "approx_json_tokens": approx_json_tokens,
            "approx_toon_tokens": approx_toon_tokens,
            "saved_tokens": saved_tokens,
            "token_savings_pct": pct_savings
        }
        return modified_text, stats

    return prompt_text, None


def calculate_token_savings(json_data: Any, tokenizer: Optional[Any] = None) -> Dict[str, Any]:
    """
    Computes exact or heuristic token savings between JSON and TOON representation.
    """
    json_str = json.dumps(json_data, indent=2)
    toon_str = encode_toon(json_data)

    if tokenizer is not None:
        try:
            json_tokens = len(tokenizer.encode(json_str))
            toon_tokens = len(tokenizer.encode(toon_str))
        except Exception:
            json_tokens = max(1, len(json_str) // 4)
            toon_tokens = max(1, len(toon_str) // 4)
    else:
        json_tokens = max(1, len(json_str) // 4)
        toon_tokens = max(1, len(toon_str) // 4)

    saved = max(0, json_tokens - toon_tokens)
    pct = round((saved / json_tokens) * 100, 2) if json_tokens > 0 else 0.0

    return {
        "json_char_length": len(json_str),
        "toon_char_length": len(toon_str),
        "json_tokens": json_tokens,
        "toon_tokens": toon_tokens,
        "tokens_saved": saved,
        "token_savings_pct": pct,
        "toon_formatted_sample": toon_str
    }
