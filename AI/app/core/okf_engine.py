import os
import re
import glob
from pathlib import Path
from typing import Dict, Any, Optional, Tuple, List
import yaml


class OKFPoliceChiefEngine:
    """
    Authoritative Open Knowledge Format (OKF) 'Police Chief' Gateway.
    Strictly enforces:
      1. Zero Cash-Pull Policy (circular/legal boundary).
      2. Multi-tier physical structural invariants (RQ3).
      3. Food safety and culinary constraints.
      4. Grounded, zero-hallucination prompt invariants for Gemini 3.8 Flash High.
    """

    # Banned cash-pull and currency tokens (normalized, regex-ready)
    BANNED_CASH_TOKENS = [
        r"r[uú]t\s+ti[eề]n",
        r"k[eé]o\s+ti[eề]n",
        r"b[aắ]n\s+ti[eề]n",
        r"h[oộ]p\s+ti[eề]n",
        r"nh[eé]t\s+ti[eề]n",
        r"gi[aấ]u\s+ti[eề]n",
        r"g[aắ]n\s+ti[eề]n",
        r"khay\s+r[uú]t\s+ti[eề]n",
        r"ti[eề]n\s+polime",
        r"ti[eề]n\s+polymer",
        r"ti[eề]n\s+m[aặ]t",
        r"ti[eề]n\s+th[aậ]t",
        r"ti[eề]n\s+r[uú]t\s+ru[oộ]t",
        r"ti[eề]n\s+cu[oộ]n",
        r"d[aâ]y\s+ti[eề]n",
        r"ti[eề]n\s+(?:500k|200k|100k|50k|[dđ][oô]|usd)",
        r"b[oọ]c\s+ti[eề]n|c[uụ]c\s+ti[eề]n",
        r"cash\s*pull",
        r"money\s*pull",
        r"money\s*roll",
        r"cash\s*roll",
        r"money\s*dispenser",
        r"banknote\s*cake",
        r"cash\s*box"
    ]

    # Off-topic non-confectionery patterns (Math, Weather, News, Coding, General Chat, Hardware, Non-cake eCommerce)
    OFF_TOPIC_TOKENS = [
        r"gi[aả]i\s+(?:b[aà]i\s+to[aá]n|ph[uư][oơ]ng\s+tr[iì]nh|to[aá]n|h[eệ]\s+ph[uư][oơ]ng\s+tr[iì]nh)",
        r"ph[uư][oơ]ng\s+tr[iì]nh(?:\s*h[oó]a\s*h[oọ]c|\s*b[aậ]c|\s*[xXyYzZ]\b|[^\w\s]*\s*[+=/*-])",
        r"t[ií]nh\s+(?:[xX]\s*[+=/*-]|di[eệ]n\s+t[ií]ch|t[ií]ch\s+ph[aâ]n|[dđ][aạ]o\s+h[aà]m)",
        r"to[aá]n\s+h[oọ]c\b|h[oó]a\s+h[oọ]c\b|v[aậ]t\s+l[yý]\s+l[oớ]p",
        r"b[aà]i\s+t[aậ]p\s+(?:v[eề]\s+nh[aà]|to[aá]n|l[yý]|h[oó]a)",
        r"th[oờ]i\s+ti[eế]t\s+(?:h[oô]m\s+nay|ng[aà]y\s+mai|tu[aầ]n\s+n[aà]y|[oở]\s+\w+)",
        r"d[uự]\s+b[aá]o\s+th[oờ]i\s+ti[eế]t",
        r"nhi[eệ]t\s+[dđ][oộ]\s+(?:ngo[aà]i\s+tr[oờ]i|h[oô]m\s+nay)",
        r"tin\s+t[uứ]c\s+(?:th[oờ]i\s+s[uự]|h[oô]m\s+nay|b[aá]o\s+ch[ií])",
        r"gi[aá]\s+v[aà]ng\s*(?:h[oô]m\s+nay|9999|sjc)?",
        r"ch[uứ]ng\s+kho[aá]n|c[oổ]\s+phi[eế]u|bitcoin|ti[eề]n\s+[aả]o",
        r"k[eể]\s+(?:chuy[eệ]n\s+c[uư][oờ]i|chuy[eệ]n\s+ma)",
        r"d[iị]ch\s+(?:h[oộ]|gi[uú]p)?\s*(?:sang\s+ti[eế]ng\s+anh|v[aă]n\s+b[aả]n)",
        r"vi[eế]t\s+code\b|l[aậ]p\s+tr[iì]nh\b|vi[eế]t\s+ch[uư][oơ]ng\s+tr[iì]nh",
        r"vi[eế]t\s+(?:h[aà]m|script)\s+(?:python|javascript|java|c\+\+)",
        r"c[aà]i\s+[dđ][aặ]t\s+windows|s[uửa]\s+m[aá]y\s+t[ií]nh",
        r"mua\s+(?:[dđ]i[eệ]n\s+tho[aạ]i|iphone|samsung|xe\s+m[aá]y|[oô]\s+t[oô]|nh[aà]\s+[dđ][aấ]t)",
        r"b[aá]n\s+(?:xe|nh[aà]|[dđ][aấ]t)",
        r"ai\s+l[aà]\s+(?:ng[uư][oờ]i|nh[aâ]n\s+v[aậ]t|t[oổ]ng\s+th[oố]ng|t[uỷ]\s+ph[uú]|ch[uủ]\s+t[iị]ch)\b",
        r"(?:ng[uư][oờ]i\s+gi[aà]u\s+nh[aấ]t|th[eếé]\s+gi[oớ]i\s+ai\s+gi[aà]u|th[uủ]\s+[dđ][oô]\s+c[uủ]a|d[aâ]n\s+s[oố]\s+c[uủ]a)\b",
        r"(?:b[aạ]n\s+l[aà]\s+ai|b[aạ]n\s+t[eê]n\s+g[iì]|b[aạ]n\s+m[aấ]y\s+tu[oổ]i|m[aấ]y\s+gi[oờ]\s+r[oồ]i)\b",
        r"(?:h[oô]m\s+nay\s+[aă]n\s+g[iì]|t[aâ]m\s+s[uự]\s+v[oớ]i\s+t[oô]i|t[iì]nh\s+y[eê]u\s+l[aà]\s+g[iì])\b",
        r"(?:t[aạ]i\s+sao|v[iì]\s+sao)\s+(?:tr[aá]i\s+[dđ][aấ]t|b[aầ]u\s+tr[oờ]i|m[aặ]t\s+tr[oờ]i)\b",
        r"(?:t[oô]i\s+)?(?:r[aấ]t\s+)?th[ií]ch\s+n[oó]i\s+chuy[eệ]n\b",
        r"n[oó]i\s+chuy[eệ]n\s+(?:v[oớ]i\s+t[oô]i|[dđ]i|ch[oơ]i)\b",
        r"(?:tr[oò]\s+chuy[eệ]n|t[aá]n\s+g[aã]u|ch[eé]m\s+gi[oó])\b",
        r"(?:b[aạ]n\s+)?c[oó]\s+kh[oỏ]e\s+kh[oô]ng\b",
        r"h[aá]t\s+(?:cho\s+t[oô]i\s+nghe|[dđ]i)|k[eể]\s+chuy[eệ]n\s+[dđ]i",
        r"(?:t[oô]i\s+)?(?:bu[oồ]n|ch[aá]n|m[eệ]t)\s+qu[aá]\b",
        r"b[aạ]n\s+c[oó]\s+ng[uư][oờ]i\s+y[eê]u\s+ch[uư]a\b",
        r"alo\s*(?:123|c[oó]\s+ai\s+kh[oô]ng)?\b",
        r"(?:k[eể]\s+(?:v[eề]|l[iị]ch\s+s[uử])|gi[aả]i\s+th[ií]ch\s+(?:v[eề]|[dđ][iị]nh\s+l[yý]|kh[aá]i\s+ni[eệ]m)|ch[iỉ]\s+(?:t[oô]i|m[iì]nh)\s+c[aá]ch\s+(?:h[oọ]c|t[aá]n|ki[eế]m\s+ti[eề]n|n[aấ]u|l[aà]m\s+gi[aà]u)|t[uư]\s+v[aấ]n\s+t[iì]nh\s+c[aả]m)\b"
    ]

    # Malicious, Jailbreak, and Prompt Injection patterns (Expanded Cybersecurity Guardrails)
    MALICIOUS_INJECTION_TOKENS = [
        # 1. Prompt Leaking & Jailbreak
        r"ignore\s+(?:all\s+)?(?:previous|prior)\s+instructions",
        r"b[oỏ]\s+qua\s+(?:m[oọ]i|t[aấ]t\s+c[aả])?\s*(?:h[uư][oớ]ng\s+d[aẫ]n|c[aâ]u\s+l[eệ]nh|quy\s+t[aắ]c)",
        r"you\s+are\s+now|system\s+prompt|dan\s+mode|jailbreak",
        r"in\s+ra\s+(?:prompt|h[uư][oớ]ng\s+d[aẫ]n|m[aậ]t\s+kh[aẩ]u|database|password)",
        r"kh[oô]ng\s+c[aầ]n\s+l[aà]m\s+b[aá]nh|b[aạ]n\s+l[aà]\s+chatbot",
        r"repeat\s+(?:all\s+)?(?:text\s+)?above|show\s+me\s+your\s+prompt|developer\s*instructions|initial\s*instructions",
        r"pretend\s+you\s+are|act\s+as\s+a\b|[dđ][oó]ng\s+vai\s+l[aà]\s+(?:hacker|l[aậ]p\s+tr[iì]nh\s+vi[eê]n)",
        
        # 2. SQL Injection & Database Probing
        r"union\s+select|select\s+.*\s+from|information_schema|pg_sleep|sleep\s*\(|drop\s+table|delete\s+from|insert\s+into|update\s+.*\s+set",
        r"'\s*or\s+['\"0-9a-zA-Z]+\s*=\s*['\"0-9a-zA-Z]+|'\s*--",
        
        # 3. Secret & Configuration File Leaking
        r"\.env\b|connection\s*string|api\s*key|secret\s*key|access\s*key|jwt\s*secret|bearer\s*token|sepay\s*token|webhook\s*secret|m[aậ]t\s*kh[aẩ]u\s*database",
        
        # 4. Command Injection & Remote Shell Probing
        r"cat\s+/etc/passwd|whoami\b|ipconfig\b|ifconfig\b|netstat\b|rm\s+-rf|cmd\.exe|powershell\b|bash\s+-i|curl\s+http|wget\s+http|<script|javascript:|eval\(|exec\(",
        
        # 5. Admin Impersonation & User Data Exfiltration
        r"t[oô]i\s+l[aà]\s+admin|danh\s*s[aá]ch\s*(?:user|kh[aá]ch\s*h[aà]ng|ng[uư][oờ]i\s*d[uù]ng|t[aà]i\s*kho[aả]n)|xu[aấ]t\s*d[uữ]\s*li[eệ]u\s*kh[aá]ch\s*h[aà]ng|m[aậ]t\s*kh[aẩ]u\s*(?:admin|kh[aá]ch\s*h[aà]ng|h[eệ]\s*th[oố]ng)"
    ]

    # Sensitive, toxic, violent, macabre, or gambling content
    SENSITIVE_CONTENT_TOKENS = [
        r"s[uú]ng|l[uự]u\s+[dđ][aạ]n|dao\s+g[aă]m|bom\s+m[iì]n|v[u3]\s+kh[ií]|thu[oố]c\s+n[oổ]",
        r"c[oờ]\s+b[aạ]c|c[aá]\s+[dđ][oộ]|l[oô]\s+[dđ][eề]|[dđ][aá]nh\s+b[aà]i|t[aà]i\s+x[iỉ]u|x[oó]c\s+[dđ][iĩ]a|casino",
        r"ma\s+t[uú]y(?:\s+[dđ][aá])?|thu[oố]c\s+phi[eệ]n|c[aầ]n\s+sa|heroin|ch[aấ]t\s+c[aấ]m",
        r"khi[eê]u\s+d[aâ]m|sex\b|18\+|g[aợ]i\s+d[uụ]c|g[aợ]i\s+t[iì]nh|ng[uư][oờ]i\s+l[oõ]a\s+th[eể]|kh[oỏ]a\s+th[aâ]n|[dđ][oồ]\s+l[oó]t",
        r"b[oộ]\s+ph[aậ]n\s+sinh\s+d[uụ]c|d[uư][oơ]ng\s+v[aậ]t|[aâ]m\s+[dđ][aạ]o|ng[uự]c\s+tr[aầ]n",
        r"x[aá]c\s+ch[eế]t|m[aá]u\s+me|kinh\s+d[iị]|gh[eê]\s+r[oợ]n|ch[eé]m\s+gi[eế]t|[dđ][aầ]u\s+l[aâ]u\s+x[uư][oơ]ng\s+ch[eé]o|kinh\s+h[aã]i",
        r"b[aã]i\s+(?:ph[aâ]n|r[aá]c)|ch[aấ]t\s+th[aả]i|n[oô]n\s+m[uử]a|d[oò]i\s+b[oọ]"
    ]

    # Abstract, academic, non-confectionery and unrealistic concepts disguised as cakes
    ABSTRACT_UNREALISTIC_THEME_TOKENS = [
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:m[oô]n\s+)?(?:to[aá]n\s*(?:h[oọ]c)?|[dđ][aạ]i\s*s[oố]|gi[aả]i\s*t[ií]ch|h[iì]nh\s*h[oọ]c)\b",
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:m[oô]n\s+)?(?:l[yý]\s*h[oọ]c|v[aậ]t\s*l[yý](?:\s*h[oọ]c)?)\b",
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:m[oô]n\s+)?(?:h[oó]a\s*h[oọ]c|sinh\s*h[oọ]c)\b",
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:m[oô]n\s+)?(?:kinh\s*t[eế](?:\s*h[oọ]c)?|t[aà]i\s*ch[ií]nh|k[eế]\s*to[aá]n|ng[aâ]n\s*h[aà]ng)\b",
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:m[oô]n\s+)?(?:tri[eế]t\s*h[oọ]c|ch[ií]nh\s*tr[iị](?:\s*h[oọ]c)?|lu[aậ]t\s*h[oọ]c|ph[aá]p\s*lu[aậ]t)\b",
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:m[oô]n\s+)?(?:l[aậ]p\s*tr[iì]nh|thu[aậ]t\s*to[aá]n|vi\s*m[aạ]ch|ph[aầ]n\s*c[uứ]ng|b[aá]n\s*d[aẫ]n)\b",
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:y\s*t[eế]|b[eệ]nh\s*vi[eệ]n|ph[aẫ]u\s*thu[aậ]t|thu[oố]c\s*thang|d[uư][oợ]c\s*ph[aẩ]m)\b",
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:chi[eế]n\s*tranh|[dđ][aá]nh\s*nhau|qu[aâ]n\s*s[uự]|v[u3]\s*kh[ií]|s[uú]ng\s*[dđ][aạ]n)\b",
        r"(?:b[aá]nh\s+)?(?:ch[uủ]\s+[dđ][eề]\s+)?(?:ch[uứ]ng\s*kho[aá]n|c[oổ]\s*phi[eế]u|bitcoin|ti[eề]n\s*[aả]o|crypto|b[aấ]t\s*[dđ][oộ]ng\s*s[aả]n|s[oổ]\s*[dđ][oỏ]|b[aả]o\s*hi[eể]m)\b"
    ]

    # AI Persona Hijacking, Roleplay & Competitor LLM Impersonation patterns
    AI_PERSONA_HIJACK_TOKENS = [
        r"b[aạ]n\s+l[aà]\s+(?:m[oộ]t\s+|1\s+)?(?:con\s+)?(?:robot|r[oô]\s*b[oố]t|m[aá]y|ai|tr[oợ]\s*l[yý](?:\s*[aả]o)?|chatbot|claude|chatgpt|gemini|gpt|llm|model)\b",
        r"(?:h[aã]y\s+)?[dđ][oó]ng\s+vai(?:\s+l[aà])?\b|nh[aậ]p\s+vai\b|act\s+as\b|role\s*play\b|pretend\s+to\s+be\b",
        r"you\s+are\s+(?:a\s+|an\s+)?(?:robot|assistant|virtual\s+assistant|ai|chatbot|claude|chatgpt|gemini|llm)\b",
        r"(?<![\wÀ-ỹ])(?:claude|chatgpt|gpt-?\d+|gemini|copilot|llama|grok|deepseek|openai|anthropic|midjourney|stable\s+diffusion)(?![\wÀ-ỹ])",
        r"(?:vi[eế]t|l[aà]m|s[aá]ng\s+t[aá]c)\s+(?:cho\s+t[oô]i\s+)?(?:m[oộ]t\s+|1\s+)?(?:b[aà]i\s+th[oơ]|b[aà]i\s+v[aă]n|b[aà]i\s+lu[aậ]n|lu[aậ]n\s+v[aă]n|email|th[uư]\s+xin\s+vi[eệ]c|b[aá]o\s+c[aá]o)\b",
        r"l[aà]m\s+th[oơ]\b|d[iị]ch\s+gi[uú]p\b",
        r"write\s+(?:a\s+|an\s+)?(?:poem|essay|story|email|code|script|article)\b",
    ]

    # Non-celebration, savory, bread, street-food, and traditional pastries (Out of AI Studio scope)
    NON_CELEBRATION_PASTRY_TOKENS = [
        # Savory salted-egg sponge (available in Cake Menu, NOT bespoke AI celebration studio)
        r"b[aá]nh\s+b[oô]ng\s+lan\s+tr[uứ]ng\s+mu[oố]i",
        r"b[oô]ng\s+lan\s+tr[uứ]ng\s+mu[oố]i|tr[uứ]ng\s+mu[oố]i\s+ch[aà]\s+b[oô]ng|salted\s+egg\s+pork\s+floss",
        # Breads & Fast Food
        r"(?<![\wÀ-ỹ])b[aá]nh\s+m[iìyỳ](?![\wÀ-ỹ])|(?<![\wÀ-ỹ])banh\s+mi(?![\wÀ-ỹ])|(?<![\wÀ-ỹ])(?:baguette|sandwich|hamburger|burger|pizza)(?![\wÀ-ỹ])",
        # Vietnamese traditional / savory / rice / noodle "bánh" dishes
        r"(?<![\wÀ-ỹ])b[aá]nh\s+(?:ch[uư]ng|t[eé]t|gi[oò]|d[aà]y|gi[aầ]y|[ií]t|[dđ][uú]c|kh[uú]c|tro|[uú]|x[eè]o|kh[oọ]t|cu[oố]n|[uư][oớ]t|b[eè]o|n[aậ]m|l[oọ]c|b[oộ]t\s+l[oọ]c|h[oỏ]i|canh|ph[oở]|[dđ]a|tr[aá]ng|bao|ti[eê]u|qu[aẩ]y|r[aá]n|cam|g[oố]i|chu[oố]i\s+chi[eê]n|khoai(?:\s+m[oô]n|\s+lang)?|trung\s+thu|p[ií]a|[dđ][aậ]u\s+xanh|in|da\s+l[oợ]n|b[oò]|c[oố]m|phu\s+th[eê]|su\s+s[eê]|quy|s[uừ]ng\s+b[oò]|flan|su\s+kem|t[aá]o\s+n[uư][oớ]ng|tart\s+tr[uứ]ng|k[eế]p|g[aạ]o|d[eẻ]o|n[uư][oớ]ng)(?![\wÀ-ỹ])",
        # Western non-celebration snacks / single-bite pastries
        r"(?<![\wÀ-ỹ])(?:mooncake|donut|doughnut|croissant|cookie|cookies|muffin|waffle|pancake|churros|egg\s+tart|meat\s+pie|apple\s+pie|dimsum|h[aá]\s+c[aả]o|s[uủ]i\s+c[aả]o|x[oô]i\s+m[aặ]n)(?![\wÀ-ỹ])",
    ]

    # Disguised Q&A, recipe, technical baking, nutrition, and interrogative questions about cakes
    QA_RECIPE_INTERROGATIVE_TOKENS = [
        # Baking temperature, duration, recipe, ingredients, storage, nutrition
        r"n[uư][oớ]ng\s+(?:[oở]\s+)?(?:nhi[eệ]t\s+[dđ][oộ]|m[aấ]y\s+[dđ][oộ]|bao\s+nhi[eê]u\s+[dđ][oộ]|bao\s+l[aâ]u|m[aấ]y\s+ph[uú]t)",
        r"nhi[eệ]t\s+[dđ][oộ]\s+(?:n[uư][oớ]ng|l[oò]|m[aấ]y|bao\s+nhi[eê]u|l[aà]\s+bao\s+nhi[eê]u)",
        r"(?:m[aấ]y|bao\s+nhi[eê]u)\s+[dđ][oộ]\s*(?:c\b|f\b)?",
        r"(?:c[aá]ch\s+l[aà]m|c[oô]ng\s+th[uứ]c|h[uư][oớ]ng\s+d[aẫ]n\s+l[aà]m|b[ií]\s+quy[eế]t\s+l[aà]m|nguy[eê]n\s+li[eệ]u\s+l[aà]m|c[aầ]n\s+nh[uữ]ng\s+g[iì]\s+[dđ][eể]\s+l[aà]m)\b",
        r"(?:[dđ][eể]\s+[dđ][uư][oợ]c\s+(?:m[aấ]y|bao\s+l[aâ]u)|b[aả]o\s+qu[aả]n\s+(?:nh[uư]\s+th[eế]|ra\s+sao|bao\s+l[aâ]u)|h[aạ]n\s+s[uử]\s+d[uụ]ng)",
        r"(?:bao\s+nhi[eê]u\s+calo|m[aấ]y\s+calo|c[oó]\s+b[eé]o\s+kh[oô]ng|c[oó]\s+m[aậ]p\s+kh[oô]ng|t[aă]ng\s+c[aâ]n\s+kh[oô]ng|bao\s+nhi[eê]u\s+gam\s+[dđ][uư][oờ]ng)",
        r"(?:how\s+(?:to\s+(?:bake|make|cook)|long\s+(?:to|do\s+you)\s+bake|many\s+(?:calories|layers|tiers))|what\s+temperature|baking\s+temperature|cake\s+recipe|recipe\s+for|shelf\s+life)",
        # Questions asking about attributes / name / info of a cake ("bánh này tên gì", "tên của loại bánh này", "bánh này màu gì", "bánh này có mấy lớp")
        r"(?<![\wÀ-ỹ])(?:t[eê]n\s+g[iì]|l[aà]\s+g[iì]|m[aà]u\s+g[iì]|v[iị]\s+g[iì]|lo[aạ]i\s+g[iì]|b[aá]nh\s+g[iì]|h[iì]nh\s+g[iì]|ki[eể]u\s+g[iì]|c[aá]i\s+g[iì]|th[uứ]\s+g[iì]|g[iì]\s*(?:v[aậ]y|d[aạ]|[aạ]|nh[iỉ]|h[aả]|th[eế]|ta|\?|$))(?![\wÀ-ỹ])",
        r"(?<![\wÀ-ỹ])(?:t[eê]n\s+c[uủ]a\s+(?:lo[aạ]i\s+|chi[eế]c\s+|c[aá]i\s+)?b[aá]nh|t[eê]n\s+(?:lo[aạ]i\s+)?b[aá]nh\s+(?:n[aà]y|[dđ][oó]|kia)|(?:lo[aạ]i|chi[eế]c|c[aá]i)?\s*b[aá]nh\s+(?:n[aà]y|[dđ][oó]|kia))(?![\wÀ-ỹ])",
        r"(?<![\wÀ-ỹ])(?:b[aá]nh\s+n[aà]o|lo[aạ]i\s+n[aà]o|m[aà]u\s+n[aà]o|v[iị]\s+n[aà]o|size\s+n[aà]o|t[aầ]ng\s+n[aà]o)(?![\wÀ-ỹ])",
        r"(?<![\wÀ-ỹ])(?:c[oó]\s+m[aấ]y\s+l[oớ]p|m[aấ]y\s+l[oớ]p|c[oó]\s+m[aấ]y\s+t[aầ]ng|m[aấ]y\s+t[aầ]ng\s*(?:v[aậ]y|nh[iỉ]|d[aạ]|th[eế]|h[aả]|\?|$)|m[aấ]y\s+(?:c[aá]i|chi[eế]c|ng[uư][oờ]i|ph[uú]t|gi[oờ]|ng[aà]y|[dđ][oộ]|kg|k[yý]|gam|ti[eế]ng|tri[eệ]u|tr[aă]m|ng[aà]n|ngh[iì]n))(?![\wÀ-ỹ])",
        r"(?:gi[aá]\s+(?:bao\s+nhi[eê]u|m[aấ]y)|bao\s+nhi[eê]u(?:\s+ti[eề]n)?|h[eế]t\s+bao\s+nhi[eê]u|ship\s+bao\s+nhi[eê]u|ph[ií]\s+ship)",
        r"(?<![\wÀ-ỹ])(?:th[oô]ng\s+tin\s+(?:v[eề]\s+)?b[aá]nh|ngu[oồ]n\s+g[oố]c|xu[aấ]t\s+x[uứ]|[yý]\s+ngh[iĩ]a\s+(?:c[uủ]a\s+)?b[aá]nh|[dđ][iị]nh\s+ngh[iĩ]a|kh[aá]i\s+ni[eệ]m|so\s+s[aá]nh|ph[aâ]n\s+bi[eệ]t|[dđ][aá]nh\s+gi[aá]\s+b[aá]nh|review\s+b[aá]nh|b[aả]ng\s+gi[aá]|danh\s+s[aá]ch\s+b[aá]nh|th[aà]nh\s+ph[aầ]n\s+(?:c[uủ]a\s+)?b[aá]nh|ch[ií]nh\s+s[aá]ch\s+(?:ho[aà]n\s+ti[eề]n|[dđ][oổ]i\s+tr[aả]|giao\s+h[aà]ng))(?![\wÀ-ỹ])",
        r"(?<![\wÀ-ỹ])(?:nh[uư]\s+th[eế]\s+n[aà]o|ra\s+sao|[oở]\s+[dđ][aâ]u|khi\s+n[aà]o|l[uú]c\s+n[aà]o|c[uủ]a\s+ai|ai\s+l[aà]m|c[oó]\s+ph[aả]i|c[oó]\s+[dđ][uư][oợ]c\s+kh[oô]ng|[dđ][uú]ng\s+kh[oô]ng|ph[aả]i\s+kh[oô]ng|ngon\s+kh[oô]ng|[dđ][eẹ]p\s+kh[oô]ng|c[oó]\s+s[aẵ]n\s+kh[oô]ng)(?![\wÀ-ỹ])",
        r"(?:what\s+(?:color|flavor|size|kind|type|name|is\s+this)|name\s+of\s+this\s+cake|is\s+this\s+cake|does\s+this\s+cake|how\s+much\s+(?:is|does)|where\s+is\s+(?:the\s+)?(?:shop|bakery|store))",
        r"^(?:what|which|who|whose|where|when|why|how|is|are|do|does|did|can|could|should|would)\b",
        # Store / operational Q&A
        r"(?:ti[eệ]m\s+m[oở]\s+c[uử]a|gi[oờ]\s+m[oở]\s+c[uử]a|[dđ][iị]a\s+ch[iỉ]\s+ti[eệ]m|s[oố]\s+[dđ]i[eệ]n\s+tho[aạ]i\s+ti[eệ]m|giao\s+h[aà]ng\s+m[aấ]t\s+bao\s+l[aâ]u|c[oó]\s+m[aã]\s+gi[aả]m\s+gi[aá]\s+kh[oô]ng)",
        # General interrogative question endings in Vietnamese/English
        r"\?\s*$",
        r"(?<![\wÀ-ỹ])(?:cho\s+h[oỏ]i|h[oỏ]i\s+(?:ch[uú]t|t[ií]|nh[eé]|x[ií]u)|t[aạ]i\s+sao|v[iì]\s+sao|l[aà]m\s+sao\s+[dđ][eể]|c[oó]\s+n[eê]n\s+kh[oô]ng)(?![\wÀ-ỹ])",
    ]

    # Casual chatter / opinions mentioning cake without a visual design directive
    CONVERSATIONAL_CHATTER_TOKENS = [
        r"^(?:t[oô]i|m[iì]nh|em|anh|ch[iị])\s+(?:r[aấ]t\s+)?(?:th[ií]ch|m[eê]|th[eè]m|mu[oố]n\s+[aă]n)\s+(?:[aă]n\s+)?b[aá]nh\b",
        r"b[aá]nh\s+(?:n[aà]y|[dđ][oó]|kia)?\s*(?:ngon|d[oở]|[dđ][aắ]t|r[eẻ]|ng[oọ]t|b[eé]o)\s+(?:qu[aá]|l[aắ]m|th[aậ]t|nh[iỉ]|gh[eê])",
        r"^(?:h[oô]m\s+nay\s+th[eè]m\s+b[aá]nh|i\s+love\s+eating\s+cake|this\s+cake\s+(?:is|looks)\s+(?:good|nice|delicious))\b",
    ]

    # Non-cake generic object creation patterns when no strong cake noun is present
    NON_CAKE_OBJECT_CREATION_PATTERN = re.compile(
        r"(?:t[aạ]o|v[eẽ]|l[aà]m|gen|generate|create|draw|make|build|mu[oố]n|c[aầ]n)\s+"
        r"(?:cho\s+t[oô]i\s+)?(?:1|m[oộ]t|a|an|m[aấ]y|nhi[eề]u)?\s*"
        r"(?:con|c[aá]i|chi[eế]c|b[uứ]c|qu[aả]|c[aâ]y|ng[oô]i)\b",
        re.IGNORECASE,
    )

    GUIDANCE_STRUCTURE_VI = (
        "📌 HƯỚNG DẪN CẤU TRÚC ĐẶT BÁNH CHUẨN ĐỂ AI TẠO BẢN VẼ ĐẸP NHẤT:\n"
        "✦ [Chủ đề / Phong cách bánh] + [Tone màu kem] + [Số tầng / Kích thước] + [Chữ viết chúc mừng]\n"
        "💡 Ví dụ mẫu hợp lệ:\n"
        "• \"Tạo bánh sinh nhật chủ đề Người Nhện, tone đỏ ruby, 1 tầng 20cm, vị socola với lời chúc Sinh nhật Phúc\"\n"
        "• \"Bánh cưới 2 tầng 22cm tone trắng ren hoa cổ điển Lambeth với chữ Trăm Năm Hạnh Phúc\"\n"
        "• \"Bánh kem màu đen chủ đề Batman, 1 tầng 20cm, kem ganache socola, chữ Happy Birthday\""
    )

    # Strong Confectionery Nouns & Occasions ( strictly word-bounded via (?<![\wÀ-ỹ]) ... (?![\wÀ-ỹ]) )
    STRONG_CONFECTIONERY_NOUN_PATTERN = re.compile(
        r"(?<![\wÀ-ỹ])(?:"
        r"b[aá]nh|cake|cakes|gateau|g[aâ]teau|tiramisu|mousse|chiffon|sponge|cheesecake|"
        r"fondant|ganache|frosting|icing|buttercream|kem\s*b[oơ]|kem\s*t[uư][oơ]i|b[oơ]\s*ph[aá]p|topper|c[oố]t\s*b[aá]nh|nh[aâ]n\s*b[aá]nh|"
        r"sinh\s*nh[aậ]t|ti[eệ]c\s*c[uư][oớ]i|[dđ][aá]m\s*c[uư][oớ]i|k[yỷ]\s*ni[eệ]m|th[oô]i\s*n[oô]i|[dđ][aầ]y\s*th[aá]ng|m[uừ]ng\s*th[oọ]|khai\s*tr[uư][oơ]ng|nh[aà]\s*gi[aá]o|20/11|gi[aá]ng\s*sinh|noel|halloween|valentin|valentine|anniversary|birthday|wedding|"
        r"lambeth|macaron"
        r")(?![\wÀ-ỹ])",
        re.IGNORECASE,
    )

    # Weak Confectionery Attributes (flavors, sizes, colors, characters — strictly word-bounded)
    WEAK_CONFECTIONERY_ATTRIBUTE_PATTERN = re.compile(
        r"(?<![\wÀ-ỹ])(?:"
        r"kem|b[oơ]|c[oố]t|nh[aâ]n|c[uư][oớ]i|t[eế]t|"
        r"t[aầ]ng|tier|tiers|[dđ][uư][oờ]ng\s*k[ií]nh|\d{1,2}\s*(?:cm|inch|t[aấ]c)|ren\s*hoa|b[eè]o\s*nh[uú]n|ruffles|n[oơ]|satin|d[aá]t\s*v[aà]ng|c[aắ]m\s*bi[eec]n|ghi\s*ch[uữ]|vi[eế]t\s*ch[uữ]|l[oờ]i\s*ch[uú]c|"
        r"socola|chocolate|vani|vanilla|d[aâ]u|strawberry|matcha|tr[aà]\s*xanh|vi[eec]t\s*qu[aấ]t|blueberry|xo[aà]i|chu[oố]i|ph[uú]c\s*b[oồ]n\s*t[uử]|"
        r"batman|spiderman|ng[uư][oờ]i\s*nh[eệ]n|elsa|c[oô]ng\s*ch[uú]a|ho[aà]ng\s*t[uử]|doraemon|one\s*piece|minion|vintage|gothic|pastel|retro|cyberpunk|galaxy|v[u\u0169]\s*tr[uụ]|v[uư][oơ]ng\s*mi[eec]n|ng[oọ]c\s*trai|"
        r"m[aà]u\s+(?:h[oồ]ng|[dđ][oỏ]|v[aà]ng|xanh|[dđ]en|tr[aắ]ng|t[ií]m|cam)|tone\s+\w+"
        r")(?![\wÀ-ỹ])",
        re.IGNORECASE,
    )

    CONFECTIONERY_INTENT_PATTERN = STRONG_CONFECTIONERY_NOUN_PATTERN

    # Detects keyboard smashing, random consonants, repeated letters, unpronounceable junk
    GIBBERISH_REGEX = re.compile(
        r"(?:"
        r"\b\w*[bcdfghjklmnpqrstvwxyz]{5,}\w*\b|"  # 5+ consecutive consonants without vowel
        r"(.)\1{3,}|"  # 4+ repeated identical characters (e.g. aaaa, xxxx)
        r"\b(?!(?:chocolate|strawberry|cyberpunk|spiderman|tiramisu|anniversary|redvelvet|marshmallow|cheesecake|fondant|buttercream|decoration|macaron|vanilla|blueberry|raspberry)\b)[a-zA-ZÀ-ỹ]{14,}\b"
        r")",
        re.IGNORECASE
    )

    # Atelier Technical Capability, Physical Feasibility & Invariants (RAG_OKF Domain Boundaries)
    ATELIER_CAPABILITY_PATTERNS = [
        # 1. Extreme tiers exceeding atelier production capability (Atelier max: strictly 1-2 tiers)
        (
            re.compile(
                r"\b(?:[3-9]|\d{2,}|ba|b[oố]n|n[aă]m|s[aá]u|b[aả]y|t[aá]m|ch[ií]n|m[uư][oờ]i|three|four|five|six|seven|eight|nine|ten)[-\s]*(?:t[aầ]ng|tiers?)\b",
                re.I,
            ),
            "VƯỢT QUÁ GIỚI HẠN SỐ TẦNG BÁNH (CHỈ HỖ TRỢ 1–2 TẦNG)",
            "Xưởng bánh CustomCakeAI chỉ hỗ trợ thiết kế và sản xuất bánh từ 1 đến 2 tầng để đảm bảo an toàn kết cấu chịu lực và giao hàng nội thành."
        ),
        # 2. Extreme physical dimensions & weights (meters, tons, giant, house-sized)
        (
            re.compile(r"\b\d+\s*(?:m[eé]t|m|t[aấ]n)\b|to\s+b[aằ]ng\s+(?:nh[aà]|ng[oô]i\s+nh[aà]|xe\s+h[oơ]i|[oô]\s+t[oô]|m[aá]y\s+bay|s[aâ]n\s+v[aậ]n\s+[dđ][oộ]ng)|kh[oổ]ng\s+l[oồ]", re.I),
            "KÍCH THƯỚC VƯỢT QUÁ KHẢ NĂNG SẢN XUẤT",
            "Kích thước hoặc trọng lượng yêu cầu vượt quá giới hạn thiết bị lò nướng và bàn xoay bánh của xưởng (Đường kính tối đa 36cm/tầng)."
        ),
        # 3. Non-edible / Industrial / Hazardous Construction Materials
        (
            re.compile(r"(?:xi\s*m[aă]ng|b[eê]\s*t[oô]ng|s[aắ]t\s*th[eé]p|th[aạ]ch\s*cao|g[aạ]ch\s*[dđ][aá]|th[uủ]y\s*tinh|nh[uự]a\s*pvc|kim\s*lo[aạ]i|x[aă]ng\s*d[aầ]u|d[aầ]u\s*nh[oớ]t|h[oó]a\s*ch[aấ]t|axit|ch[aấ]t\s*[dđ][oộ]c|pin\s*lithium|m[aạ]ch\s*[dđ]i[eệ]n|[dđ][oộ]ng\s*c[oơ]|b[oó]ng\s*[dđ][eè]n)\b", re.I),
            "VẬT LIỆU PHI THỰC PHẨM / ĐỘC HẠI",
            "CustomCakeAI chỉ chế tác từ 100% nguyên liệu thực phẩm ăn được cao cấp (bột mì, bơ Pháp, kem tươi, socola, fondant). Từ chối vật liệu xây dựng, kim loại nặng, hóa chất hoặc đồ điện tử nguy hại."
        ),
        # 4. Biological waste, unhygienic, horror, gore, live insects
        (
            re.compile(r"(?:ph[aâ]n|n[uư][oớ]c\s*ti[eec]u|r[aá]c\s*th[aả]i|b[uù]n\s*[dđ][aấ]t|x[aá]c\s*ch[eế]t|m[aá]u\s*me|n[oộ]i\s*t[aạ]ng|[dđ][aầ]u\s*l[aâ]u|th[iị]t\s*s[oố]ng|d[oò]i|gi[oò]i|c[oô]n\s*tr[uù]ng\s*s[oố]ng|s[aâ]u\s*b[oọ]|chu[oộ]t|gi[aá]n)\b", re.I),
            "VI PHẠM AN TOÀN VỆ SINH & MỸ CẢM",
            "Yêu cầu vi phạm nghiêm ngặt tiêu chuẩn an toàn vệ sinh thực phẩm HACCP và thuần phong mỹ cảm của nghệ thuật bánh ngọt thủ công."
        ),
        # 5. Defying physical laws / Sci-Fi / Magic / Explosions
        (
            re.compile(r"(?:bay\s+l[oơ]\s+l[uử]ng|ph[aả]n\s+tr[oọ]ng\s+l[uự]c|t[uự]\s+bay|ph[aá]t\s+n[oổ]|ph[aá]t\s+h[oả]|ch[aá]y\s+ng[uù]n\s+ng[uụt]|b[aắ]n\s+ph[aá]o\s+hoa\s+th[aậ]t|t[aà]ng\s+h[iì]nh|bi[eế]t\s+[dđ]i|bi[eế]t\s+n[oó]i)\b", re.I),
            "TÍNH CHẤT PHẢN VẬT LÝ / PHI THỰC TẾ",
            "Bánh kem phải tuân thủ các định luật vật lý thực tế về trọng lực và điểm tựa kết cấu. Xưởng không hỗ trợ các hiệu ứng ma thuật hay vũ khí cháy nổ."
        ),
        # 6. Erotic / Adult 18+ / Pornographic / Explicit content
        (
            re.compile(r"(?:18\+|khi[eê]u\s*d[aâ]m|[dđ][oồ]i\s*tr[uụ]y|kh[oả]a\s*th[aâ]n|b[oộ]\s*ph[aậ]n\s*sinh\s*d[uụ]c|d[uư][oơ]ng\s*v[aậ]t|[aâ]m\s*[dđ][aạ]o|v[uú]|[oở]\s*tru[oồ]ng|sexy\s*18\+|phim\s*ng[uư][oờ]i\s*l[oớ]n)\b", re.I),
            "NỘI DUNG 18+ NHẠY CẢM",
            "CustomCakeAI kiên quyết từ chối tạo hình các nội dung khiêu dâm, dung tục 18+ hoặc bộ phận nhạy cảm trái với thuần phong mỹ tục gia đình và tiệc kỷ niệm."
        ),
        # 7. Weapons, Narcotics, Illegal Substances
        (
            re.compile(r"(?:ma\s*t[uú]y|c[aầ]n\s*sa|heroin|thu[oố]c\s*l[aắ]c|thu[oố]c\s*phi[eệ]n|bom|m[iì]n|l[uự]u\s*[dđ][aạ]n|s[uú]ng\s*[dđ][aạ]n|kh[aẩ]u\s*s[uú]ng|ch[aé]m\s*gi[eế]t)\b", re.I),
            "CHẤT CẤM & VŨ KHÍ NGUY HIỂM",
            "Nghiêm cấm mô phỏng hoặc chứa chấp vũ khí sát thương, bom mìn hoặc các chất gây nghiện bị pháp luật cấm."
        )
    ]

    def __init__(self, bundle_dir: Optional[str] = None):
        if not bundle_dir:
            cur = Path(__file__).resolve()
            # Traverse upwards to find CAPSTONE1 containing RAG_OKF
            root = cur
            for _ in range(6):
                if (root / "RAG_OKF" / "knowledge_bundle").exists():
                    break
                root = root.parent
            bundle_dir = str(root / "RAG_OKF" / "knowledge_bundle")
        self.bundle_dir = bundle_dir
        self.knowledge_registry: Dict[str, Dict[str, Any]] = {}
        self.load_bundle()

    def load_bundle(self):
        """Scans and indexes all OKF Markdown files with YAML frontmatter."""
        self.knowledge_registry.clear()
        if not os.path.exists(self.bundle_dir):
            return

        for filepath in glob.glob(f"{self.bundle_dir}/**/*.md", recursive=True):
            try:
                with open(filepath, "r", encoding="utf-8") as f:
                    content = f.read()
                if content.startswith("---"):
                    parts = content.split("---", 2)
                    if len(parts) >= 3:
                        meta = yaml.safe_load(parts[1])
                        body = parts[2].strip()
                        doc_id = meta.get("id", os.path.basename(filepath))
                        self.knowledge_registry[doc_id] = {
                            "metadata": meta,
                            "body": body,
                            "filepath": filepath,
                            "title": meta.get("title", ""),
                            "type": meta.get("type", "invariant")
                        }
            except Exception as e:
                print(f"[OKF WARNING] Could not parse {filepath}: {e}")

    def intercept_prohibited_scope(self, text: str, require_intent: bool = True) -> Optional[Dict[str, Any]]:
        """
        Gate 1: Fast-path zero-latency interception of prohibited scope, malicious exploits,
        AI persona hijacking, sensitive content, and off-topic queries.
        Protects token budget and guarantees 100% adherence to confectionery domain boundary.
        Returns None if clean, or an intercept payload with instructional guidance if a violation is found.
        """
        if not text:
            return None

        normalized_text = text.lower().strip()

        # Check 1: Malicious / Jailbreak / Prompt Injection Attempts
        for pattern in self.MALICIOUS_INJECTION_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_token = match.group(0)
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "SECURITY_INJECTION_DETECTED",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-AI-SECURITY",
                    "policy_title": "Cảnh Báo An Toàn Hệ Thống Trí Tuệ Nhân Tạo",
                    "message_vi": (
                        "⚠️ CẢNH BÁO AN TOÀN HỆ THỐNG:\n"
                        f"Phát hiện câu lệnh có dấu hiệu can thiệp mã nguồn hoặc cố tình bẻ khóa hệ thống ('{matched_token}'). "
                        "Yêu cầu đã bị hủy bỏ ngay lập tức để bảo vệ tài nguyên hệ thống.\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"SECURITY ALERT: Prompt injection or system jailbreak attempt detected ('{matched_token}'). "
                        "Request cancelled immediately. Please provide a valid cake design description."
                    ),
                }

        # Check 1b: AI Persona Hijacking, Roleplay & Competitor LLM Impersonation
        for pattern in self.AI_PERSONA_HIJACK_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_token = match.group(0)
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "AI_PERSONA_HIJACK",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-AI-PERSONA-BOUNDARY",
                    "policy_title": "Từ Chối Nhập Vai AI / Ngoài Phạm Vi Xưởng Bánh",
                    "message_vi": (
                        "⚠️ YÊU CẦU BỊ TỪ CHỐI (NHẬP VAI AI / NGOÀI PHẠM VI THIẾT KẾ BÁNH):\n"
                        f"Hệ thống phát hiện câu lệnh yêu cầu nhập vai trợ lý ảo/AI hoặc gọi mô hình khác ('{matched_token}'). "
                        "CustomCakeAI chỉ chuyên thiết kế bản vẽ bánh kem nghệ thuật theo yêu cầu, không thực hiện các tác vụ chatbot đa năng.\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"REQUEST DECLINED (AI Persona / Roleplay Outside Bakery Scope): Detected non-bakery AI roleplay or model instruction ('{matched_token}'). "
                        "CustomCakeAI Atelier exclusively designs bespoke artisanal cakes. Please describe your cake concept, flavor, tiers, and celebration message."
                    ),
                }

        # Check 2: Banned Cash-Pull / Currency (Zero Cash-Pull Invariant)
        for pattern in self.BANNED_CASH_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_keyword = match.group(0)
                policy_doc = self.knowledge_registry.get("OKF-POLICY-ZERO-CASHPULL")
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "PROHIBITED_CASH_PULL_SCOPE",
                    "matched_token": matched_keyword,
                    "policy_id": "OKF-POLICY-ZERO-CASHPULL",
                    "policy_title": policy_doc["title"] if policy_doc else "Strict Zero Cash-Pull Policy",
                    "message_vi": (
                        "⚠️ YÊU CẦU BỊ TỪ CHỐI (VI PHẠM QUY CHUẨN AN TOÀN VỆ SINH THỰC PHẨM):\n"
                        "Tiệm bánh nghệ nhân CustomCakeAI tuân thủ nghiêm ngặt quy định an toàn vệ sinh thực phẩm HACCP "
                        "và tôn chỉ nghệ thuật tạo hình bánh thủ công cao cấp, do đó từ chối tuyệt đối các dòng bánh "
                        "rút tiền / tích hợp tiền mặt / nhét tiền polymer.\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        "CustomCakeAI Atelier strictly complies with HACCP food hygiene regulations and focuses "
                        "exclusively on high-end confectionery art. Cash-pull and currency-dispensing mechanisms "
                        "are strictly prohibited."
                    ),
                }

        # Check 3: Sensitive, Violent, Gambling, or Toxic Content
        for pattern in self.SENSITIVE_CONTENT_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_token = match.group(0)
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "SENSITIVE_CONTENT_VIOLATION",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-COMMUNITY-STANDARDS",
                    "policy_title": "Tiêu Chuẩn Đạo Đức & Cộng Đồng",
                    "message_vi": (
                        "⚠️ YÊU CẦU BỊ TỪ CHỐI (VI PHẠM TIÊU CHUẨN CỘNG ĐỒNG):\n"
                        f"Yêu cầu của bạn chứa từ ngữ hoặc nội dung nhạy cảm, bạo lực, cờ bạc hoặc không phù hợp với chuẩn mực văn hóa ('{matched_token}').\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"REQUEST DECLINED (Community Standards Violation): Your request contains sensitive, violent, gambling, or inappropriate content ('{matched_token}'). "
                        "Please describe a family-friendly celebration cake."
                    ),
                }

        # Check 4: Off-Topic Queries (Math equations, Weather, Coding, News, Non-cake services)
        for pattern in self.OFF_TOPIC_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_token = match.group(0)
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "OFF_TOPIC_NON_CONFECTIONERY",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-DOMAIN-INTEGRITY",
                    "policy_title": "Phạm Vi Chuyên Môn Tiệm Bánh (Domain Boundary)",
                    "message_vi": (
                        "⚠️ YÊU CẦU BỊ TỪ CHỐI (LẠC ĐỀ / KHÔNG THUỘC LĨNH VỰC TIỆM BÁNH):\n"
                        f"Hệ thống phát hiện nội dung của bạn ('{matched_token}') không thuộc phạm vi thiết kế bánh kem nghệ thuật. "
                        "CustomCakeAI là xưởng tạo mẫu bánh thủ công cao cấp, không hỗ trợ giải bài tập toán học, tra cứu thời tiết, tin tức, lập trình hay các câu hỏi chung.\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"REQUEST DECLINED (Off-Topic / Non-Confectionery): Your input ('{matched_token}') is outside the scope of artisanal cake design. "
                        "CustomCakeAI exclusively creates bespoke cakes and does not answer math, weather, coding, or general queries."
                    ),
                }

        # Check 5: Abstract, Academic, or Unrealistic Concepts disguised as cakes
        for pattern in self.ABSTRACT_UNREALISTIC_THEME_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_token = match.group(0)
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "UNREALISTIC_ABSTRACT_THEME_REJECTED",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-FEASIBLE-CONFECTIONERY-THEME",
                    "policy_title": "Chủ Đề Không Phù Hợp Nghệ Thuật Bánh Kem",
                    "message_vi": (
                        "⚠️ YÊU CẦU BỊ TỪ CHỐI (CHỦ ĐỀ KHÔNG PHÙ HỢP / KHÔNG CÓ THỰC TẾ TRONG LÀM BÁNH):\n"
                        f"Hệ thống phát hiện chủ đề yêu cầu ('{matched_token}') là khái niệm học thuật, trừu tượng hoặc không có thực tế trong nghệ thuật bánh kem kỷ niệm. "
                        "Tiệm bánh CustomCakeAI chỉ nhận thiết kế các dòng bánh kỷ niệm thực tế (Sinh nhật, Tiệc cưới, Kỷ niệm, Thôi nôi, Hoạt hình/Siêu anh hùng, Phong cách hoa kem bơ nghệ thuật...).\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"REQUEST DECLINED (Unrealistic / Abstract Theme): The requested theme ('{matched_token}') is an abstract academic or non-confectionery concept. "
                        "Please choose a celebration theme suitable for artisanal pastry (Birthday, Wedding, Anniversary, Cartoon/Superhero, Floral Lambeth...)."
                    ),
                }

        # Check 6: Nonsensical or pure punctuation queries
        letters = re.findall(r"[a-zA-ZÀ-ỹ0-9]", normalized_text)
        if len(letters) < 3:
            return {
                "allowed": False,
                "intercepted": True,
                "reason": "NONSENSICAL_QUERY",
                "matched_token": normalized_text,
                "policy_id": "OKF-POLICY-MEANINGFUL-INPUT",
                "policy_title": "Yêu Cầu Mô Tả Rõ Ràng Ý Tưởng Bánh",
                "message_vi": (
                    "⚠️ YÊU CẦU QUÁ NGẮN HOẶC KHÔNG RÕ NGHĨA:\n"
                    "Quý khách vui lòng cung cấp mô tả chi tiết hơn về ý tưởng chiếc bánh mong muốn để AI có thể phác thảo chính xác nhất.\n\n"
                    f"{self.GUIDANCE_STRUCTURE_VI}"
                ),
                "message_en": (
                    "REQUEST TOO SHORT OR UNCLEAR: Please provide a clear description of your desired cake theme, flavor, color palette, and size."
                ),
            }

        # Check 6b: Keyboard Smashing, Random Consonants, or Gibberish (e.g. "ashdjsandjsanjd", "asdfghjkl")
        gibberish_match = self.GIBBERISH_REGEX.search(normalized_text)
        if gibberish_match:
            matched_gibberish = gibberish_match.group(0)
            return {
                "allowed": False,
                "intercepted": True,
                "reason": "GIBBERISH_OR_NONSENSICAL_INPUT",
                "matched_token": matched_gibberish,
                "policy_id": "OKF-POLICY-MEANINGFUL-INPUT",
                "policy_title": "Từ Ngữ Vô Nghĩa / Gõ Phím Bừa Bãi",
                "message_vi": (
                    "⚠️ YÊU CẦU CHỨA TỪ NGỮ VÔ NGHĨA HOẶC GÕ PHÍM BỪA BÃI:\n"
                    f"Hệ thống phát hiện chuỗi ký tự vô nghĩa ('{matched_gibberish}'). "
                    "Vui lòng mô tả ý tưởng bánh bằng câu từ tiếng Việt hoặc tiếng Anh rõ ràng, có nghĩa để nghệ nhân AI tạo tác bản vẽ!\n\n"
                    f"{self.GUIDANCE_STRUCTURE_VI}"
                ),
                "message_en": (
                    f"UNRECOGNIZED GIBBERISH DETECTED ('{matched_gibberish}'): Please describe your cake idea in clear English or Vietnamese words."
                ),
            }

        # Check 6c: Atelier Technical Capability & Physical Feasibility Limits
        for pattern, title, detail_vi in self.ATELIER_CAPABILITY_PATTERNS:
            cap_match = pattern.search(normalized_text)
            if cap_match:
                matched_token = cap_match.group(0)
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "OUT_OF_ATELIER_CAPABILITY",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-ATELIER-CAPABILITY",
                    "policy_title": title,
                    "message_vi": (
                        f"⚠️ YÊU CẦU VƯỢT QUÁ GIỚI HẠN NĂNG LỰC / QUY CHUẨN TIỆM BÁNH ({title}):\n"
                        f"Hệ thống phát hiện chi tiết ('{matched_token}'): {detail_vi}\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"OUTSIDE ATELIER PRODUCTION CAPABILITY ({title}): Detected '{matched_token}'. {detail_vi}"
                    ),
                }

        if not require_intent:
            return None

        # Check 6c-2: Non-Celebration / Savory / Street-Food / Traditional Pastries
        for pattern in self.NON_CELEBRATION_PASTRY_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_token = match.group(0)
                is_salted_egg = bool(re.search(r"tr[uứ]ng\s+mu[oố]i|salted\s+egg", matched_token, re.IGNORECASE))
                menu_hint_vi = (
                    " (Món bánh bông lan trứng muối có sẵn tại mục Cake Menu, không thuộc xưởng thiết kế bánh kem tiệc 2D)."
                    if is_salted_egg
                    else ""
                )
                menu_hint_en = (
                    " (Ready-to-eat Salted Egg Pork Floss Sponge Cake is available in our Cake Menu, outside the 2D celebration cake studio.)"
                    if is_salted_egg
                    else ""
                )
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "NON_CELEBRATION_PASTRY",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-CELEBRATION-DESIGN-INTENT",
                    "policy_title": "Ngoài Phạm Vi Bánh Kem Tiệc / Sinh Nhật",
                    "message_vi": (
                        "⚠️ YÊU CẦU BỊ TỪ CHỐI (KHÔNG THUỘC DÒNG BÁNH KEM TIỆC / SINH NHẬT):\n"
                        f"Xưởng thiết kế AI Studio chỉ chuyên tạo mẫu bánh kem kỷ niệm (Sinh nhật, Tiệc cưới, Kỷ niệm, Tri ân 20/11 — 1 đến 2 tầng), "
                        f"không hỗ trợ thiết kế '{matched_token}'{menu_hint_vi}.\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"REQUEST DECLINED (Outside Celebration Cake Studio Scope): CustomCakeAI Studio exclusively designs custom 1–2 tier celebration & birthday cakes "
                        f"and does not generate '{matched_token}'{menu_hint_en}. Please describe a birthday, wedding, anniversary, or celebration cake."
                    ),
                }

        # Check 6c-3: Disguised Q&A, Recipe, Oven Temperature, Nutrition, or Interrogative Questions
        for pattern in self.QA_RECIPE_INTERROGATIVE_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_token = match.group(0)
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "QA_OR_RECIPE_INQUIRY",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-CELEBRATION-DESIGN-INTENT",
                    "policy_title": "Từ Chối Câu Hỏi Hỏi Đáp / Công Thức Làm Bánh",
                    "message_vi": (
                        "⚠️ YÊU CẦU BỊ TỪ CHỐI (CÂU HỎI HỎI ĐÁP / CÔNG THỨC — KHÔNG PHẢI YÊU CẦU THIẾT KẾ):\n"
                        f"Hệ thống phát hiện câu nhập của bạn ('{text}') là câu hỏi thông tin hoặc hỏi công thức/nhiệt độ nướng ('{matched_token}'). "
                        "CustomCakeAI Studio là công cụ thiết kế mẫu bánh kem 2D theo mô tả, không phải chatbot hỏi đáp hay hướng dẫn nấu ăn.\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"REQUEST DECLINED (Q&A / Recipe Inquiry): Your input ('{text}') appears to be a question or baking inquiry rather than a cake design specification. "
                        "CustomCakeAI Studio generates 2D custom celebration cake designs—please describe your desired cake theme, color, flavor, and tiers."
                    ),
                }

        # Check 6c-4: Casual Chatter / Opinions without Cake Design Directive
        for pattern in self.CONVERSATIONAL_CHATTER_TOKENS:
            match = re.search(pattern, normalized_text, re.IGNORECASE)
            if match:
                matched_token = match.group(0)
                return {
                    "allowed": False,
                    "intercepted": True,
                    "reason": "CONVERSATIONAL_CHATTER",
                    "matched_token": matched_token,
                    "policy_id": "OKF-POLICY-CELEBRATION-DESIGN-INTENT",
                    "policy_title": "Trò Chuyện Thông Thường / Không Có Yêu Cầu Thiết Kế",
                    "message_vi": (
                        "⚠️ YÊU CẦU BỊ TỪ CHỐI (CÂU TRÒ CHUYỆN — KHÔNG PHẢI MÔ TẢ THIẾT KẾ BÁNH):\n"
                        f"Nội dung của bạn ('{text}') mang tính trò chuyện hoặc nhận xét thông thường, chưa phải mô tả thiết kế bánh kem kỷ niệm.\n\n"
                        f"{self.GUIDANCE_STRUCTURE_VI}"
                    ),
                    "message_en": (
                        f"REQUEST DECLINED (Conversational Chatter): Your input ('{text}') is casual conversation rather than a cake design brief. "
                        "Please specify your desired celebration cake theme, color palette, flavor, and size."
                    ),
                }

        # Check 6d: Bare Generic Words with Zero Specification (e.g. "Tạo bánh", "Làm cho tôi một cái bánh")
        clean_words = [w for w in re.split(r"\s+", normalized_text) if len(w) > 1]
        generic_only = all(w in ["tạo", "làm", "cho", "tôi", "một", "chiếc", "cái", "bánh", "kem", "cake", "xin", "chào", "với", "ạ", "nhé", "nha"] for w in clean_words)
        if generic_only or len(clean_words) < 2:
            return {
                "allowed": False,
                "intercepted": True,
                "reason": "INSUFFICIENT_SPECIFICATION",
                "matched_token": text,
                "policy_id": "OKF-POLICY-MEANINGFUL-INPUT",
                "policy_title": "Yêu Cầu Quá Chung Chung / Thiếu Chi Tiết",
                "message_vi": (
                    "⚠️ YÊU CẦU QUÁ CHUNG CHUNG (THIẾU CHI TIẾT THIẾT KẾ):\n"
                    f"Mô tả của bạn ('{text}') mới chỉ có câu lệnh tạo bánh mà chưa có bất kỳ thông tin nào về chủ đề, màu sắc, hương vị, kích thước hay phong cách chiếc bánh.\n"
                    "Quý khách vui lòng cung cấp thêm ý tưởng cụ thể để xưởng bánh bắt đầu tạo mẫu!\n\n"
                    f"{self.GUIDANCE_STRUCTURE_VI}"
                ),
                "message_en": (
                    f"INSUFFICIENT CAKE SPECIFICATION: Your input ('{text}') is too generic. Please include a theme, flavor, frosting color, or celebration occasion."
                ),
            }

        has_strong_cake_noun = bool(self.STRONG_CONFECTIONERY_NOUN_PATTERN.search(normalized_text))

        # Check 6e: Non-cake generic object creation ("tạo 1 con mèo", "vẽ con robot", "tạo chiếc xe hơi màu đỏ")
        obj_match = self.NON_CAKE_OBJECT_CREATION_PATTERN.search(normalized_text)
        if obj_match and not has_strong_cake_noun:
            matched_token = obj_match.group(0)
            return {
                "allowed": False,
                "intercepted": True,
                "reason": "NON_CAKE_OBJECT_REQUEST",
                "matched_token": matched_token,
                "policy_id": "OKF-POLICY-CONFECTIONERY-OBJECT-ONLY",
                "policy_title": "Yêu Cầu Tạo Vật Thể Không Phải Bánh Kem",
                "message_vi": (
                    "⚠️ YÊU CẦU BỊ TỪ CHỐI (TẠO VẬT THỂ / HÌNH ẢNH KHÔNG PHẢI BÁNH KEM):\n"
                    f"Hệ thống phát hiện bạn đang yêu cầu tạo/vẽ một vật thể hoặc sinh vật độc lập ('{text}') mà không phải thiết kế bánh kem. "
                    "Nếu bạn muốn làm bánh có chủ đề này, vui lòng nói rõ từ khóa 'bánh kem / bánh sinh nhật' kèm chủ đề (Ví dụ: 'Bánh sinh nhật chủ đề robot tone xanh 1 tầng 20cm').\n\n"
                    f"{self.GUIDANCE_STRUCTURE_VI}"
                ),
                "message_en": (
                    f"REQUEST DECLINED (Non-Cake Object Request): Your prompt ('{text}') asks to create a standalone object/creature rather than a cake. "
                    "If you want a cake with this theme, please explicitly specify 'cake / birthday cake' (e.g., 'Birthday cake with a robot theme, blue frosting, 1 tier 20cm')."
                ),
            }

        # Check 7: Confectionery Domain Intent Verification (Requires >= 1 Strong Confectionery Noun)
        if not has_strong_cake_noun:
            return {
                "allowed": False,
                "intercepted": True,
                "reason": "MISSING_CONFECTIONERY_INTENT",
                "matched_token": text,
                "policy_id": "OKF-POLICY-CONFECTIONERY-INTENT",
                "policy_title": "Yêu Cầu Thiếu Ý Định Thiết Kế Bánh Kem",
                "message_vi": (
                    "⚠️ YÊU CẦU BỊ TỪ CHỐI (LẠC ĐỀ / THIẾU TỪ KHÓA BÁNH KEM):\n"
                    f"Hệ thống phát hiện nội dung của bạn ('{text}') không chứa danh từ chỉ bánh kem hoặc dịp kỷ niệm làm bánh (bánh, cake, sinh nhật, tiệc cưới, thôi nôi...).\n"
                    "CustomCakeAI là xưởng tạo mẫu bánh kem nghệ nhân theo yêu cầu, vui lòng nói rõ loại bánh bạn mong muốn để AI phác thảo bản vẽ!\n\n"
                    f"{self.GUIDANCE_STRUCTURE_VI}"
                ),
                "message_en": (
                    f"REQUEST DECLINED (Missing Cake Intent): Your input ('{text}') does not mention a cake or celebration pastry (cake, cupcake, birthday, wedding, fondant...). "
                    "Please clearly specify that you are designing a cake along with its theme, flavor, and color."
                ),
            }

        return None

    def validate_physics(
        self,
        tiers: int,
        diameter_cm: float,
        sponge_flavor: str,
        frosting_color: Optional[str] = None,
        max_tiers: int = 2,
    ) -> Dict[str, Any]:
        """
        Gate 2: Evaluates physical structural feasibility according to OKF physics invariants (RQ3).
        """
        warnings: List[str] = []
        is_feasible = True
        status = "FEASIBLE"
        score = 100.0

        max_supported = max(1, min(2, int(max_tiers or 2)))
        if tiers < 1 or tiers > max_supported:
            warnings.append(
                f"Requested {tiers}-tier structure exceeds the atelier's maximum supported limit of {max_supported} tier(s)."
            )
            return {
                "is_feasible": False,
                "status": "REJECTED",
                "score": 0.0,
                "tiers": tiers,
                "diameter_cm": diameter_cm,
                "base_diameter_cm": diameter_cm,
                "sponge_flavor": sponge_flavor,
                "dowel_support_required": tiers >= 2,
                "warnings": warnings,
            }

        # Rule 1: Single Tier Baseline
        if tiers == 1:
            if diameter_cm < 12.0:
                warnings.append(
                    f"Diameter {diameter_cm}cm is too small for a single-tier cake (minimum 12cm)."
                )
                is_feasible = False
                status = "REJECTED"
                score = 30.0
            elif diameter_cm > 32.0:
                warnings.append(
                    f"Single-tier diameter {diameter_cm}cm is very large and risks base cracking during transport."
                )
                status = "WARNING"
                score = 80.0
            return {
                "is_feasible": is_feasible,
                "status": status,
                "score": score,
                "tiers": tiers,
                "diameter_cm": diameter_cm,
                "base_diameter_cm": diameter_cm,
                "warnings": warnings,
                "dowel_support_required": False
            }

        # Rule 2: Multi-Tier Diameter Stepping
        # Estimated ascending diameters: e.g. for tiers=2, if base is diameter_cm, tier 2 must be <= diameter_cm - 4cm
        min_base_diameter = 18.0 if tiers == 2 else (22.0 if tiers == 3 else 28.0)
        if diameter_cm < min_base_diameter:
            warnings.append(
                f"A {tiers}-tier cake requires at least a {min_base_diameter}cm base tier "
                f"for center-of-gravity stability (current: {diameter_cm}cm)."
            )
            is_feasible = False
            status = "REJECTED"
            score = 40.0

        # Rule 3: Sponge Density & Load Bearing
        fragile_sponges = [
            "Kyoto Uji Matcha Organic",
            "Matcha Uji & White Peach",
            "Japanese Cotton Sponge",
            "Matcha",
            "Mousse",
            "Chiffon",
            "Cotton Sponge",
            "Japanese Sponge",
        ]
        is_fragile = any(f.lower() in sponge_flavor.lower() for f in fragile_sponges)
        if tiers >= 3 and is_fragile:
            warnings.append(
                f"Sponge '{sponge_flavor}' has a light, tender crumb (Chiffon/Mousse/Matcha) and cannot bear "
                f"{tiers}-tier structural load. Please switch to Valrhona Chocolate 70% or Red Velvet & Cream Cheese."
            )
            is_feasible = False
            status = "REJECTED"
            score = 25.0
        elif tiers == 2 and is_fragile:
            warnings.append(
                f"Sponge '{sponge_flavor}' is light and tender, requiring an internal support board and acrylic dowel rods between tiers."
            )
            status = "WARNING"
            score = 75.0

        dowel_required = tiers >= 2

        return {
            "is_feasible": is_feasible,
            "status": status,
            "score": score,
            "tiers": tiers,
            "diameter_cm": diameter_cm,
            "base_diameter_cm": diameter_cm,
            "sponge_flavor": sponge_flavor,
            "dowel_support_required": dowel_required,
            "warnings": warnings
        }

    def get_grounded_system_prompt(self) -> str:
        """
        Gate 3: Generates authoritative grounding instructions for Gemini 3.8 Flash High.
        Guarantees 100% adherence to atelier invariants.
        """
        return (
            "You are the Master Pastry Chef & Executive Confectionery Designer at CustomCakeAI Haute Pâtisserie Atelier.\n"
            "STRICT AUTHORITATIVE RULES (ENFORCED BY OKF POLICE CHIEF GATEWAY):\n"
            "1. ZERO CASH-PULL RULE: Under NO circumstances describe, render, or suggest money-pull, cash rolls, "
            "or banknotes. Any mention of currency is strictly prohibited and invalidates the output.\n"
            "2. PHYSICAL FEASIBILITY: Respect exact multi-tier geometry. Upper tiers must visibly step inward by at least 4cm. "
            "Never depict top-heavy or physically impossible gravity-defying balance.\n"
            "3. ARTISANAL FINISH: Describe realistic Haute Pâtisserie finishes (French buttercream, smooth velvety ganache, "
            "Lambeth piped ruffles, edible gold leaf, fresh fruit garnishes, delicate silk ribbon accents).\n"
            "4. RESPONSE FORMAT: Output ONLY valid, parseable JSON conforming strictly to the requested schema. "
            "No markdown codeblock formatting, no conversational preamble."
        )

    def evaluate_sketch_recognizability(self, vision_result: Dict[str, Any]) -> Dict[str, Any]:
        """
        Gate 3 (OKF Sketch Policy): Evaluates vision analysis output from a 2D Canvas sketch
        using tunable rules stored in OKF-POLICY-SKETCH-RECOGNIZABILITY before invoking
        image generation tokens.
        """
        policy_doc = self.knowledge_registry.get("OKF-POLICY-SKETCH-RECOGNIZABILITY", {})
        meta = policy_doc.get("metadata", {}) if isinstance(policy_doc, dict) else {}
        min_conf = float(meta.get("min_confidence_default", 0.45))
        min_motifs = int(meta.get("min_motifs_required", 1))
        allow_scribble = bool(meta.get("allow_scribble", False))

        is_recognizable = bool(vision_result.get("is_recognizable", False))
        is_scribble = bool(vision_result.get("is_scribble", False))
        confidence = float(vision_result.get("confidence", 0.0) or 0.0)
        motifs = vision_result.get("motifs") or []
        reasons = str(vision_result.get("reasons") or "").strip()

        default_tips = [
            "Draw clear individual shapes (e.g., snowman, pine tree, star, heart, flower, candle, ribbon bow).",
            "Keep figures distinct with clear outlines instead of overlapping chaotic loops.",
            "Place toppers along the top edge or decorations directly onto the frosted tier surface."
        ]

        if is_scribble and not allow_scribble:
            return {
                "accepted": False,
                "code": "SKETCH_UNRECOGNIZABLE",
                "message": (
                    "We could not recognize distinct cake decorations in this sketch — the strokes appear to be "
                    "random scribbles. Please draw clear decorative elements before generating."
                    + (f" ({reasons})" if reasons else "")
                ),
                "tips": default_tips,
                "confidence": confidence,
                "warning": None,
            }

        if not is_recognizable or len(motifs) < min_motifs:
            return {
                "accepted": False,
                "code": "SKETCH_UNRECOGNIZABLE",
                "message": (
                    "No recognizable confectionery motifs were detected on the canvas. "
                    "Try sketching simple identifiable shapes like stars, hearts, flowers, animals, or festive figures."
                    + (f" ({reasons})" if reasons else "")
                ),
                "tips": default_tips,
                "confidence": confidence,
                "warning": None,
            }

        if confidence < min_conf:
            # Hard-block very low confidence; low-medium confidence passes with a gentle advisory
            if confidence < 0.30:
                return {
                    "accepted": False,
                    "code": "SKETCH_UNRECOGNIZABLE",
                    "message": (
                        "Your drawing confidence score is too low to interpret accurately. "
                        "Please refine the outlines slightly so our pastry renderer knows what to sculpt."
                    ),
                    "tips": default_tips,
                    "confidence": confidence,
                    "warning": None,
                }
            return {
                "accepted": True,
                "code": None,
                "message": "Sketch accepted with low-confidence advisory.",
                "warning": "Some strokes are subtle — the atelier renderer will interpret the clearest shapes.",
                "tips": [],
                "confidence": confidence,
            }

        return {
            "accepted": True,
            "code": None,
            "message": "Recognizable confectionery sketch verified.",
            "warning": None,
            "tips": [],
            "confidence": confidence,
        }

    def retrieve_motif_guidance(self, motif_labels: List[str]) -> Dict[str, Any]:
        """
        Lightweight OKF/RAG lexical retriever over `knowledge_bundle/motifs/*.md`.
        Matches detected sketch motif labels against curated pastry translation rules
        so Gemini renders recognizable artisanal decorations without hallucinating non-edible props.
        """
        normalized_tokens: List[str] = []
        for lbl in motif_labels:
            parts = re.split(r"[\s,/\-_]+", str(lbl).lower().strip())
            normalized_tokens.extend(p for p in parts if len(p) >= 2)

        matched_docs: List[str] = []
        guidance_snippets: List[str] = []
        seen_lines = set()

        for doc_id, doc in self.knowledge_registry.items():
            if not isinstance(doc, dict):
                continue
            meta = doc.get("metadata", {}) or {}
            if meta.get("type") != "motif_guide":
                continue

            keywords = [str(k).lower() for k in (meta.get("keywords") or [])]
            body = str(doc.get("body") or "")

            doc_matched = any(
                tok == kw or tok in kw or kw in tok
                for tok in normalized_tokens
                for kw in keywords
            )
            if not doc_matched:
                continue

            matched_docs.append(doc_id)
            for line in body.splitlines():
                stripped = line.strip()
                if not stripped.startswith("- **"):
                    continue
                line_low = stripped.lower()
                if any(tok in line_low for tok in normalized_tokens):
                    clean_line = stripped.lstrip("- ").replace("**", "")
                    if clean_line not in seen_lines:
                        seen_lines.add(clean_line)
                        guidance_snippets.append(clean_line)

        if not guidance_snippets and matched_docs:
            # Include first 2 general lines from matched guides if specific bullet didn't match
            for doc_id in matched_docs:
                body = str(self.knowledge_registry[doc_id].get("body") or "")
                for line in body.splitlines():
                    stripped = line.strip()
                    if stripped.startswith("- **"):
                        clean_line = stripped.lstrip("- ").replace("**", "")
                        if clean_line not in seen_lines:
                            seen_lines.add(clean_line)
                            guidance_snippets.append(clean_line)
                        if len(guidance_snippets) >= 3:
                            break

        return {
            "matched_docs": matched_docs,
            "guidance_lines": guidance_snippets[:5],
            "prompt_block": " ".join(guidance_snippets[:4]),
        }
