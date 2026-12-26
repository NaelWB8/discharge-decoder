"""Put a note's shorthand and everyday wording into one common form, so checker.py can compare them.

No AI in this file. Both the note and the plain sentence go through common_form(), so a mistake
here can only make them look the same if it treats two different things as one. Keep that in mind
when adding to these lists: only join words that mean the same thing to a patient.
"""
import re
from datetime import date

NUMBER_WORDS = {w: str(n) for n, w in enumerate(
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen "
    "fifteen sixteen seventeen eighteen nineteen twenty".split())} | {
    "thirty": "30", "forty": "40", "fifty": "50", "sixty": "60"}

# How each unit can be written after a number.
_UNIT_NAMES = {
    "mg": "mg mgs milligram milligrams", "mcg": "mcg mcgs ug microgram micrograms",
    "g": "g gm gms gram grams", "kg": "kg kgs kilo kilos kilogram kilograms",
    "ml": "ml mls millilitre millilitres milliliter milliliters", "l": "l litre litres liter liters",
    "unit": "unit units iu", "mmol": "mmol", "meq": "meq", "%": "% percent",
    "celsius": "c celsius centigrade", "fahrenheit": "f fahrenheit", "degree": "degree degrees",
    "minute": "minute minutes min mins", "hour": "hour hours hr hrs h", "day": "day days d",
    "week": "week weeks wk wks", "month": "month months mth mths", "year": "year years yr yrs",
    "time": "time times", "dose": "dose doses", "pill": "pill pills tablet tablets tab tabs",
    "capsule": "capsule capsules cap caps", "puff": "puff puffs", "drop": "drop drops gtt gtts",
    "spray": "spray sprays", "patch": "patch patches", "sachet": "sachet sachets",
    "spoon": "spoonful spoonfuls teaspoon teaspoons", "injection": "injection injections",
    "suppository": "suppository suppositories"}
UNITS = {word: unit for unit, words in _UNIT_NAMES.items() for word in words.split()}

STRENGTH = {"mg", "mcg", "g", "ml", "unit", "mmol", "meq", "%"}
FORMS = {"pill", "capsule", "puff", "drop", "spray", "patch", "sachet", "spoon", "injection",
         "suppository"}
AMOUNTS = STRENGTH | FORMS

MONTHS = ("january february march april may june july august september october november "
          "december").split()
_MONTH = "|".join(f"{m}|{m[:3]}" for m in MONTHS) + "|sept"
_FORM = r"(?:tab(?:let)?s?|pills?|cap(?:sule)?s?|sachets?|patch(?:es)?)\b"
_NUM = r"\d+(?:\.\d+)?"


def tidy(text):
    """One kind of dash, quote mark and space."""
    for old, new in {"\u2013": "-", "\u2014": "-", "\u2212": "-", "\u2011": "-", "\u2010": "-",
                     "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u00a0": " ",
                     "\u202f": " ", "\u00d7": "x", "\u00b5": "u", "\u03bc": "u", "\u2265": ">=",
                     "\u2264": "<=", "\u00bd": " 1/2", "\u00bc": " 1/4", "\u00be": " 3/4",
                     "\u2022": "-", "\u00b7": "-", "\u2026": "..."}.items():
        text = text.replace(old, new)
    return " ".join(text.split())


# ---- dates and clock times ----------------------------------------------------------------

def _named(day, month, year):
    number = next(n for n, m in enumerate(MONTHS, 1) if m[:3] == month[:3])
    return f" date:{year or '----'}-{number:02d}-{int(day):02d} "


def _numeric(match):
    a, b, year = int(match[1]), int(match[2]), match[3]
    if len(year) == 2:
        year = "20" + year
    if a > 12 >= b >= 1 and a <= 31:
        return f" date:{year}-{b:02d}-{a:02d} "
    if b > 12 >= a >= 1 and b <= 31:
        return f" date:{year}-{a:02d}-{b:02d} "
    if a == b and a <= 12:
        return f" date:{year}-{a:02d}-{b:02d} "
    return f" date:{a}/{b}/{year} "  # 5/7 could be 5 July or 7 May, so it is left as written


def _clock(match):
    hour, minute, half = int(match[1]), match[2] or "00", (match[3] or "").replace(".", "")
    if half:
        hour = hour % 12 + (12 if half == "pm" else 0)
    return f" clock:{hour:02d}:{minute} "


