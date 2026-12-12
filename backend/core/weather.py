"""Usual daytime high for a bill's month and city, from a public dataset on Amazon S3.

Dataset: NOAA Global Historical Climatology Network (Registry of Open Data on AWS).
The bucket is public, so this needs no AWS account, key or payment.
"""
import re
import urllib.request
from functools import lru_cache

BUCKET = "https://noaa-ghcn-pds.s3.amazonaws.com/csv/by_station/{}.csv"
TAIL = 400_000  # bytes: the last several years, instead of the whole file

# words that identify the company -> (city, weather station)
CITIES = {
    "lesco lahore": ("Lahore", "PK000041640"), "pesco peshawar": ("Peshawar", "PKM00041530"),
    "iesco islamabad": ("Islamabad", "PKM00041571"), "gepco gujranwala": ("Sialkot", "PKM00041600"),
    "fesco faisalabad": ("Sargodha", "PKM00041594"), "mepco multan": ("Multan", "PKM00041675"),
    "hesco hyderabad": ("Hyderabad", "PKM00041764"), "qesco quetta": ("Quetta", "PKM00041660"),
    "k-electric karachi kesc": ("Karachi", "PKM00041780"),
}
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
          "October", "November", "December"]


def _city(disco: str):
    d = disco.lower()
    return next((v for k, v in CITIES.items() if any(w in d for w in k.split())), None)


def _month(text: str) -> int | None:
    """'NOV 2025', 'March 2025', '2025-03' or '03/2025' -> month number."""
    t = text.lower()
    for i, name in enumerate(MONTHS, 1):
        if re.search(rf"\b{name[:3].lower()}", t):
            return i
    m = re.search(r"\b\d{4}[-/](\d{1,2})\b", t) or re.search(r"\b(\d{1,2})[-/]\d{4}\b", t)
    return int(m[1]) if m and 1 <= int(m[1]) <= 12 else None


@lru_cache(maxsize=32)
def _highs(station: str) -> dict[int, float]:
    """Average daily high in °C for each calendar month."""
    req = urllib.request.Request(BUCKET.format(station), headers={"Range": f"bytes=-{TAIL}"})
    with urllib.request.urlopen(req, timeout=10) as r:
        rows = r.read().decode("ascii", "ignore").splitlines()[1:]  # the first row is cut off
    days: dict[int, list[float]] = {}
    for row in rows:
        c = row.split(",")
        if len(c) > 5 and c[2] == "TMAX" and not c[5]:  # c[5] is set when a reading failed NOAA's checks
            days.setdefault(int(c[1][4:6]), []).append(int(c[3]) / 10)
    return {m: sum(v) / len(v) for m, v in days.items() if len(v) >= 30}


def usual_high(disco: str, billing_month: str) -> dict | None:
    """{"city", "month", "high_c"}, or None if the company or month isn't recognised."""
    place, month = _city(disco), _month(billing_month)
    if not place or not month:
        return None
    high = _highs(place[1]).get(month)
    return None if high is None else {"city": place[0], "month": MONTHS[month - 1], "high_c": round(high)}
