# কাগজপত্র প্রস্তুতি · Document preparation

**কীভাবে ব্যবহার করবেন**

বিষয় বেছে প্রশ্নগুলোর উত্তর দিন। কাগজ প্রস্তুত হলে বা শর্তটি আপনার ক্ষেত্রে প্রযোজ্য কি না মিলিয়ে নিলে টিক দিন। কোন কাজ বাকি আছে, তালিকার উপরে দেখুন। সব টিক দিলেও লাইসেন্স বা অনুমতি পাওয়া যায় না।

**নিজের জন্য কপি রাখুন**

‘খসড়া তৈরি করুন’ চাপুন। পরের কাজ বেছে ‘খসড়া নামান (.txt)’ চাপুন। ব্যক্তিগত তথ্য লিখতে হবে না। এই তালিকা কোথাও জমা হয় না। রিলোড করলে টিক মুছে যাবে। ডাউনলোড করা ফাইল নিজে মুছতে হবে।

## Choose the correct checklist

The application separates the official sources behind a checklist from the user's own preparation marks. Each group has an evidence label and a source link. A pending item may be a question for the authority. A checked item records the user's progress only.

| Guided route | What to prepare or confirm | Limits and official sources |
| --- | --- | --- |
| BRTA learner | Start with the portal account and NID-linked mobile number. Prepare an NID copy, a registered doctor's medical certificate, a recent passport-size colour photo, current address evidence and proof of fee payment. | [Road Transport Rules 2022, rule 6(2)](https://www.dpp.gov.bd/upload_file/gazettes/47240_91814.pdf#page=6). For the prescribed form or electronic route, use [BRTA Form 1](https://brta.gov.bd/pages/forms/6922d9c2933eb65569dffec9), [medical Form 2](https://brta.gov.bd/pages/forms/6922d9e4933eb65569e00dcb) and the [BRTA Service Portal](https://bsp.brta.gov.bd/). Check foreign-licence exceptions before using the ordinary route. |
| Learner uploads | The charter also lists an education certificate and a utility bill. When the NID address differs, check the current-address bill or residence evidence from the ward councillor or Union Parishad. | [BRTA citizen charter, 2.1 item 1](https://brta.gov.bd/pages/office-citizen-charters/6922d8a2933eb65569df9729). The rule and upload list differ. Confirm current formats and acceptable address proof with BRTA. |
| Non-professional full licence | Review fitness and testing conditions. Confirm the prescribed application, fee and attested NID copy with BRTA. | [Act, section 6](https://bdlaws.minlaw.gov.bd/act-print-1262/section-print-47858.html) and [rule 7](https://www.dpp.gov.bd/upload_file/gazettes/47240_91814.pdf#page=7). The professional-age conflict receives a referral without a preparation decision. |
| Dhaka North, new online application | Prepare an owner's photo, NID copy, no-objection certificate and capital evidence. Ask Revenue who issues the certificate and which evidence it accepts. For rented premises prepare the rental agreement. For owned premises check the deed or porcha. Confirm whether holding-tax receipts and other clearances apply. | [DNCC issue and renewal guidance](https://dncc.gov.bd/pages/static-pages/6922e06d933eb65569e27049) and [eRevenue](https://erevenue.dncc.gov.bd/cp/cportal/cp/northcc.aspx). The [office charter, items 15–16](https://dncc.gov.bd/pages/office-citizen-charters/6922d8a5933eb65569df9880) differs on paperwork and payment. Confirm the channel before paying. |
| Dhaka North, renewal | Check the existing eRevenue account and whether the previous manual licence must be uploaded on first online use. | Check current instructions with DNCC Revenue. Ask NBR to confirm the separate tax conditions below. |
| Khulna City, new **paper** application | Get the form from KCC's information service centre. Prepare an NID copy, two passport-size photos and a photo of the premises. Add a copy of the lease for rented premises or a copy of current holding-tax evidence for owned premises. | [KCC citizen charter](https://khulnacity.gov.bd/pages/static-pages/6922de2e933eb65569e18d76), [PDF p. 2, item 8](https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-khulnacity/2024/12/4b1cdd88b82c4b7a8a0744e04629a553.pdf#page=2). Verify online requirements separately at the [KCC portal](https://kcctl.gov.bd/). |
| Khulna City, **paper** renewal | Prepare a copy of the previous licence. Item 8 describes an application for changes and an affidavit for an ownership change. | Refer changes to KCC's commercial licence branch before relying on the routine checklist. No inference about online upload rules, fees or tax exemptions. |

Shop checklists cover one ordinary retail shop with a single owner. Other authorities and regulated activities have separate guidance or referrals. See the [coverage matrix and research](TRADE_AUTHORITY_RESEARCH.md). A local administrative list alone cannot establish all tax liabilities or permissions.

The DNCC flow distinguishes a new application from renewal. [Income Tax Act, section 264](https://bdlaws.minlaw.gov.bd/act-print-1429/section-print-52181.html) distinguishes the name-and-TIN certificate for new licences from return-submission proof on renewal. Check exclusions and exemptions with NBR. [VAT Act, section 4(3)(c)](https://bdlaws.minlaw.gov.bd/act-1106/section-42297.html) refers to BIN or enlistment proof at renewal. Ask NBR about current orders and applicability. No universal VAT registration conclusion follows.

## Privacy and implementation

- [src/prepare.ts](src/prepare.ts) maps the claims selected by the rule to individual document and confirmation tasks. It checks evidence before rendering, changing ticks and downloading. The editorial review date limits the snapshot. It gives no legal validity period.
- Marks and the selected next step live in tab memory. Shared learner items carry between learner and personal views. Premises and renewal paths have different keys. Clear checklist resets the active list. Clear session and reloading discard in-app progress. There is no automatic restore or draft import.
- The optional download contains a plain-text planning draft, checked and pending items, the selected next action, version, review date and official links. It uses fixed choices and reviewed text. It excludes the original query, uploaded file, extracted text and any personal identifiers. No free-text field, signature, seal, official template, application submission or AI call is involved.
- The browser saves the file at the user's request. Someone with access to that file can infer the chosen activity. On shared devices, remove the download and any copies separately. Following official links opens third-party government sites with their own data practices.
- The independent [file reader](src/reader.ts) previews text locally. Poor OCR and faulty PDF text layers may go undetected. Compare with the original. Preview edits never populate a checklist or decide an answer.

Sources reviewed 22 December 2026. Dates, locators and evidence limits are in the [source register](LEGAL_SOURCE_REGISTER.csv). Official form links point to BRTA pages. No template was copied or validated for electronic submission.

## Reproduce the checks

From the project root run `npm run build`, then `node tests/prepare.mjs`. The Chrome test uses a temporary loopback server and synthetic inputs. It reads the test downloads, checks privacy boundaries, switches languages and themes, exercises reset and offline behaviour, and checks the source-review boundary before export. Run `npm run verify` for the full suite.