def _dates(text):
    text = re.sub(r"\b(\d{4})-(\d{2})-(\d{2})\b", r" date:\1-\2-\3 ", text)
    text = re.sub(r"(?<![\d/.:-])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?![\d/])", _numeric, text)
    text = re.sub(rf"\b(\d{{1,2}})(?:st|nd|rd|th)?(?: of)? ({_MONTH})\b\.?,?(?: (\d{{4}}))?",
                  lambda m: _named(m[1], m[2], m[3]), text)
    text = re.sub(rf"\b({_MONTH})\.? (\d{{1,2}})(?:st|nd|rd|th)?\b(?!:)(?:,? (\d{{4}}))?",
                  lambda m: _named(m[2], m[1], m[3]), text)
    text = re.sub(r"(?<![\d:])(\d{1,2}):(\d{2})(?!\d)\s*([ap]\.?m\b\.?)?", _clock, text)
    return re.sub(r"\b(\d{1,2})()\s*([ap]\.?m)\b\.?", _clock, text)


# ---- shorthand ----------------------------------------------------------------------------
# Order matters. Every pattern is matched in lower case, after dates and numbers are tidied.

_PART = r"eyes?|ears?|arms?|legs?|knees?|hips?|hands?|foot|feet|ankles?|shoulders?|wrists?|side|nostrils?"
SHORTHAND = [
    (r"\bw/o\b", "without"), (r"\bw/", "with "), (r"\band/or\b", "or"),
    (r"\bf ?/ ?u\b|\bfollow-?up\b", "follow up"), (r"\bn ?[/&] ?v\b", "nausea and vomiting"),
    (r"\ba ?& ?e\b", "emergency department"), (r"\brted\b", "return to emergency department"),
    (r"\bp/o\b", "by mouth"), (r"&|\+", " and "),
    # Limits
    (r">=", " at least "), (r"<=", " max "), (r">", " above "), (r"<", " below "),
    (r"\b(?:not|never) (?:to )?(?:take |use |have |exceed |be )*(?:any )?more than\b|\bno more than\b"
     r"|\b(?:not|never) (?:to )?exceed(?:ing)?\b|\b(?:a |the )?max(?:imum)?\b\.?(?: dose)?(?: is)?(?: of)?(?=[ :]|$)"
     r"|\bat most\b|\bup to\b(?= \d)", "max"),
    (rf"\b({_NUM})( ?[a-z%]+)? or (?:above|higher|more|over)\b", r"at least \1\2"),
    (r"(?<!\d )\b(?:a )?min(?:imum)? of\b", "at least"),
    (r"\b(?:higher|greater|more) than\b|\bover(?= \d)|\bexceed(?:s|ing)?\b", "above"),
    (r"\b(?:lower|less|fewer) than\b|\bunder(?= \d)", "below"),
    (r"(?<=[a-z]) ?/ ?(?=\d)", " per "),                            # 10 mg/5 ml
    # Every so often
    (r"\bq\s*(\d+)(?:\s*-\s*(\d+))?\s*(?:h|hr|hrs|hours?|hourly)\b",
     lambda m: f"every {m[1]}{'-' + m[2] if m[2] else ''} hours"),
    (r"\b(\d+(?:-\d+)?)[ -]?hourly\b", r"every \1 hours"),
    (r"\b(?:on )?alternate days\b|\bevery (?:other|second) day\b|\bqod\b|\beod\b", "every 2 days"),
    (r"\bfortnightly\b", "every 2 weeks"), (r"\ba fortnight\b", "2 weeks"),
    # So many times a day
    (r"\bx ?(\d+) ?(?:/ ?d(?:ay)?\b|daily\b|a day\b|per day\b)", r"\1 times daily"),
    (r"\b(\d+) ?x ?(?:/ ?d(?:ay)?\b|daily\b|a day\b|per day\b)", r"\1 times daily"),
    (r"\bt[di]d\b|\btds\b", "3 times daily"), (r"\bbi?d\b|\bbds\b", "2 times daily"),
    (r"\bq[di]d\b|\bqds\b", "4 times daily"), (r"\bqd\b|\bod\b", "daily"),
    (r"\bqhs\b|\bnocte\b|\bqpm\b|\bhs\b", "at night"), (r"\bmane\b|\bqam\b|\bom\b", "in the morning"), (r"\bnightly\b", "at night"),
    (r"\btwice\b", "2 times"),
    (r"\b(?:in|within|over) a day\b", "in 1 day"),
    (r"/ ?d(?:ay)?\b|\b(?:a|per|each|every) day\b", " daily"),
    (r"\b(?:once|1 times?)(?: every)?\s+daily\b|\bonce every 24 hours\b", "daily"),
    (r"\b(in|for|within|after|about|over) an? (?=minute|hour|day|week|month|year)", r"\1 1 "),
    (r"\b(\d+) (days?|weeks?|months?)'? time\b", r"\1 \2"),
    (r"\b(?:once )?(?:a|per|each|every) week\b|\bonce weekly\b", "weekly"),
    (r"\b(?:once )?(?:a|per|each|every) month\b|\bonce monthly\b", "monthly"),
    # As needed
    (r"\bprn\b|\b(?:if|as|when|whenever|where) (?:you )?(?:need(?:ed)?|required?|necessary)(?: it| them)?\b",
     "if needed"),
    # Food
    (r"\bac\b|\bbefore (?:food|meals?|eating|you eat)\b", "before food"),
    (r"\bpc\b|\bafter (?:food|meals?|eating|you eat)\b", "after food"),
    (r"\bwith (?:food|meals?|your meals?)\b", "with food"),
    # Time of day
    (r"\b(?:every|each) (morning|evening|night)\b", r"\1"),
    (r"\bbed ?time\b|\b(?:before|going to) bed\b", "night"),
    (r"\bmid-?day\b|\blunch ?time\b", "noon"),
    # Where it goes
    (r"\bpo\b|\borally\b|\boral\b|\bper os\b", "by mouth"),
    (r"\bs/?l\b|\bsublingual(?:ly)?\b|\bunder (?:the|your) tongue\b", "undertongue"),
    (r"\bs/?c\b|\bs/?q\b|\bsub-?cut(?:aneous(?:ly)?)?\b|\bunder (?:the|your) skin\b", "underskin"),
    (r"\bim\b|\bintramuscular(?:ly)?\b|\binto (?:a|the|your) muscle\b", "intomuscle"),
    (r"\biv\b|\bintravenous(?:ly)?\b|\b(?:into|through) (?:a|the|your) vein\b", "intovein"),
    (r"\bpr\b|\brectal(?:ly)?\b|\binto (?:the|your) (?:rectum|bottom|back passage)\b", "intorectum"),
    (r"\bpv\b|\bvaginal(?:ly)?\b|\binto (?:the|your) vagina\b", "intovagina"),
    (r"\binh\b|\bby inhal(?:er|ation)\b", "inhale"), (r"\bneb(?:s|uli[sz]ers?)?\b", "nebuliser"),
    (rf"\b(?:r|rt)\b\.?(?= (?:{_PART})\b)", "right"), (rf"\b(?:l|lt)\b\.?(?= (?:{_PART})\b)", "left"),
    # Yes and no
    (r"\bnot? longer (?:take|taking|use|using)\b", "stop"),
    (r"\b(?:not|never) (?:stop|discontinue|come off)(?: taking| using)?\b", "neverstop"),
    (r"\bnot (?:to )?(?:take|use|restart|start|resume)\b(?! (?:[a-z-]+ ){0,3}?"
     r"(?:with|on|at|after|before|more|while|within|together|by|if|when|for \d)\b)", "stop"),
    (r"\bstop(?:ped|ping|s)?(?: taking| using)?\b|\bdiscontinu(?:e|ed|ing)\b|\bceased?\b|\bcome off\b", "stop"),
    (r"\b(?:on hold|with-?h[eo]ld|held|suspend(?:ed)?|paused?|pausing|temporarily|for now|for the time being)\b"
     r"|\bhold(?:ing)?\b(?! (?:the|your|it|for \d))", "onhold"),
    (r"\b(?:keep|keep on|continue|carry on) (?:taking|using|to take|to use|with)\b|\bcontinued?\b", "carryon"),
    (r"\bthen onhold\b", "then stop"),
]

