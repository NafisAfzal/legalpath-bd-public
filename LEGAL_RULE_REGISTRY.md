# Legal rule registry

Generated from the reviewed build. The editorial window is 2026-12-22 through the day before 2027-06-22 in Bangladesh. The dates of individual provisions differ. See [source keys](LEGAL_SOURCE_REGISTER.csv) and [driving evidence](LEGAL_AUDIT_MATRIX.md). A rule is evaluated only if all dependencies in its readings pass. Any failed check withholds the result.

| Rule ID | Condition | Exception or uncertainty | Decision | Reading keys in order |
|---|---|---|---|---|
| BD-DNCC-tenant | DNCC ordinary sole retail, new, rented | Unclear premises, special approvals and tax exemptions require confirmation | PREPARATION_GUIDANCE | shopId, rent, holding, newTax, issueSteps |
| BD-DNCC-owner | DNCC ordinary sole retail, new, owned | Unclear premises, special approvals and tax exemptions require confirmation | PREPARATION_GUIDANCE | shopId, own, holding, newTax, issueSteps |
| BD-DNCC-shopRenewal | DNCC ordinary sole retail, renewal | Check exemptions and orders. No VAT liability determination | PREPARATION_GUIDANCE | shopRenew, renewTax, renewVat |
| BD-KCC-khulnaTenant | Khulna city ordinary sole retail, new, rented | Paper procedure only. Check current taxes and other permits separately | PREPARATION_GUIDANCE | kccNew, kccRent |
| BD-KCC-khulnaOwner | Khulna city ordinary sole retail, new, owned | Paper procedure only. Confirm holding-tax proof | PREPARATION_GUIDANCE | kccNew, kccOwn |
| BD-KCC-khulnaRenewal | Khulna city ordinary sole retail, renewal | Paper procedure. Changes and transfer documents are conditional | PREPARATION_GUIDANCE | kccRenew |
| BD-DL-professional | professional enquiry | age conflict, no eligibility finding | CONFLICTING_EVIDENCE | conflict |
| BD-DL-special | special route | no individual evaluation under sections 7–9 | REFERRAL_REQUIRED | special |
| BD-DL-minor | ordinary non-professional applicant under 18 | full issue only | NOT_ELIGIBLE | age |
| BD-DL-schooling | adult non-professional applicant, Class VIII or equivalent not passed | equivalency must be confirmed | NOT_ELIGIBLE | education |
| BD-DL-personal | adult personal and education passed | no assessment of fitness, testing or other rules | BASIC_CONDITIONS_MET | age, education, learner, papers, certificate, test, apply |
| BD-DL-documents | learner preparation | confirm current portal list | PREPARATION_GUIDANCE | learner, papers, certificate |
| BD-DL-driving | public-place motor driving without a valid driving or applicable learner licence | learner conditions and heavy and medium class exceptions | PROHIBITED | road, category |
| BD-DL-public | public transport | check permit procedure | ADDITIONAL_APPROVAL_REQUIRED | transit |
| BD-DL-renewal | application before expiry | prescribed timing, process, fee and other conditions, no renewal guarantee | CONDITIONALLY_ALLOWED | renew, road |
| BD-DL-lateRenewal | renewal after expiry | no individual deadline, fee or exemption decision | REFERRAL_REQUIRED | renew, road |
| BD-DL-heavyClass | valid heavy licence, light or medium vehicle | vehicle class only, other conditions still apply | ALLOWED | category |

## Reading and citation map

A blank Act section means the precise rule or administrative heading is in the source register. Auxiliary checks include effective dates, exemption pointers and service entry points. Some readings can be opened independently of a rule.

