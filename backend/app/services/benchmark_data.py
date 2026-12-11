"""Curated reference salary benchmark catalog with explicit provenance and honesty boundaries.

All benchmarks are clearly marked as curated reference estimates (`is_illustrative_estimate=True`)
derived from typical published compensation bands unless a live survey dataset is connected.
If a role cannot be matched cleanly, the engine returns Insufficient Data instead of fabricating.
"""

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple


CURRENCY_TO_INR: Dict[str, float] = {
    "INR": 1.0,
    "USD": 84.0,
    "EUR": 91.0,
    "GBP": 106.0,
}

CURRENCY_SYMBOLS: Dict[str, str] = {
    "INR": "₹",
    "USD": "$",
    "EUR": "€",
    "GBP": "£",
}

CITY_MULTIPLIERS: Dict[str, Tuple[str, float]] = {
    "bengaluru": ("Bengaluru", 1.14),
    "bangalore": ("Bengaluru", 1.14),
    "mumbai": ("Mumbai", 1.12),
    "delhi": ("Delhi NCR", 1.08),
    "new delhi": ("Delhi NCR", 1.08),
    "gurgaon": ("Delhi NCR", 1.08),
    "gurugram": ("Delhi NCR", 1.08),
    "noida": ("Delhi NCR", 1.05),
    "hyderabad": ("Hyderabad", 1.05),
    "pune": ("Pune", 1.00),
    "chennai": ("Chennai", 0.98),
    "kolkata": ("Kolkata", 0.92),
    "ahmedabad": ("Ahmedabad", 0.90),
    "jaipur": ("Jaipur", 0.86),
    "remote": ("Remote (India Reference)", 0.98),
    "san francisco": ("San Francisco (US Scale)", 3.8),
    "new york": ("New York (US Scale)", 3.6),
    "seattle": ("Seattle (US Scale)", 3.4),
    "london": ("London (UK Scale)", 2.9),
}

HIGH_VALUE_SKILLS = {
    "kubernetes",
    "docker",
    "terraform",
    "aws",
    "gcp",
    "azure",
    "pytorch",
    "tensorflow",
    "llm",
    "generative ai",
    "rust",
    "golang",
    "go",
    "system design",
    "microservices",
    "penetration testing",
    "cloud security",
    "siem",
    "soc",
    "typescript",
    "react",
    "next.js",
    "node.js",
    "fastapi",
    "python",
    "sql",
    "figma",
}


@dataclass(frozen=True)
class RoleBenchmarkSpec:
    """Monthly base benchmarks in INR (Pune / Tier-1 baseline) across experience tiers."""

    category_id: str
    label: str
    keywords: Tuple[str, ...]
    # Tuple of (low, median, high) monthly INR
    bands_inr: Dict[str, Tuple[int, int, int]]
    source_name: str
    updated_date: str