# Everyday words for the same thing. Only true matches: "fever" is not "temperature above 39 C".
SAME = [
    (r"\b(?:ed|er|emergency (?:room|dept|department)|casualty)\b", "emergency"),
    (r"\b(?:gp|general practitioner|family (?:doctor|physician)|pcp"
     r"|primary care (?:doctor|physician|provider|team))\b", "gp"),
    (r"\bopd\b|\bout-?patients?\b", "outpatient"), (r"\bphysio(?:therap(?:y|ist))?\b", "physio"),
    (r"\bortho(?:p(?:a?edics?|a?edic surgeon))?\b", "orthopaedic"),
    (r"\bheart (?:doctor|specialist|clinic)\b", "cardiology"),
    (r"\bsob(?:oe)?\b|\bshort(?:ness)? of breath\b|\bbreathless(?:ness)?\b|\bdyspno?ea\b"
     r"|\b(?:trouble|difficult(?:y|ies)|problems?)(?: with| in)? breathing\b|\bhard to breathe\b",
     "breathless"),
    (r"\bloc\b|\bloss of consciousness\b|\blos(?:e|es|ing) consciousness\b|\bpass(?:es|ed|ing)? out\b"
     r"|\bfaint(?:s|ed|ing)?\b|\bsyncope\b|\bblack ?outs?\b", "faint"),
    (r"\bthrow(?:s|ing)? up\b|\bbeing sick\b|\bemesis\b", "vomit"), (r"\bha?ematemesis\b", "vomit blood"),
    (r"\bfeel(?:ing)? sick\b|\bnauseous\b|\bnauseated\b", "nausea"),
    (r"\bdizz(?:y|iness)\b|\blight-?headed(?:ness)?\b", "dizzy"),
    (r"\bfebrile\b|\bpyrexia\b|\bfeverish\b", "fever"), (r"\btemp\b\.?", "temperature"),
    (r"\b(?:bp|blood pressure)\b", "bloodpressure"), (r"\bhr\b|\bheart rate\b", "heartrate"),
    (r"\bhtn\b|\bhypertension\b|\bhigh bloodpressure\b", "highbloodpressure"),
    (r"\b(?:bloods|blood tests?|blood work|labs)\b", "bloodtest"),
    (r"\bcxr\b|\bchest x-?rays?\b", "chestxray"), (r"\be[ck]g\b", "ecg"),
    (r"\bcp\b", "chest pain"), (r"\babd(?:o|omen|ominal)?\b|\bstomach\b|\bbelly\b|\btummy\b", "belly"),
    (r"\b(?:poos?|stools?|bowel motions?|bowel movements?)\b", "stool"),
    (r"\b(?:urine|pee|wee)\b", "urine"), (r"\bha?ematuria\b|\bblood in (?:the |your )?urine\b", "urineblood"),
    (r"\b(?:sutures?|stitch(?:es)?)\b", "stitch"), (r"\bo?edema\b|\bswollen\b", "swelling"),
    (r"\bdiarrho?ea\b|\bloose stools?\b", "diarrhoea"), (r"\bitch(?:ing|y|iness)\b|\bpruritus\b", "itch"),
    (r"\b(?:seizures?|convulsions?|having a fit)\b", "seizure"),
    (r"\b(?:gets?|getting|becomes?|becoming) worse\b|\bworsen(?:s|ing|ed)?\b|\bdeteriorat(?:es?|ing)\b", "worse"),
    (r"\bimproves?\b|\bimproving\b|\b(?:gets?|getting) better\b", "improve"),
    (r"\bpainful\b|\bsore(?:ness)?\b|\bachs?es?\b|\baching\b", "pain"),
    (r"\bnsaids?\b|\banti-?inflammator(?:y|ies)(?: (?:medicines?|drugs?|painkillers?|tablets?))?\b", "nsaid"),
    (r"\babx\b", "antibiotic"), (r"\betoh\b", "alcohol"), (r"\bstat\b", "immediately"),
    (r"\b(?:straight|right) away\b|\bat once\b", "immediately"),
    (r"\buti\b|\burinary tract infection\b|\burine infection\b", "uti"),
    (r"\bdvt\b|\bdeep vein thrombosis\b", "dvt"), (r"\bchf\b|\bheart failure\b", "heartfailure"),
    (r"\bdiabetes\b|\bdm\b", "diabetes"), (r"\brefer(?:red|ral)?\b", "refer"),
    (r"\bremov(?:e|ed|al|ing)\b", "remove"), (r"\brepeat(?:ed|ing)?\b", "repeat"),
    (r"\bincreas(?:e|ed|ing)\b|\braise[ds]?\b", "increase"),
    (r"\b(?:decreas|reduc)(?:e|ed|ing)\b|\blower(?:ed|ing)?\b", "decrease"),
    (r"\b(?:call|contact|phone|ring|speak to|talk to)\b", "call"),
    (r"\binject(?:ed|ing)?\b", "inject"), (r"\binhal(?:e|ed|ing)\b|\bbreathe in\b", "inhale"),
    (r"\bmon(?:days?)?\b", "monday"), (r"\btue(?:s|sdays?)?\b", "tuesday"),
    (r"\bweds?(?:nesdays?)?\b|\bwednesdays?\b", "wednesday"), (r"\bthu(?:rs?|rsdays?)?\b", "thursday"),
    (r"\bfri(?:days?)?\b", "friday"), (r"\bsaturdays?\b", "saturday"), (r"\bsundays?\b", "sunday"),
    (r"(?<=on )sat\b|(?<=and )sat\b|(?<=, )sat\b", "saturday"),
    (r"(?<=on )sun\b|(?<=and )sun\b|(?<=, )sun\b", "sunday"),
]

