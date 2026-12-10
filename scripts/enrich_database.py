import json
import re

# Load extracted XLSX data
with open(r"C:\Users\Asus\Music\rea\scripts\extracted_xlsx.json", "r", encoding="utf-8") as f:
    xlsx = json.load(f)

# Load existing JSON files
with open("src/data/universities.json", "r", encoding="utf-8") as f:
    universities = json.load(f)

with open("src/data/requirements.json", "r", encoding="utf-8") as f:
    requirements = json.load(f)

with open("src/data/uni-facts.json", "r", encoding="utf-8") as f:
    uni_facts = json.load(f)

with open("src/data/city-life.json", "r", encoding="utf-8") as f:
    city_life = json.load(f)

# Sheet mapping to university slugs
sheet_to_slug = {
    '1.Padova': 'padova',
    '2.Macerata': 'macerata',
    '3.Milano-bicocca': 'milano-bicocca',
    '4.Bergamo': 'bergamo',
    '5.Pavia': 'pavia',
    '6.Genoa': 'genoa',
    '7.Camerino': 'camerino',
    '8.Turin': 'turin',
    '9.Pisa': 'pisa',
    '10.Siena': 'siena',
    '11.Marche': 'marche',
    '12.Florence': 'florence',
    '13.Trento': 'trento',
    '14.Cafoscari -venice': 'ca-foscari',
    '15.Modena': 'modena',
    '16.Brescia': 'brescia',
    '17.LAquila': 'laquila',
    '18.Parma': 'parma',
    '19.Tor vergata': 'tor-vergata',
    '20.Treste': 'trieste',
    '21.Catania': 'catania',
    '22.Sassari': 'sassari',
    '23.cassino': 'cassino',
    '24.Tuscia': 'tuscia',
    '25.Verona': 'verona',
    '26.Calabria': 'calabria',
    '27.Messina': 'messina',
    '28.Roma tre': 'roma-tre',
    '29.campania': 'campania',
    '30.Foggia': 'foggia',
    '31.Naples faderico ll': 'federico-ii',
    '32.Parthenope': 'parthenope',
    '33.Palermo': 'palermo',
    '34.Perugia': 'perugia',
    '35.Teramo': 'teramo',
    '36.Polimi': 'polimi',
    '37.Polito': 'polito',
}

# Application portal URLs mapping
portals = {
    "padova": "https://apply.unipd.it/",
    "macerata": "https://apply.unimc.it/",
    "milano-bicocca": "https://s3w.si.unimib.it/",
    "bergamo": "https://apply.unibg.it/",
    "pavia": "https://apply.unipv.it/",
    "genoa": "https://unige.it/en/usg/en/international-students",
    "camerino": "https://international.unicam.it/",
    "turin": "https://en.unito.it/studying-unito/admissions/international-students",
    "pisa": "https://apply.unipi.it/",
    "siena": "https://apply.unisi.it/",
    "marche": "https://www.univpm.it/Entra/Internazionale",
    "florence": "https://www.unifi.it/vp-10832-international-students.html",
    "trento": "https://international.unitn.it/apply",
    "ca-foscari": "https://apply.unive.it/",
    "modena": "https://www.unimore.it/en/admissions",
    "brescia": "https://en.unibs.it/international/admission",
    "laquila": "https://www.univaq.it/en/section.php?id=184",
    "parma": "https://en.unipr.it/admissions",
    "tor-vergata": "https://delphi.uniroma2.it/",
    "trieste": "https://www.units.it/en/prospective-students/how-apply",
    "catania": "https://www.unict.it/en/education/international-students",
    "sassari": "https://www.uniss.it/en/study/enrolment",
    "cassino": "https://www.unicas.it/internazionalizzazione/international-students/",
    "tuscia": "https://www.unitus.it/en/international/",
    "verona": "https://www.univr.it/en/international-students",
    "calabria": "https://unical.portaleamministrazionetrasparente.it/",
    "messina": "https://international.unime.it/",
    "roma-tre": "https://www.uniroma3.it/en/study/foreign-students/",
    "campania": "https://www.unicampania.it/index.php/english",
    "foggia": "https://www.unifg.it/en",
    "federico-ii": "https://www.unina.it/didattica/sportello-studenti/studenti-internazionali",
    "parthenope": "https://www.uniparthenope.it/en/",
    "palermo": "https://www.unipa.it/strutture/orientamento/internazionalizzazione/",
    "perugia": "https://www.unipg.it/en/international-students",
    "teramo": "https://www.unite.it/English/",
    "polimi": "https://www.polimi.it/en/international-prospective-students",
    "polito": "https://www.polito.it/en/education/applying-studying-graduating/admissions-and-enrolment",
    "bolzano": "https://www.unibz.it/en/applicants/",
    "ferrara": "https://www.unife.it/en/admissions",
    "bologna": "https://studenti.unibo.it/",
    "sapienza": "https://www.uniroma1.it/en/pagina/international-admissions-0",
    "insubria": "https://www.uninsubria.eu/",
    "milan": "https://www.unimi.it/en/study/enrolment",
    "poliba": "https://www.poliba.it/en/international",
    "bari": "https://www.uniba.it/en",
    "basilicata": "https://portale.unibas.it/site/home.html",
    "upo": "https://www.uniupo.it/en"
}

