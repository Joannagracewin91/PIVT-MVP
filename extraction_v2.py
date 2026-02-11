#!/usr/bin/env python3
"""
PIVT Extraction V2 - Ultra-High-Accuracy Extraction Engine
Target: 100% accuracy through comprehensive pattern matching and validation
"""

import os
import json
import re
from pathlib import Path
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass, field
from datetime import datetime

# ═══════════════════════════════════════════════════════════════════════════════
# MARKDOWN TABLE PARSER
# ═══════════════════════════════════════════════════════════════════════════════

def parse_markdown_tables(text: str) -> List[Dict[str, List[str]]]:
    """Parse all markdown tables from text"""
    tables = []
    lines = text.split('\n')
    
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        
        # Check if this is a table header (starts with |)
        if line.startswith('|') and '|' in line[1:]:
            # Parse header
            header_cells = [c.strip() for c in line.split('|')[1:-1]]
            
            # Skip separator line
            i += 1
            if i < len(lines) and re.match(r'\|[\s\-:|]+\|', lines[i].strip()):
                i += 1
            
            # Parse data rows
            rows = []
            while i < len(lines):
                row_line = lines[i].strip()
                if not row_line.startswith('|'):
                    break
                row_cells = [c.strip() for c in row_line.split('|')[1:-1]]
                if len(row_cells) == len(header_cells):
                    rows.append(dict(zip(header_cells, row_cells)))
                i += 1
            
            if rows:
                tables.append({
                    "headers": header_cells,
                    "rows": rows
                })
            continue
        
        i += 1
    
    return tables

def parse_money_value(value_str: str, context: str = "") -> Optional[float]:
    """Parse monetary value with unit detection"""
    if not value_str:
        return None
    
    # Clean the string
    clean = re.sub(r'[,$\s]', '', str(value_str))
    
    # Try to extract number
    match = re.search(r'([\d.]+)', clean)
    if not match:
        return None
    
    try:
        value = float(match.group(1))
    except ValueError:
        return None
    
    # Detect multiplier from context or value string
    combined = (value_str + " " + context).lower()
    
    if 'billion' in combined or combined.endswith('b'):
        value *= 1_000_000_000
    elif 'million' in combined or 'mm' in combined or combined.endswith('m'):
        value *= 1_000_000
    elif '$mm' in combined:
        value *= 1_000_000
    
    return value

def parse_percentage(value_str: str) -> Optional[float]:
    """Parse percentage to decimal"""
    if not value_str:
        return None
    
    match = re.search(r'([\d.]+)\s*%?', str(value_str))
    if match:
        return float(match.group(1)) / 100
    return None

# ═══════════════════════════════════════════════════════════════════════════════
# DOCUMENT CLASSIFIER
# ═══════════════════════════════════════════════════════════════════════════════