# Words that carry no instruction by themselves. Never add a word that could change what someone does.
FILLER = set("""
a an the this that these those it its they them their there he she his her him you your yours we our us i my me
is are was were be been being am has have had having do does did doing done get gets getting got will would can
could may might must should shall need needs to of in on at by from with and or as so if when for into
take takes taking taken use uses using used apply applies put give given go goes going come comes coming back
return returns returning see sees seeing seen visit visits attend follow up appointment appointments appt arrange
book keep please make sure also just only about regarding re each any some again x per then
seek get help medical feel feels feeling notice develop develops experience start starts started starting
new carryon medicine medicines medication medications drug drugs patient pt pill pills tablet tablets tab tabs hour day week month year time
needed drink drinks drinking degree which who whom have
""".split())

NOT = (r"\b(?:do|does|did|must|should|can|could|will|would|is|are|was|were|has|have|had) ?n[o']t\b|\bcannot\b"
       r"|\b(?:don|doesn|didn|mustn|shouldn|can|couldn|won|wouldn|isn|aren|wasn|weren|hasn|haven|hadn)'?t\b"
       r"|\bnever\b|\bunable to\b|\bnot able to\b|\bno\b(?! more than)|\bavoid(?:s|ing)?\b")
NO_DATE = re.compile(r"\bno (?:follow[ -]up )?(date|time|reason)s? (?:is|was|has been)?\s*"
                     r"(?:given|set|stated|provided|mentioned|specified)\b\.?")