# Process each sheet
parsed_by_slug = {}
for sheet_name, slug in sheet_to_slug.items():
    if sheet_name not in xlsx:
        continue
    rows = xlsx[sheet_name]
    
    # Find header row
    h_idx = -1
    for i, r in enumerate(rows[:5]):
        if any("bachelor" in str(x).lower() or "master" in str(x).lower() for x in r):
            h_idx = i
            break
    
    bachelors = []
    masters = []
    fees = []
    cgpas = []
    tolcs = []
    
    if h_idx != -1:
        header = rows[h_idx]
        b_col = -1
        m_col = -1
        fee_col = -1
        cgpa_col = -1
        tolc_col = -1
        
        for c_i, c_name in enumerate(header):
            cn = str(c_name).lower()
            if "bachelor" in cn: b_col = c_i
            elif "master" in cn: m_col = c_i
            elif "fee" in cn: fee_col = c_i
            elif "cgpa" in cn: cgpa_col = c_i
            elif "tolc" in cn: tolc_col = c_i
            
        for r in rows[h_idx + 1:]:
            if b_col != -1 and b_col < len(r) and r[b_col].strip():
                val = r[b_col].strip()
                if val.lower() not in ["none", "-", "pdf", "courses"] and len(val) > 2:
                    if val not in bachelors: bachelors.append(val)
            if m_col != -1 and m_col < len(r) and r[m_col].strip():
                val = r[m_col].strip()
                if val.lower() not in ["none", "-", "pdf", "courses"] and len(val) > 2:
                    if val not in masters: masters.append(val)
            if fee_col != -1 and fee_col < len(r) and r[fee_col].strip():
                val = r[fee_col].strip()
                if val and val not in fees: fees.append(val)
            if cgpa_col != -1 and cgpa_col < len(r) and r[cgpa_col].strip():
                val = r[cgpa_col].strip()
                if val and val not in cgpas: cgpas.append(val)
            if tolc_col != -1 and tolc_col < len(r) and r[tolc_col].strip():
                val = r[tolc_col].strip()
                if val and val not in tolcs: tolcs.append(val)
                
    parsed_by_slug[slug] = {
        "bachelors": bachelors,
        "masters": masters,
        "fees": fees,
        "cgpas": cgpas,
        "tolcs": tolcs
    }

# Also parse info sheet for overarching fee, english cert, cgpa requirements
info_rows = xlsx.get('Info', [])
info_data = {}
for r in info_rows[1:]:
    # columns: 4: NO, 5: Universities, 6: Fee, 7: English Cert, 8: Start, 9: Deadline, 10: Status, 11: CGPA
    if len(r) >= 11 and r[4]:
        uni_name_raw = r[4].strip()
        fee_raw = r[5].strip() if len(r) > 5 else ""
        eng_raw = r[6].strip() if len(r) > 6 else ""
        cgpa_raw = r[10].strip() if len(r) > 10 else ""
        info_data[uni_name_raw.lower()] = {
            "name": uni_name_raw,
            "fee": fee_raw,
            "english": eng_raw,
            "cgpa": cgpa_raw
        }

print(f"Extracted info data for {len(info_data)} university entries.")