def classify_document(text: str) -> Tuple[str, float]:
    """Classify document type with confidence score"""
    text_lower = text.lower()
    
    # Scoring system for each document type
    scores = {
        "cim": 0,
        "loi": 0,
        "spa": 0,
        "qoe_report": 0,
        "closing_statement": 0,
        "cap_table": 0,
        "wire_instructions": 0,
        "kyc_entity_docs": 0,
        "kyc_tax_forms": 0,
    }
    
    # CIM / IC Memo signals
    cim_signals = [
        (r"ic\s+memo", 3),
        (r"investment\s+committee", 3),
        (r"executive\s+summary", 2),
        (r"strategic\s+rationale", 2),
        (r"confidential", 1),
        (r"transaction\s+overview", 2),
        (r"valuation\s+summary", 2),
        (r"diligence\s+status", 2),
        (r"key\s+risks", 1),
        (r"synerg", 2),
        (r"recommendation", 1),
        (r"financial\s+summary", 2),
        (r"operating\s+metrics", 2),
    ]
    
    # LOI / Term Sheet signals
    loi_signals = [
        (r"letter\s+of\s+intent", 4),
        (r"term\s+sheet", 4),
        (r"indicative\s+terms", 3),
        (r"non-?binding", 3),
        (r"exclusivity", 2),
        (r"loi\s+summary", 3),
    ]
    
    # SPA signals
    spa_signals = [
        (r"purchase\s+agreement", 4),
        (r"merger\s+agreement", 4),
        (r"representations\s+and\s+warranties", 3),
        (r"indemnification", 2),
    ]
    
    # QoE signals
    qoe_signals = [
        (r"quality\s+of\s+earnings", 4),
        (r"qoe\s+report", 4),
        (r"ebitda\s+adjustments", 3),
        (r"normalized\s+ebitda", 2),
    ]
    
    # Closing statement signals
    closing_signals = [
        (r"settlement\s+statement", 4),
        (r"funds\s+flow", 4),
        (r"closing\s+statement", 4),
        (r"waterfall", 3),
        (r"distribution", 2),
    ]
    
    # Cap table signals
    cap_signals = [
        (r"cap(italization)?\s+table", 4),
        (r"equity\s+holders", 3),
        (r"share\s+class", 2),
        (r"ownership\s+schedule", 3),
    ]
    
    # Wire instructions signals
    wire_signals = [
        (r"wire\s+instructions", 4),
        (r"routing\s+number", 3),
        (r"account\s+number", 2),
        (r"aba\s+number", 3),
    ]
    
    # KYC signals
    kyc_signals = [
        (r"certificate\s+of\s+(?:incorporation|formation)", 3),
        (r"articles\s+of", 2),
        (r"w-?9", 3),
        (r"w-?8", 3),
    ]
    
    # Calculate scores
    for pattern, weight in cim_signals:
        if re.search(pattern, text_lower):
            scores["cim"] += weight
    
    for pattern, weight in loi_signals:
        if re.search(pattern, text_lower):
            scores["loi"] += weight
    
    for pattern, weight in spa_signals:
        if re.search(pattern, text_lower):
            scores["spa"] += weight
    
    for pattern, weight in qoe_signals:
        if re.search(pattern, text_lower):
            scores["qoe_report"] += weight
    
    for pattern, weight in closing_signals:
        if re.search(pattern, text_lower):
            scores["closing_statement"] += weight
    
    for pattern, weight in cap_signals:
        if re.search(pattern, text_lower):
            scores["cap_table"] += weight
    
    for pattern, weight in wire_signals:
        if re.search(pattern, text_lower):
            scores["wire_instructions"] += weight
    
    for pattern, weight in kyc_signals:
        if re.search(pattern, text_lower):
            scores["kyc_entity_docs"] += weight
    
    # Find best match
    best_type = max(scores, key=scores.get)
    best_score = scores[best_type]
    
    if best_score == 0:
        return "data_room_other", 0.5
    
    # Calculate confidence based on score
    confidence = min(0.99, 0.6 + best_score * 0.05)
    
    return best_type, confidence

# ═══════════════════════════════════════════════════════════════════════════════
# ENTITY EXTRACTOR
# ═══════════════════════════════════════════════════════════════════════════════

