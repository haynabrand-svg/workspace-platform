from datetime import date, timedelta
from django.utils import timezone
import unicodedata

def _n(v):
    value=unicodedata.normalize("NFKD",str(v or "").strip().casefold())
    return "".join(char for char in value if not unicodedata.combining(char))

AFRICAN_COUNTRIES = {"algeria","angola","benin","botswana","burkina faso","burundi","cabo verde","cape verde","cameroon","central african republic","chad","comoros","congo","democratic republic of the congo","djibouti","egypt","equatorial guinea","eritrea","eswatini","ethiopia","gabon","gambia","ghana","guinea","guinea-bissau","ivory coast","cote d'ivoire","kenya","lesotho","liberia","libya","madagascar","malawi","mali","mauritania","mauritius","morocco","mozambique","namibia","niger","nigeria","rwanda","sao tome and principe","senegal","seychelles","sierra leone","somalia","south africa","south sudan","sudan","tanzania","togo","tunisia","uganda","zambia","zimbabwe"}

def _country_match(eligible, student, destination, primary_country):
    if "worldwide" in eligible or "all" in eligible:
        return True
    if student.intersection(eligible):
        return True
    if "africa" in eligible and student.intersection(AFRICAN_COUNTRIES):
        return True
    if "international" in eligible:
        # "International" is a nationality-based condition. Residence alone
        # cannot establish it. If nationality or host country is missing,
        # do not guess: ask the student to confirm with the provider.
        if not primary_country or not destination:
            return None
        return primary_country != destination
    return False

def match_opportunity(profile,opportunity):
    score=0; reasons=[]; missing=[]; blockers=[]
    countries=[_n(v) for v in opportunity.eligible_countries]
    nationality=_n(profile.nationality)
    residence=_n(profile.country_of_residence)
    student={nationality,residence}-{""}
    if countries:
        if not student: missing.append("Add your nationality or residence to check country eligibility.")
        else:
            country_result=_country_match(countries,student,_n(opportunity.country),nationality)
            if country_result is None:
                missing.append("Confirm international-applicant eligibility with the provider; the applicant's nationality or programme destination is missing.")
            elif not country_result:
                blockers.append("Published country eligibility does not include your country.")
            else:
                score+=25; reasons.append("Your country is included in the published eligibility.")
    else: score+=10; reasons.append("No country restriction is listed; confirm this with the provider.")
    levels=[_n(v) for v in opportunity.education_levels]
    if levels:
        if not profile.education_level: missing.append("Add your current education level.")
        elif _n(profile.education_level) in levels: score+=20; reasons.append("Your education level matches.")
        else: blockers.append("This opportunity is listed for a different education level.")
    else: score+=8
    if opportunity.min_age is not None or opportunity.max_age is not None:
        if profile.age is None: missing.append("Add your age to confirm the age requirement.")
        elif (opportunity.min_age is not None and profile.age<opportunity.min_age) or (opportunity.max_age is not None and profile.age>opportunity.max_age): blockers.append("Your age is outside the published age range.")
        else: score+=15; reasons.append("Your age fits the published range.")
    else: score+=5
    interests={_n(v) for v in profile.fields_of_interest}; fields={_n(v) for v in opportunity.fields_of_study}
    if fields:
        if not interests: missing.append("Add your study or career interests.")
        elif interests.intersection(fields) or any(a in b or b in a for a in interests for b in fields): score+=20; reasons.append("The subject area matches or closely relates to your interests.")
        else: score+=3; reasons.append("The subject area is not an exact match to your listed interests.")
    else: score+=8
    preferences={_n(v) for v in profile.preferred_countries}
    destination=_n(opportunity.country)
    if preferences and destination:
        if any(p in destination or destination in p for p in preferences): score+=10; reasons.append("The destination matches one of your preferred countries.")
        else: score+=2; reasons.append("The destination is outside your preferred-country list.")
    accepted={_n(v) for v in opportunity.accepted_qualifications}
    qualification=_n(profile.qualification_name)
    if accepted:
        if not qualification:
            missing.append("Add the exact name of your school-leaving qualification.")
        elif any(q in qualification or qualification in q for q in accepted):
            score+=10; reasons.append("Your qualification matches a listed entry route.")
        else:
            missing.append("Your qualification is not an exact match to the listed route; confirm equivalency with the university.")
    if opportunity.minimum_grade is not None and opportunity.minimum_grade_scale is not None:
        if profile.overall_grade is None or profile.grade_scale is None:
            missing.append("Add your overall grade and grading scale to compare the published academic threshold.")
        elif profile.grade_scale == opportunity.minimum_grade_scale:
            if profile.overall_grade < opportunity.minimum_grade:
                blockers.append("Your recorded overall grade is below the published minimum.")
            else:
                score+=20; reasons.append("Your recorded overall grade meets the published minimum.")
                if opportunity.academic_requirements:
                    missing.append("Check subject-level marks and course-specific prerequisites on the official university page.")
        else:
            missing.append("Your grading scale differs from the published threshold; an official equivalency check is needed.")
    elif opportunity.academic_requirements:
        if not profile.academic_results and not profile.test_scores:
            missing.append("Add your grades and test scores; compare them with the published academic requirements.")
        else:
            missing.append("Manually compare your grades and test scores with the provider requirements; grading scales vary.")
    required={_n(v) for v in opportunity.languages}; langs={_n(v) for v in profile.languages}
    if required:
        if any(req==lang or req in lang or lang in req for req in required for lang in langs): score+=10; reasons.append("Your listed languages match at least one language requirement.")
        else: missing.append("Confirm the language requirement; no matching language is listed in your profile.")
    else: score+=5
    if profile.annual_budget is not None and opportunity.cost_amount is not None:
        if _n(profile.currency)==_n(opportunity.cost_currency):
            if opportunity.cost_amount > profile.annual_budget:
                blockers.append("The listed cost is above your annual budget.")
            else:
                score+=10; reasons.append("The listed cost is within your annual budget.")
        else:
            missing.append("Compare the opportunity cost and your budget; they use different currencies.")
    if profile.funding_needed and opportunity.category in {"university","scholarship","summer_program","internship"} and not (opportunity.category == "internship" and opportunity.compensation_type == "paid"):
        if opportunity.funding=="full": score+=15; reasons.append("The opportunity is listed as fully funded.")
        elif opportunity.funding=="partial": score+=6; reasons.append("Partial funding is listed; check the remaining cost.")
        elif opportunity.funding=="none": blockers.append("Your profile requests funding, but this opportunity is listed as unfunded.")
        else: missing.append("Funding is not specified; confirm the costs.")
    else: score+=5
    if opportunity.deadline and opportunity.deadline<date.today(): blockers.append("The listed application deadline has passed.")
    elif opportunity.deadline: reasons.append("Published deadline: "+opportunity.deadline.isoformat()+".")
    if opportunity.verification_status=="unverified" or not opportunity.verified_at:
        missing.append("This listing has not been verified recently; check the provider's official page before relying on it.")
    elif opportunity.verified_at < timezone.now()-timedelta(days=30):
        missing.append("The source check is older than 30 days; recheck the provider's official page.")
    return {"score":min(score,100),"score_meaning":"Profile fit against recorded opportunity attributes only; not an admission, selection or funding probability.","eligibility":"ineligible" if blockers else ("needs_review" if missing else "likely_eligible"),"reasons":reasons,"blockers":blockers,"missing_information":missing,"disclaimer":"This score is not an admission, selection or scholarship probability. Eligibility labels are preliminary checks against recorded information, not an institutional decision. Confirm all current requirements with the official provider."}