def common_form(text, eye=False):
    """The text in lower case, with one way of writing each number, unit, shorthand and symptom."""
    text = tidy(text).lower()
    text = re.sub(r"(?<=\d),(?=\d{3}(?!\d))", "", text)          # 1,000 -> 1000
    text = re.sub(r"(?<![\d.])\.(?=\d)", "0.", text)             # .5 -> 0.5
    text = NO_DATE.sub(" ", text)
    text = _dates(text)
    # b.i.d. -> bid, but only for letters that are shorthand
    text = re.sub(r"\b[a-z](?:\.[a-z]){1,3}\b\.?", lambda m: m[0].replace(".", "")
                  if m[0].replace(".", "") in _DOTTED else m[0], text)
    for word, digit in NUMBER_WORDS.items():
        text = re.sub(rf"\b{word}\b", digit, text)

    # Blood pressure first, so 120/52 is never read as weeks. Then 5/7 (days) and 2/52 (weeks).
    text = re.sub(r"\b((?:bp|blood pressure)\D{0,14})(\d{2,3})/(\d{2,3})\b", r"\1ratio:\2/\3", text)
    text = re.sub(rf"\b(\d+) (?:and )?(?:a half|1/2)(?= (?:a |of a )?{_FORM})", r"\1.5", text)
    for ways, value in ((r"1/2|(?:a |1 )?half", "0.5"), (r"1/4|(?:a |1 )?quarter", "0.25"), ("3/4", "0.75")):
        text = re.sub(rf"(?<![\d/.])\b(?:{ways}) (?:an? |of an? )?(?={_FORM})", value + " ", text)
    text = re.sub(r"\b(in|for|within|after|every|x) ?(\d{1,2})/7\b(?!/)", r"\1 \2 days", text)
    text = re.sub(r"\b(in|for|within|after|every|x) ?(\d{1,2})/12\b(?!/)", r"\1 \2 months", text)
    text = re.sub(r"(?<![\d/])(\d{1,2})/52\b(?!/)", r"\1 weeks", text)
    text = re.sub(r"(?<![\w:/])(\d+)/(\d+)(?![\w/])", r"ratio:\1/\2", text)

    text = re.sub(NOT, "not", text)
    text = re.sub(r"\b(\d+)-(?=[a-z])", r"\1 ", text)              # 24-hour -> 24 hour
    text = re.sub(r"\bx ?(?=\d+(?:-\d+)? ?(?:d|h|hrs?|wks?|mths?|days?|hours?|weeks?|months?|doses?)\b)", "for ", text)
    text = re.sub(rf"\b({_NUM}) ?(?:-|to|or) ?({_NUM})\b(?! ?(?:times? )?x\b)",
                  lambda m: f"{m[1]}-{m[2]}" if float(m[1]) < float(m[2]) else m[0], text)
    text = re.sub(r"(?<=\d) ?(?:\u00b0|degrees?) ?(c|f|celsius|centigrade|fahrenheit)\b", r" \1", text)
    text = re.sub(r"(?<=\d) ?\u00b0", " degrees ", text)

    for short, full in (("h|hrs?", "hours"), ("d", "days"), ("wks?", "weeks"), ("mths?", "months")):
        text = re.sub(rf"(?<=\d) ?(?:{short})\b(?!/)", f" {full}", text)

    eye = eye or bool(re.search(r"\b(?:eyes?|drops?|gtts?)\b", text))
    if eye:  # OD is "right eye" or "once a day" here, so it is left as written
        text = re.sub(r"\bod\b", "od?", text)
        text = re.sub(r"\bos\b", "left eye", text)
        text = re.sub(r"\bou\b", "both eyes", text)
        text = re.sub(r"\bod\?", "odunclear", text)
    for pattern, new in SHORTHAND:
        text = re.sub(pattern, new, text)
    text = re.sub(r"\bwithout\b", "not with", text)
    text = re.sub(r"(?<=[a-z])/(?=[a-z])", " ", text)             # red/hot, mon/wed
    for pattern, new in SAME:
        text = re.sub(pattern, new, text)
    return " ".join(text.split())