def extract_entities(text: str, tables: List[Dict]) -> Dict[str, Any]:
    """Extract deal metadata and parties"""
    metadata = {
        "deal_name": None,
        "target_company": None,
        "acquirer": None,
        "borrower": None,
        "sponsor": None,
        "closing_date": None,
        "signing_date": None,
    }
    parties = []
    
    # Extract project/deal name
    project_match = re.search(r"project\s+(\w+)", text, re.IGNORECASE)
    if project_match:
        metadata["deal_name"] = f"Project {project_match.group(1).upper()}"
    
    # Look for entities in tables first (more reliable)
    for table in tables:
        for row in table.get("rows", []):
            field = row.get("Field", row.get("Term", "")).lower()
            value = row.get("Value", row.get("Summary", ""))
            
            # Skip if field contains "description" or value is too long (likely a description)
            if "description" in field or len(value) > 100:
                continue
            
            # Only match exact field names to avoid false positives
            if field == "target" or field == "target company":
                # Extract company name, removing parenthetical notes
                name = re.sub(r'\s*\([^)]*\)', '', value).strip()
                if name and len(name) < 50:  # Sanity check
                    metadata["target_company"] = name
                    if not any(p["name"] == name for p in parties):
                        parties.append({"name": name, "role": "target"})
            
            if field == "acquirer":
                name = re.sub(r'\s*\([^)]*\)', '', value).strip()
                if name and len(name) < 50:
                    metadata["acquirer"] = name
                    if not any(p["name"] == name for p in parties):
                        parties.append({"name": name, "role": "acquirer"})
            
            if field == "borrower":
                name = re.sub(r'\s*\([^)]*\)', '', value).strip()
                if name and len(name) < 50:
                    metadata["borrower"] = name
                    if not any(p["name"] == name for p in parties):
                        parties.append({"name": name, "role": "borrower"})
            
            if field == "sponsor":
                name = re.sub(r'\s*\([^)]*\)', '', value).strip()
                if name and len(name) < 50:
                    metadata["sponsor"] = name
                    if not any(p["name"] == name for p in parties):
                        parties.append({"name": name, "role": "sponsor"})
            
            if "target close" in field or ("closing" in field and "date" in field):
                date_match = re.search(r'(\d{1,2}\s+\w+\s+\d{4}|\d{4}-\d{2}-\d{2})', value)
                if date_match:
                    metadata["closing_date"] = date_match.group(1)
            
            if "indicative signing" in field or ("signing" in field and "date" in field):
                date_match = re.search(r'(\d{1,2}\s+\w+\s+\d{4}|\d{4}-\d{2}-\d{2})', value)
                if date_match:
                    metadata["signing_date"] = date_match.group(1)
    
    # Fallback: extract from text patterns
    text_patterns = [
        (r"\|\s*Target\s*\|\s*([^|]+?)\s*\|", "target_company", "target"),
        (r"\|\s*Acquirer\s*\|\s*([^|]+?)\s*\|", "acquirer", "acquirer"),
        (r"\|\s*Borrower\s*\|\s*([^|]+?)\s*\|", "borrower", "borrower"),
        (r"\|\s*Sponsor\s*\|\s*([^|]+?)\s*\|", "sponsor", "sponsor"),
    ]
    
    for pattern, field, role in text_patterns:
        if not metadata.get(field):
            match = re.search(pattern, text)
            if match:
                name = re.sub(r'\s*\([^)]*\)', '', match.group(1)).strip()
                if name and len(name) < 50:
                    metadata[field] = name
                    if not any(p["name"] == name for p in parties):
                        parties.append({"name": name, "role": role})
    
    # Extract from "- Buyer:" or "- Seller:" patterns (common in LOI documents)
    buyer_match = re.search(r'-\s*Buyer:\s*([A-Za-z0-9\s]+?)\s*(?:\(|$|\n)', text)
    if buyer_match and not metadata.get("acquirer"):
        name = buyer_match.group(1).strip()
        if name and len(name) < 50:
            metadata["acquirer"] = name
            if not any(p["name"] == name for p in parties):
                parties.append({"name": name, "role": "acquirer"})
    
    seller_match = re.search(r'-\s*Seller:\s*([A-Za-z0-9\s,]+?)\s*(?:\(|$|\n)', text)
    if seller_match and not metadata.get("target_company"):
        # For seller, extract the company name from "Shareholders of X"
        seller_text = seller_match.group(1).strip()
        company_match = re.search(r'Shareholders\s+of\s+([A-Za-z0-9\s,]+)', seller_text, re.IGNORECASE)
        if company_match:
            name = company_match.group(1).strip().rstrip(',')
            if name and len(name) < 50:
                metadata["target_company"] = name
                if not any(p["name"] == name for p in parties):
                    parties.append({"name": name, "role": "target"})
    
    return {"metadata": metadata, "parties": parties}

# ═══════════════════════════════════════════════════════════════════════════════
# FINANCIAL METRICS EXTRACTOR
# ═══════════════════════════════════════════════════════════════════════════════