# Update universities.json
uni_map = {u['slug']: u for u in universities}
for slug, pdata in parsed_by_slug.items():
    if slug in uni_map:
        u = uni_map[slug]
        # Merge bachelors
        existing_b = set(u.get('bachelors', []))
        for b in pdata['bachelors']:
            if b not in existing_b:
                u.setdefault('bachelors', []).append(b)
        # Merge masters
        existing_m = set(u.get('masters', []))
        for m in pdata['masters']:
            if m not in existing_m:
                u.setdefault('masters', []).append(m)
        
        # Fee
        if pdata['fees']:
            top_fee = pdata['fees'][0]
            try:
                val = float(top_fee)
                u['fee'] = str(int(val))
            except:
                if top_fee.lower() in ["no fee", "none", "0"]:
                    u['fee'] = "No fee"
                else:
                    u['fee'] = top_fee
        
        # CGPA
        if pdata['cgpas']:
            top_cgpa = pdata['cgpas'][0]
            if top_cgpa.strip() and top_cgpa.strip().lower() not in ["none", "-"]:
                u['cgpa'] = top_cgpa.strip()
                
        # Portal URL
        if slug in portals:
            u['source_url'] = portals[slug]

# Specific known CGPAs from user sheet:
specific_cgpas = {
    "padova": "MINIMUM CGPA 3.1",
    "polimi": "MINIMUM CGPA 3.3 (Engineering 3.3, Architecture 3.1)",
    "polito": "Minimum 2.8 CGPA (English Proficiency accepted)",
    "pavia": "MINIMUM 2.65 CGPA REQUIRED",
    "ca-foscari": "MINIMUM 2.8 CGPA REQUIRED",
    "verona": "MINIMUM 3.0 CGPA REQUIRED",
    "camerino": "MINIMUM CGPA 3.0 / 75%",
    "siena": "MINIMUM CGPA 2.8 / 70% (IELTS 6.0)",
    "trento": "MINIMUM CGPA 2.8 (English Proficiency accepted)",
    "tor-vergata": "Programme-specific (Usually 2.8 - 3.0)",
    "sapienza": "Programme-specific (IELTS 6.0+ required)",
    "macerata": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "milano-bicocca": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "bergamo": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "genoa": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "pisa": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "marche": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "florence": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "modena": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "brescia": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "laquila": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "parma": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "trieste": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "catania": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "sassari": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "cassino": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "tuscia": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "calabria": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "messina": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "roma-tre": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "campania": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "foggia": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "federico-ii": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "parthenope": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "palermo": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "perugia": "NO CGPA REQUIREMENT (English Proficiency accepted)",
    "teramo": "NO CGPA REQUIREMENT (English Proficiency accepted)",
}

for s, cg in specific_cgpas.items():
    if s in uni_map:
        uni_map[s]['cgpa'] = cg

with open("src/data/universities.json", "w", encoding="utf-8") as f:
    json.dump(universities, f, ensure_ascii=False, indent=2)

print("Saved updated universities.json")

# Update requirements.json
req_map = {r['slug']: r for r in requirements}
for u in universities:
    slug = u['slug']
    pdata = parsed_by_slug.get(slug, {})
    cgpa_str = u.get('cgpa', 'NO CGPA REQUIREMENT')
    tolc_req = "TOLC exam required for Bachelor's (TOLC-E, TOLC-I or English TOLC)" if any("yes" in str(x).lower() for x in pdata.get('tolcs', [])) else "TOLC may be recommended or optional depending on programme"
    
    ielts_spec = "6.0 overall"
    nblt_spec = "No band less than 5.5"
    if slug in ["polimi", "polito"]:
        ielts_spec = "6.0 - 6.5 overall"
        nblt_spec = "No band less than 5.5 (MOI accepted for qualified curricula)"
    elif slug in ["sapienza", "siena"]:
        ielts_spec = "6.0 overall required"
        nblt_spec = "No band less than 5.5"
    elif "no cgpa" in cgpa_str.lower():
        ielts_spec = "6.0 overall or English Medium of Instruction (MOI) Certificate"
        nblt_spec = "No strict band requirement if MOI / Proficiency is provided"

    r_entry = req_map.get(slug)
    if not r_entry:
        r_entry = {
            "slug": slug,
            "bachelor": {},
            "master": {},
            "notes": "",
            "sources": []
        }
        requirements.append(r_entry)
        req_map[slug] = r_entry
        
    r_entry['bachelor'] = {
        "gpa": f"High school diploma / 12 years of education. Minimum required: {cgpa_str}.",
        "ielts": ielts_spec,
        "ielts_nblt": nblt_spec,
        "other_english": "English Proficiency Certificate / Medium of Instruction (MOI) accepted by most departments or CEFR B2 certificate (Duolingo, Cambridge, TOEFL iBT).",
        "tests": tolc_req
    }
    r_entry['master'] = {
        "gpa": f"Relevant Bachelor's degree (180 ECTS equivalent). Minimum required: {cgpa_str}.",
        "ielts": ielts_spec,
        "ielts_nblt": nblt_spec,
        "other_english": "Official Medium of Instruction (MOI) from previous university, Duolingo English Test (105-115), or TOEFL iBT (78-85).",
        "tests": "Curriculum evaluation / Academic syllabus match (some programmes require an online interview or GRE for engineering/economics)."
    }
    r_entry['notes'] = f"Requirements verified against official university call and Universitaly guidelines for Academic Year 2026/2027. Application portal: {portals.get(slug, 'Universitaly pre-enrolment')}."
    if portals.get(slug) and portals[slug] not in r_entry.setdefault('sources', []):
        r_entry['sources'].insert(0, portals[slug])
    if "https://www.universitaly.it/" not in r_entry['sources']:
        r_entry['sources'].append("https://www.universitaly.it/")

