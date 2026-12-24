# Data handling in local evaluation

**নথি, প্রশ্ন ও উত্তর এই ব্রাউজারের ট্যাবেই থাকে।** নথি পড়ার পর মুছে দিন। অন্য পাতায় গেলে বা ভাষা বদলালে নথির লেখা ও সংশোধন চলে যায়। সব তথ্য মুছতে নিচের **তথ্য মুছুন** চাপুন। নামানো খসড়া ফাইল আলাদা করে মুছতে হবে। সরকারি লিংক খুললে সেই সাইটের নিয়ম প্রযোজ্য হবে।

| Item | Where used | Lifetime and controls |
|---|---|---|
| Questions, category choices and task answers | Browser memory. The app uses hash routes without query text | Editing hides the old answer. A topic route can remain in browser history. Navigation resets guided facts. Reset the full session in the footer or reload |
| Optional date of birth | Unnamed date input, autocomplete off. Calculated on this device. No HTTP, route, storage, analytics or draft field | Clearing, closing the date panel, a valid check or leaving the view removes the input value. Invalid dates stay editable. Only the yes/no answer is used by the guide. Guided age resets when a new Bangladesh day is detected |
| Checklist ticks | A set of checklist item keys and a bounded next-step index per list. Learner tasks can share marks, business lists are separate | Changing language or revisiting a task can retain the same tick. Clear checklist removes the current rule's items, including shared ones. Clear session or reload removes all |
| Downloaded draft | Generated in the browser from public text, reviewed links, task marks and a fixed next action. No names, file contents, query or OCR text | Only saved on request. The file can reveal the activity. Delete the file and any copies separately. No draft import |
| Documents and text | Browser FileReader, PDF and OCR workers, temporary bitmap or canvas and editable textarea | No upload API, extraction history or use in legal decisions. Cancel and clear, switch language or leave the reader to discard previews and edits. The original file remains on the device |
| Public law and UI assets | Origin-specific service worker Cache Storage | Available after successful installation, subject to browser eviction. Old LegalPath cache versions are retired on activation. Clear session leaves these public files. The browser may cache other local static resources |
| Service requests | Local static GET and HEAD. No app request log, analytics, account or advertising code | Application state is never sent to the server. A network request to an official third-party source occurs when you open its link. Links suppress referrers and isolate the opener |
| AI | No configured provider. Test adapter absent from published paths | Simulations use public IDs, synthetic quotas and an in-memory 128-event ring with timestamp, status and units |

The server must be trusted, since it supplies executable files. Browser extensions, keyboards, translation services, clipboard, OS file history, crash dumps, memory reclamation and swap are outside this app's control. Clearing is logical removal, without guarantees of physical erasure. Avoid sensitive files on shared devices. This describes measured and reviewed behavior. Obtain privacy review and informed authorization before adding any data collection or external processing.