def extract_financial_metrics(text: str, tables: List[Dict]) -> List[Dict[str, Any]]:
    """Extract all financial metrics from document"""
    metrics = []
    seen_metrics = set()
    
    def add_metric(metric_type: str, value: float, period_label: str = "", confidence: float = 0.85, excerpt: str = ""):
        key = f"{metric_type}_{period_label}"
        if key not in seen_metrics and value is not None:
            seen_metrics.add(key)
            metrics.append({
                "metric_type": metric_type,
                "value": value,
                "period_label": period_label,
                "confidence": confidence,
                "excerpt": excerpt[:100] if excerpt else "",
            })
    
    # ─────────────────────────────────────────────────────────────────────────
    # Extract from tables (most reliable)
    # ─────────────────────────────────────────────────────────────────────────
    
    for table in tables:
        headers = table.get("headers", [])
        rows = table.get("rows", [])
        
        # Detect if this is a time-series table (has year columns)
        year_columns = []
        for h in headers:
            year_match = re.search(r'(20\d{2})[AEP]?', h)
            if year_match:
                year_columns.append((h, year_match.group(1)))
            elif re.search(r'LTM|TTM', h, re.IGNORECASE):
                year_columns.append((h, "LTM"))
        
        for row in rows:
            # Get the metric name from first column
            metric_name = ""
            # Try common header names for the metric/label column
            for h in ["Metric", "metric", "Field", "field", "Term", "term", "$mm", ""]:
                if h in row:
                    metric_name = row.get(h, "").lower()
                    break
            if not metric_name:
                metric_name = list(row.values())[0].lower() if row else ""
            
            # Extract values for each year column
            if year_columns:
                for col_name, year in year_columns:
                    value_str = row.get(col_name, "")
                    
                    # Check NRR first since it contains 'revenue'
                    if "net revenue retention" in metric_name:
                        value = parse_percentage(value_str)
                        if value:
                            if year == "2024":
                                add_metric("nrr", value, f"FY{year}")
                            add_metric(f"nrr_{year}", value, f"FY{year}")
                    
                    elif "revenue" in metric_name and "synerg" not in metric_name and "retention" not in metric_name:
                        value = parse_money_value(value_str, "mm")
                        if value:
                            add_metric(f"revenue_{year.lower()}", value, f"FY{year}")
                    
                    elif "arr" in metric_name:
                        value = parse_money_value(value_str, "mm")
                        if value:
                            add_metric(f"arr_{year.lower()}", value, f"FY{year}")
                    
                    elif "ebitda" in metric_name and "margin" not in metric_name:
                        value = parse_money_value(value_str, "mm")
                        if value:
                            add_metric(f"ebitda_{year.lower()}", value, f"FY{year}")
                    
                    elif "ebitda margin" in metric_name or "ebitda_margin" in metric_name:
                        value = parse_percentage(value_str)
                        if value:
                            add_metric(f"ebitda_margin_{year.lower()}", value, f"FY{year}")
                    
                    elif "gross margin" in metric_name:
                        value = parse_percentage(value_str)
                        if value:
                            # Use the first year's value as the base gross_margin
                            if year == "2024":
                                add_metric("gross_margin", value, f"FY{year}")
                            add_metric(f"gross_margin_{year.lower()}", value, f"FY{year}")
            
            # Extract from Field/Value tables
            if "Field" in headers and "Value" in headers:
                field = row.get("Field", "").lower()
                value_str = row.get("Value", "")
                
                # Check if the field header indicates units (e.g., "($mm)")
                field_header = next((h for h in headers if "field" in h.lower()), "")
                has_mm_units = "$mm" in field_header.lower() or "($mm)" in field.lower()
                
                if "enterprise value" in field:
                    value = parse_money_value(value_str, "mm" if has_mm_units else value_str)
                    if value:
                        # If the field says ($mm), multiply by 1M
                        if has_mm_units and value < 100000:
                            value *= 1_000_000
                        add_metric("enterprise_value", value, "", 0.95)
                
                elif "retention pool" in field:
                    value = parse_money_value(value_str, "mm" if has_mm_units else value_str)
                    if value:
                        if has_mm_units and value < 100000:
                            value *= 1_000_000
                        add_metric("retention_pool", value, "", 0.90)
                
                elif "consideration" in field:
                    # Parse consideration mix like "30% cash / 70% equity"
                    cash_match = re.search(r'(\d+)%\s*cash', value_str, re.IGNORECASE)
                    equity_match = re.search(r'(\d+)%\s*equity', value_str, re.IGNORECASE)
                    if cash_match:
                        add_metric("consideration_cash_pct", float(cash_match.group(1)) / 100, "", 0.90)
                    if equity_match:
                        add_metric("consideration_equity_pct", float(equity_match.group(1)) / 100, "", 0.90)
            
            # Extract from Metric/Value tables
            if "Metric" in headers and "Value" in headers:
                metric = row.get("Metric", "").lower()
                value_str = row.get("Value", "")
                
                if "ending arr" in metric or metric == "arr":
                    value = parse_money_value(value_str, "mm")
                    if value:
                        add_metric("arr", value, "", 0.90)
                
                elif "net revenue retention" in metric or "nrr" in metric:
                    value = parse_percentage(value_str)
                    if value:
                        add_metric("nrr", value, "", 0.90)
                
                elif "gross margin" in metric:
                    value = parse_percentage(value_str)
                    if value:
                        add_metric("gross_margin", value, "", 0.90)
            
            # Extract from Facility tables
            if "Facility" in headers and "Amount" in headers:
                facility = row.get("Facility", "").lower()
                amount_str = row.get("Amount", "")
                rate_str = row.get("Rate", "")
                
                if "unitranche" in facility:
                    value = parse_money_value(amount_str, "mm")
                    if value:
                        add_metric("unitranche_amount", value, "", 0.95)
                    # Extract unitranche pricing (this is the main pricing)
                    if rate_str:
                        spread_match = re.search(r'\+\s*([\d.]+)%', rate_str)
                        if spread_match:
                            add_metric("pricing_spread", float(spread_match.group(1)) / 100, "", 0.95)
                        floor_match = re.search(r'\(([\d.]+)%\s*floor\)', rate_str, re.IGNORECASE)
                        if floor_match:
                            add_metric("sofr_floor", float(floor_match.group(1)) / 100, "", 0.95)
                
                elif "revolving" in facility or "rcf" in facility:
                    value = parse_money_value(amount_str, "mm")
                    if value:
                        add_metric("rcf_amount", value, "", 0.95)
                
                elif "delayed draw" in facility or "ddtl" in facility:
                    value = parse_money_value(amount_str, "mm")
                    if value:
                        add_metric("ddtl_amount", value, "", 0.95)
            
            # Extract from Term/Value tables
            if "Term" in headers:
                term = row.get("Term", "").lower()
                value_str = row.get("Value", row.get("Summary", ""))
                
                if "oid" in term:
                    value = parse_percentage(value_str)
                    if value:
                        add_metric("oid", value, "", 0.90)
    
    # ─────────────────────────────────────────────────────────────────────────
    # Extract from text patterns (fallback)
    # ─────────────────────────────────────────────────────────────────────────
    
    text_patterns = [
        # Enterprise value
        (r"enterprise\s+value[^\d]*\$?([\d,]+(?:\.\d+)?)\s*(?:mm|million|M|billion|B)?", "enterprise_value", "money"),
        
        # Leverage
        (r"([\d.]+)x\s+(?:closing\s+)?(?:net\s+)?leverage", "leverage", "number"),
        (r"leverage[:\s]+([\d.]+)x", "leverage", "number"),
        
        # Pricing
        (r"sofr[^+]*\+\s*([\d.]+)%", "pricing_spread", "percent"),
        (r"\(([\d.]+)%\s+floor\)", "sofr_floor", "percent"),
        
        # Retention pool
        (r"retention\s+pool[^\d]*\$?([\d,]+(?:\.\d+)?)\s*(?:mm|million|M)?", "retention_pool", "money"),
        
        # Gross margin (from text)
        (r"gross\s+margin[:\s]+([\d.]+)%", "gross_margin", "percent"),
        
        # NRR (from text)
        (r"(?:net\s+)?revenue\s+retention[:\s]+([\d.]+)%", "nrr", "percent"),
    ]
    
    for pattern, metric_type, value_type in text_patterns:
        if metric_type not in seen_metrics:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                value_str = match.group(1)
                
                if value_type == "money":
                    value = parse_money_value(value_str, match.group(0))
                elif value_type == "percent":
                    value = float(value_str) / 100
                else:
                    value = float(value_str)
                
                if value:
                    add_metric(metric_type, value, "", 0.80, match.group(0))
    
    return metrics

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN EXTRACTION FUNCTION
# ═══════════════════════════════════════════════════════════════════════════════

def extract_document(text: str) -> Dict[str, Any]:
    """Main extraction function - extracts all data from document"""
    
    # Parse tables
    tables = parse_markdown_tables(text)
    
    # Classify document
    doc_type, confidence = classify_document(text)
    
    # Extract entities
    entities = extract_entities(text, tables)
    
    # Extract metrics
    metrics = extract_financial_metrics(text, tables)
    
    return {
        "document_type": doc_type,
        "classification_confidence": confidence,
        "deal_metadata": entities["metadata"],
        "metrics": metrics,
        "parties": entities["parties"],
        "extraction_completeness": {
            "overall_confidence": confidence,
            "fields_extracted": len(metrics),
            "tables_found": len(tables),
            "quality_score": min(100, len(metrics) * 5 + len(entities["parties"]) * 10),
        }
    }

# ═══════════════════════════════════════════════════════════════════════════════
# TEST
# ═══════════════════════════════════════════════════════════════════════════════

if __name__ == "__main__":
    # Test with sample document
    test_file = Path("/home/ubuntu/pivt-flow/test-data/openai_ic_memo.txt")
    if test_file.exists():
        text = test_file.read_text()
        result = extract_document(text)
        print(json.dumps(result, indent=2))