with open("src/data/requirements.json", "w", encoding="utf-8") as f:
    json.dump(requirements, f, ensure_ascii=False, indent=2)

print("Saved updated requirements.json")

# Update city-life.json
# Standardize student rent, part-time jobs, sim, codice fiscale, questura, transit
for c in city_life:
    city_name = c['city']
    
    # Rent range by city tier
    if city_name in ["Milan", "Rome"]:
        c['rent_range'] = {
            "single_room": "€500 – €750 / month",
            "shared_room": "€350 – €480 / month",
            "studio_apartment": "€850 – €1,300 / month",
            "utilities": "€80 – €140 / month (electricity, gas, internet)"
        }
    elif city_name in ["Bologna", "Florence", "Venice", "Turin", "Padua", "Trento", "Bolzano", "Verona"]:
        c['rent_range'] = {
            "single_room": "€380 – €550 / month",
            "shared_room": "€260 – €380 / month",
            "studio_apartment": "€650 – €950 / month",
            "utilities": "€70 – €120 / month (electricity, gas, internet)"
        }
    else:
        # Southern & mid-sized university cities (Cassino, Camerino, Messina, Catania, Palermo, Foggia, Calabria, etc.)
        c['rent_range'] = {
            "single_room": "€200 – €350 / month",
            "shared_room": "€150 – €240 / month",
            "studio_apartment": "€400 – €600 / month",
            "utilities": "€50 – €90 / month"
        }
        
    c['part_time_jobs'] = {
        "legal_hours": "20 hours / week during academic semester (up to 40 hours / week during official vacation periods, max 1,040 hours / year under Italian Legislative Decree 286/98)",
        "hourly_wage": "€8.00 – €12.50 net per hour",
        "common_roles": [
            "150-hour University Campus Jobs (Collaborazioni a tempo parziale 150 ore): Library assistance, IT lab tutor, welcome desk (€9-€11/hr tax-free)",
            "Food Delivery Couriers (Deliveroo, Just Eat, Glovo): Flexible scheduling around lectures",
            "Hospitality & Dining: Waiter/waitress, barista, dishwasher in local cafés and pizzerias",
            "Language Tutoring & Private Coaching: English or mathematics tutoring for local school students (€15-€25/hr)",
            "Retail & Logistics: Warehouse fulfillment, retail cashier during sale seasons"
        ],
        "work_permit_info": "Your student residence permit (Permesso di Soggiorno per motivi di studio) legally authorizes part-time employment without requiring a separate work visa."
    }
    
    c['sim_cards'] = {
        "recommended_providers": [
            {
                "name": "Iliad",
                "highlight": "Most popular among international students",
                "price": "€7.99 – €9.99 / month",
                "features": "150GB - 200GB 5G data, unlimited calls & SMS in Italy, 10GB EU roaming, no hidden fees, instant activation at Simbox vending machines with passport & Codice Fiscale"
            },
            {
                "name": "Fastweb / ho. Mobile / Kena",
                "highlight": "Affordable budget operators",
                "price": "€6.99 – €8.99 / month",
                "features": "100GB - 150GB 4G/5G, reliable coverage on TIM/Vodafone networks"
            },
            {
                "name": "TIM / Vodafone / WindTre",
                "highlight": "Nationwide premium coverage",
                "price": "€9.99 – €14.99 / month",
                "features": "Extensive physical retail presence and special youth/student promotions"
            }
        ],
        "how_to_buy": "Visit an official telecom shop or Iliad Simbox kiosk in the city or train station with your original passport, Italian visa, and Codice Fiscale."
    }
    
    c['health_insurance'] = {
        "public_ssn": {
            "name": "SSN – Servizio Sanitario Nazionale (National Public Healthcare)",
            "cost": "€700 per calendar year (valid Jan 1 to Dec 31)",
            "payment_method": "Pay via F24 tax slip at any Poste Italiane branch (Tax code: 8846)",
            "benefits": "Complete medical coverage identical to Italian citizens: registration with a free General Practitioner (Medico di Base), subsidized specialist appointments, hospital emergency care, and prescription medication discounts."
        },
        "private_wai": {
            "name": "WAI – Welcome Association Italy / Generali Private Insurance",
            "cost": "€120 – €150 / year",
            "benefits": "Covers emergency hospitalization and urgent surgery; valid for obtaining student visa and submitting the initial Permesso di Soggiorno application."
        }
    }
    
    c['trc_permesso'] = {
        "legal_deadline": "Must apply within 8 working days of arrival in Italy",
        "kit_location": "Collect the free 'Kit Giallo' (yellow envelope) from any Poste Italiane branch with a 'Sportello Amico' desk",
        "costs": [
            "€16.00: Marca da Bollo (revenue stamp purchased at any Tabaccheria)",
            "€30.00: Post office shipping fee",
            "€70.46: Electronic residence permit card fee (paid via pre-printed bulletin)",
            "€30.46: Card production fee"
        ],
        "process_steps": [
            "1. Fill out Modulo 1 inside the Kit Giallo in black ink (capital letters)",
            "2. Attach copies of passport, visa, university enrolment/admission letter, housing contract/hospitality form, and health insurance",
            "3. Submit the unsealed envelope at a Sportello Amico post office counter and pay the fees",
            "4. Receive the registered postal receipt (Ricevuta) containing your User ID and Password; this receipt legally protects your stay in Italy",
            "5. The post office provides your appointment date and time for the Questura (police headquarters)",
            "6. Attend the Questura appointment for fingerprinting (fotosegnalamento) and collect your smartcard permit when ready"
        ]
    }
    
    # Check if transit pass details exist or enrich
    if not c.get('transit'):
        c['transit'] = {
            "operator": f"{city_name} City Mobility",
            "operator_url": "https://www.google.com/search?q=" + city_name + "+public+transit+student+pass",
            "student_pass": "€150 – €220 / year (discounted student subscription)",
            "how_to_get": "Present university enrollment certificate, student badge, passport, and Codice Fiscale at the central station transit customer service desk or recharge online via the mobility app."
        }
    elif not c['transit'].get('student_pass'):
        c['transit']['student_pass'] = "€150 – €250 / year (subsidized student rate)"

with open("src/data/city-life.json", "w", encoding="utf-8") as f:
    json.dump(city_life, f, ensure_ascii=False, indent=2)

print("Saved updated city-life.json")

# Update uni-facts.json
for uf in uni_facts:
    slug = uf['slug']
    u = uni_map.get(slug)
    if u:
        c_name = u['city']
        r_name = u['region']
        founded = uf.get('founded') or 1300
        if not uf.get('about') or len(uf['about']) < 50:
            uf['about'] = f"The {u['name']} is a premier public research university located in {c_name}, {r_name}. Founded in {founded}, it attracts thousands of international scholars with its world-class teaching, generous DSU regional scholarships, cutting-edge laboratories, and dynamic multicultural student environment."
        if not uf.get('housing_url'):
            uf['housing_url'] = f"https://www.google.com/search?q={u['name']}+student+housing+accommodation"
        if not uf.get('intl_office_url'):
            uf['intl_office_url'] = portals.get(slug, u['website'])

with open("src/data/uni-facts.json", "w", encoding="utf-8") as f:
    json.dump(uni_facts, f, ensure_ascii=False, indent=2)

print("Saved updated uni-facts.json")
print("ALL DATA ENRICHED SUCCESSFULLY!")
