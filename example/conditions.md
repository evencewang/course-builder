# What must survive a rewrite?

## [boundary] Test the person on the boundary

In [the handoff lesson](actors.md#handoff) you found the person and action. Now test **who should do nothing**.

A venue writes “Only guests arriving after 6 pm need to call the desk.” A short draft says “Call the desk on arrival.” Imagine a guest at 5 pm. The original requires no call. The draft does.

```check
{"prompt":"Three guests arrive at 5 pm, 6 pm and 7 pm. How many must call under the original rule?","answer":1,"hint":"Exactly six is on the boundary. Which arrivals are later?","why":"Only the 7 pm arrival is after 6 pm. Removing the condition would create two unnecessary calls."}
```

<!-- visual -->

Try **If you arrive after 6 pm, call the desk. Otherwise, no call is needed.** Run the early, exact and late cases again. Keep the wording that preserves all three decisions.

```check
{"prompt":"Which revision first changes the decision at exactly 6 pm, while keeping 5 and 7 pm unchanged?","choices":["Call after 6 pm","Call at or after 6 pm","Call on arrival"],"answer":"Call at or after 6 pm","feedback":["The boundary stays outside.","Including exactly 6 pm is the only change.","A 5 pm guest would also start calling."],"hint":"Make a separate yes or no decision at each time.","why":"At or after includes the boundary. Dropping the condition entirely would also change the decision for an early arrival."}
```

## [exception] Test a rule with a borrower

An art club says “It is requested that in the event of borrowing a brush, members wash it before departure.” A member brings a personal brush and a second member borrows one. Ask each person to perform your draft literally.

```check
{"prompt":"Match each detail to the part of the club rule it preserves.","pairs":[["Borrowing a brush","Condition"],["Wash it","Action"],["Before you leave","Deadline"]],"hint":"Ask who, what and when.","why":"The condition selects the borrowers. Only they owe the action. The deadline tells them when it must be finished."}
```

Try removing just the phrase about borrowing. Your notice may now send someone to wash a personal brush. A useful test includes one reader on each side of the condition. Keep the exact boundary if time or quantity is involved.

```check
{"prompt":"Six members brought their own brushes. Two others borrowed club brushes. How many extra people would the sign address if it required every member to wash a brush?","answer":6,"hint":"Compare everyone with just the borrowers.","why":"The original addresses 2 people and the revision addresses 8. Six additional people would be asked to act."}
```

Write a sign for the art club. Before you open the quiz, explain how each person knows what to do.

## Optional sources

The [National Archives plain language checklist](https://www.archives.gov/open/plain-writing/10-principles.html) offers additional ways to test the organization of your notice.