| Key | Reading | Decision | Act section | Cited keys | Other checked keys |
|---|---|---|---|---|---|
| shopId | Owner documents | PREPARATION_GUIDANCE |  | dncc | northcharter, portal |
| rent | Rented shop | PREPARATION_GUIDANCE |  | dncc | portal |
| own | Owned premises | PREPARATION_GUIDANCE |  | dncc | portal |
| holding | Holding tax and other clearances | REFERRAL_REQUIRED |  | dncc | portal |
| newTax | TIN certificate for new trade licences | GENERAL_RULE | 264(3)–(4) | income | finance, taxedit, exclusions, portal |
| issueSteps | New DNCC application | PREPARATION_GUIDANCE |  | dncc | portal |
| shopRenew | Trade licence renewal application | PREPARATION_GUIDANCE |  | drenew | northcharter, portal |
| renewTax | Return proof for renewal | GENERAL_RULE | 264(2)–(4) | income | finance, taxedit, exclusions, portal |
| renewVat | BIN or enlistment proof at renewal | GENERAL_RULE | 4(3)(c) | vat | vatedit, portal |
| kccNew | Khulna application papers | PREPARATION_GUIDANCE |  | kcc | khulna |
| kccRent | Khulna rental evidence | PREPARATION_GUIDANCE |  | kcc | khulna |
| kccOwn | Khulna owner evidence | PREPARATION_GUIDANCE |  | kcc | khulna |
| kccRenew | Khulna trade licence renewal | PREPARATION_GUIDANCE |  | kcc | khulna |
| age | Minimum driving age for a licence | GENERAL_RULE | 6(2)(a) | issue | start, bsp |
| education | Educational qualification | GENERAL_RULE | 6(2)(b) | issue | start, bsp |
| test | Fitness and driving test | GENERAL_RULE | 6(2)(c–e) | issue, fitness | start, bsp |
| learner | Learner application | PREPARATION_GUIDANCE |  | pretest, charter, foreign | bsp |
| papers | Learner documents | PREPARATION_GUIDANCE |  | rules | medical, learnerform, bsp |
| certificate | Education and address proof | PREPARATION_GUIDANCE |  | charter | bsp |
| apply | Full licence application | GENERAL_RULE | 6(1) | issue | start, bsp |
| road | Driving without a licence | PROHIBITED | 4(1) | road, practice | start, bsp |
| category | Vehicle classes and exception | GENERAL_RULE | 4(2–3) | road, classrule | start, bsp |
| transit | Public transport permission | ADDITIONAL_APPROVAL_REQUIRED | 5(1–2) | transit, permit | start, bsp |
| renew | Licence renewal | CONDITIONALLY_ALLOWED | 6(7) | issue, renewrule | start, bsp |
| address | Changing a licence address | GENERAL_RULE | 6(8) | issue | start, bsp |
| special | Special circumstances | REFERRAL_REQUIRED | 7–9 | special, foreign | start, bsp |
| conflict | Conflicting professional age guidance | CONFLICTING_EVIDENCE | 6(2)(a) | issue, guide, oldage, repeal, legacy | start, bsp |

## Authority and activity directory

Only the six city-specific checklist branches above supply retail checklists. Directory records identify authorities, older guidance, conflicts or referrals. They do not grant an approval. See [authority research](TRADE_AUTHORITY_RESEARCH.md) and [activities](BUSINESS_COVERAGE.md).

| Route | Selection | Authority | Coverage | Evidence | Review due |
|---|---|---|---|---|---|
| BD-NAV-north | Dhaka North | Dhaka North City Corporation | scoped | bida, dncc, drenew, northcharter, portal | 2027-06-22 |
| BD-NAV-south | Dhaka South | Dhaka South City Corporation | conflict | bida, dscc, southcharter, southportal | 2027-06-22 |
| BD-NAV-khulna | Khulna | Khulna City Corporation | partial | bida, khulna, kcc | 2027-06-22 |
| BD-NAV-chat | Chattogram | Chattogram City Corporation | partial | bida | 2027-06-22 |
| BD-NAV-city | Another city corporation | Your city corporation | unverified | bida | 2027-06-22 |
| BD-NAV-paik | Paikgachha, Khulna | Paikgachha Municipality | historical | bida, paik | 2027-06-22 |
| BD-NAV-municipality | Another municipality | Your municipality | unverified | bida | 2027-06-22 |
| BD-NAV-taj | Tajpur, Sylhet | Tajpur Union Parishad | partial | bida, taj | 2027-06-22 |
| BD-NAV-union | Another Union Parishad | Your Union Parishad | unverified | bida | 2027-06-22 |
| BD-NAV-unsure | Unsure of area | Local licensing office | unverified | bida | 2027-06-22 |
| BD-NAV-online | Online sales | Digital Business ID (DBID) | partial | bida, digital | 2027-06-22 |
| BD-NAV-restaurant | Restaurant or café | Deputy Commissioner’s office | partial | bida, restaurant, food | 2027-06-22 |
| BD-NAV-food | Groceries or food sales | Bangladesh Food Safety Authority | partial | bida, food | 2027-06-22 |
| BD-NAV-factory | Manufacturing | Department of Environment | partial | bida, doe | 2027-06-22 |
| BD-NAV-trade | Imports or exports | Office of the Chief Controller of Imports and Exports | partial | bida, ccie | 2027-06-22 |
| BD-NAV-education | Education | Upazila or thana education office | partial | bida, school | 2027-06-22 |
| BD-NAV-clinic | Clinics and healthcare | Directorate General of Health Services | partial | bida, clinic | 2027-06-22 |
| BD-NAV-wholesale | Wholesale | Local licensing office | unverified | bida | 2027-06-22 |
| BD-NAV-services | Professional services or consulting | Local licensing office | unverified | bida | 2027-06-22 |
| BD-NAV-construction | Construction | Local licensing office | unverified | bida | 2027-06-22 |
| BD-NAV-other | Other activity or multiple owners | Local licensing office | unverified | bida | 2027-06-22 |