ROLE_BENCHMARKS: List[RoleBenchmarkSpec] = [
    RoleBenchmarkSpec(
        category_id="software_engineering",
        label="Software & Web Engineering",
        keywords=(
            "software",
            "developer",
            "frontend",
            "backend",
            "full stack",
            "fullstack",
            "react",
            "node",
            "python",
            "java",
            "android",
            "ios",
            "devops",
            "cloud",
            "qa",
            "sde",
            "swe",
            "web dev",
            "coding",
        ),
        bands_inr={
            "internship": (12_000, 22_000, 45_000),
            "fresher": (28_000, 45_000, 85_000),
            "0-2 years": (38_000, 62_000, 120_000),
            "2-5 years": (75_000, 125_000, 230_000),
            "5+ years": (140_000, 220_000, 380_000),
        },
        source_name="JobSentinel Reference Engineering Salary Index (Curated India Tech Bands)",
        updated_date="2026-10",
    ),
    RoleBenchmarkSpec(
        category_id="data_analytics",
        label="Data Science, ML & Analytics",
        keywords=(
            "data analyst",
            "data scientist",
            "machine learning",
            "ml ",
            "ai ",
            "business analyst",
            "analytics",
            "bi analyst",
            "power bi",
            "tableau",
        ),
        bands_inr={
            "internship": (10_000, 20_000, 40_000),
            "fresher": (25_000, 42_000, 78_000),
            "0-2 years": (35_000, 58_000, 110_000),
            "2-5 years": (70_000, 118_000, 210_000),
            "5+ years": (135_000, 210_000, 360_000),
        },
        source_name="JobSentinel Reference Analytics & AI Compensation Index (Curated India Tech Bands)",
        updated_date="2026-10",
    ),
    RoleBenchmarkSpec(
        category_id="cybersecurity",
        label="Cybersecurity & Security Operations",
        keywords=(
            "cyber",
            "security",
            "soc ",
            "infosec",
            "penetration",
            "vapt",
            "ethical hacker",
        ),
        bands_inr={
            "internship": (10_000, 18_000, 35_000),
            "fresher": (26_000, 40_000, 72_000),
            "0-2 years": (36_000, 56_000, 105_000),
            "2-5 years": (72_000, 120_000, 200_000),
            "5+ years": (130_000, 205_000, 340_000),
        },
        source_name="JobSentinel Reference InfoSec Salary Bands (Curated India Market Estimate)",
        updated_date="2026-10",
    ),
    RoleBenchmarkSpec(
        category_id="ui_ux_design",
        label="UI/UX & Product Design",
        keywords=(
            "ui/ux",
            "ui ux",
            "ux ",
            "ui ",
            "product designer",
            "graphic design",
            "figma",
            "visual designer",
        ),
        bands_inr={
            "internship": (8_000, 15_000, 30_000),
            "fresher": (22_000, 35_000, 62_000),
            "0-2 years": (30_000, 48_000, 88_000),
            "2-5 years": (58_000, 95_000, 170_000),
            "5+ years": (110_000, 175_000, 290_000),
        },
        source_name="JobSentinel Reference Design Compensation Bands (Curated India Estimate)",
        updated_date="2026-10",
    ),
    RoleBenchmarkSpec(
        category_id="product_management",
        label="Product Management",
        keywords=("product manager", "apm", "product management", "product owner"),
        bands_inr={
            "internship": (12_000, 22_000, 42_000),
            "fresher": (32_000, 50_000, 95_000),
            "0-2 years": (45_000, 75_000, 135_000),
            "2-5 years": (90_000, 145_000, 250_000),
            "5+ years": (160_000, 240_000, 410_000),
        },
        source_name="JobSentinel Reference Product Compensation Index (Curated India Estimate)",
        updated_date="2026-10",
    ),
    RoleBenchmarkSpec(
        category_id="digital_marketing",
        label="Digital Marketing & Growth",
        keywords=(
            "marketing",
            "growth",
            "seo",
            "social media",
            "performance marketing",
            "brand",
            "business development",
            "sales",
        ),
        bands_inr={
            "internship": (6_000, 12_000, 22_000),
            "fresher": (18_000, 28_000, 46_000),
            "0-2 years": (24_000, 38_000, 65_000),
            "2-5 years": (42_000, 70_000, 125_000),
            "5+ years": (80_000, 130_000, 220_000),
        },
        source_name="JobSentinel Reference Growth & Marketing Bands (Curated India Estimate)",
        updated_date="2026-10",
    ),
    RoleBenchmarkSpec(
        category_id="content_operations",
        label="Content, HR & Operations",
        keywords=(
            "content",
            "writer",
            "copywriter",
            "human resources",
            "hr ",
            "recruiter",
            "operations",
            "customer support",
            "support executive",
        ),
        bands_inr={
            "internship": (6_000, 11_000, 20_000),
            "fresher": (16_000, 25_000, 42_000),
            "0-2 years": (22_000, 34_000, 58_000),
            "2-5 years": (38_000, 60_000, 105_000),
            "5+ years": (70_000, 110_000, 185_000),
        },
        source_name="JobSentinel Reference Operations & People Bands (Curated India Estimate)",
        updated_date="2026-10",
    ),
    RoleBenchmarkSpec(
        category_id="data_entry_admin",
        label="Data Entry, Back Office & Clerical",
        keywords=(
            "data entry",
            "typing",
            "form filling",
            "back office",
            "back-office",
            "clerical",
            "copy paste",
            "telecalling",
            "assistant",
        ),
        bands_inr={
            "internship": (5_000, 8_500, 15_000),
            "fresher": (10_000, 15_000, 24_000),
            "0-2 years": (12_000, 18_000, 28_000),
            "2-5 years": (18_000, 26_000, 40_000),
            "5+ years": (25_000, 36_000, 55_000),
        },
        source_name="JobSentinel Reference Admin & Clerical Stipend Index (Curated India Estimate)",
        updated_date="2026-10",
    ),
    RoleBenchmarkSpec(
        category_id="finance_accounting",
        label="Finance, Accounting & Audit",
        keywords=("finance", "accounting", "accountant", "audit", "tax", "financial"),
        bands_inr={
            "internship": (8_000, 14_000, 28_000),
            "fresher": (20_000, 32_000, 55_000),
            "0-2 years": (28_000, 45_000, 80_000),
            "2-5 years": (50_000, 85_000, 150_000),
            "5+ years": (95_000, 155_000, 260_000),
        },
        source_name="JobSentinel Reference Finance & Audit Bands (Curated India Estimate)",
        updated_date="2026-10",
    ),
]


def match_role_benchmark(job_title: str) -> Optional[RoleBenchmarkSpec]:
    """Match a job title to a curated benchmark role category; return None if unrecognized."""
    title_norm = f" {job_title.strip().lower()} "
    best_match: Optional[RoleBenchmarkSpec] = None
    best_score = 0

    for spec in ROLE_BENCHMARKS:
        hits = sum(len(kw.strip()) for kw in spec.keywords if kw in title_norm)
        if hits > best_score:
            best_score = hits
            best_match = spec

    return best_match


def resolve_location_multiplier(
    city: Optional[str],
    state: Optional[str],
    country: str,
    currency: str,
    work_arrangement: str,
) -> Tuple[str, float]:
    """Resolve transparent geographic benchmark multiplier."""
    country_norm = (country or "India").strip().lower()
    city_norm = (city or "").strip().lower()
    state_norm = (state or "").strip().lower()

    if city_norm in CITY_MULTIPLIERS:
        label, mult = CITY_MULTIPLIERS[city_norm]
        return label, mult

    for key, (label, mult) in CITY_MULTIPLIERS.items():
        if key in city_norm or (state_norm and key in state_norm):
            return label, mult

    if country_norm in {"usa", "us", "united states", "canada"} or currency == "USD":
        return f"{country.strip() or 'US'} (International Reference)", 3.2
    if country_norm in {"uk", "united kingdom", "germany", "europe"} or currency in {
        "EUR",
        "GBP",
    }:
        return f"{country.strip() or 'Europe/UK'} (International Reference)", 2.7

    if work_arrangement == "remote":
        return "Remote (India Baseline)", 0.98
    if city_norm:
        return f"{city.strip()} (India Tier-2 Baseline)", 0.88
    return "India (National Reference Baseline)", 1.0