_DOTTED = set("po bd bid tid tds qid qds od qd qod hs ac pc prn sl sc sq im iv pr pv sob gp ed er".split())


def stem(word):
    """Enough to match "vomiting" with "vomit". Not clever, and the same on both sides."""
    word = re.sub(r"'s?$", "", word)
    for end in ("iness", "ness", "ingly", "ing", "ied", "ies", "edly", "ed", "es", "ly", "s", "e", "y"):
        if word.endswith(end) and len(word) - len(end) >= 3 and not (end == "s" and word.endswith("ss")):
            word = word[:-len(end)]
            break
    if len(word) > 4 and word[-1] == word[-2] and word[-1] not in "aeiouls":
        word = word[:-1]                                           # stopped -> stop
    return re.sub(r"[ei]$", "", word) if len(word) > 3 else word


FILLER_STEMS = {stem(w) for w in FILLER}

# May be added to say who to see, but not left out: "cardiology" -> "the cardiology clinic".
ADDABLE = {stem(w) for w in ("clinic", "team", "department")}

# Not medicine names, when code looks for where the next medicine on a line begins.
COMMON = FILLER | set(UNITS) | set(NUMBER_WORDS) | set("""
then and or but plus stop hold held continue start increase decrease reduce change restart resume switch dose doses total
max maximum min minimum up down until before after within every morning evening night noon afternoon breakfast lunch dinner
supper bedtime po prn od bd bid tid tds qid qds qd qod hs ac pc mane nocte stat sl sc sq im iv pr pv inh neb top daily weekly
monthly food meals water fluids pain fever temperature temp weight blood pressure bp pulse course further another extra both all
no not avoid do don't never drive driving alcohol tablet tablets capsule capsules cream inhaler eye ear nose drops solution
syrup gel ointment lotion liquid oral total loading once twice reviewed review gp clinic if when while return above below over
under more less than right left thinly allergic allergy allergies rash reaction dx diagnosis reason stay history mon tue wed thu
fri sat sun monday tuesday wednesday thursday friday saturday sunday instead reducing increasing maintenance strength
modified release mr sr xl er cr discontinue discontinued stopped now today tomorrow next last first second third
""".split())


def discharge_day(note):
    """The one discharge date in the note, or None if it is missing, unclear or given twice."""
    found = set()
    for match in re.finditer(r"(?im)^.*?\b(?:discharge date|date of discharge|discharged(?: on)?|d/c date|date discharged)"
                             r"\b\s*[:\-]?\s*(.{6,24})", tidy_lines(note)):
        day = re.match(r"\s*date:(\d{4})-(\d{2})-(\d{2})", _dates(match[1].lower()))
        if day:
            found.add(tuple(map(int, day.groups())))
    if len(found) != 1:
        return None
    try:
        return date(*found.pop())
    except ValueError:
        return None


def tidy_lines(note):
    return "\n".join(tidy(line) for line in note.splitlines())
