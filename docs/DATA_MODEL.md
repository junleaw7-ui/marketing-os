# Customer data as linked records

Written 19 Dec 2026, after a tester asked for "a database concept for the
customer list". Each business keeps its records in its own folder as JSON
files (`clients/<name>/` or `memory/` for AP Hair). They are not one database,
but the records link to each other by keys the way tables in a database do.
The Customers page joins them, so the owner sees one row per person.

```mermaid
erDiagram
  CUSTOMER ||--o{ MESSAGE : "sent (same phone, email or app handle)"
  MESSAGE  ||--o| NEED_READING : "AI read in it"
  MESSAGE  }o--o| POST : "a comment is on"
  MESSAGE  }o--o| TOPIC : "sorted into"
  MESSAGE  ||--o| ACTION : "answered by (a reply that went out)"
  CUSTOMER ||--o{ PURCHASE : "bought (sheet order, a paid message, or added by hand)"
  CUSTOMER }o--o{ GROUP : "is in"
  POST     ||--o{ ACTION : "went out through"
  LIBRARY_LINE ||--o{ ACTION : "facts an AI reply used"

  CUSTOMER {
    string key PK "phone, email or app:name"
    string name
    string phone
    string email
    string stage "New, Talking, Bought, Bought again, Lost"
    string found "app they found the business on"
    string agreed "agreed to updates: yes, no, not asked"
    bool stopped "said STOP"
  }
  MESSAGE {
    string id PK
    string source "gmail, whatsapp, instagram, messenger, comment, paste"
    string replyTo FK "links to the customer"
    string text
    string status "new, drafted, waiting, replied, done"
    string language "en, ms, zh, or the other language"
    string understood "what they asked, in plain words"
    string useful "question, buying, complaint, praise, noise"
    object auto "what AI did: sent, held, handed over, tip"
  }
  NEED_READING {
    string product
    string problem
    string budget
    string question "still asking"
    string when
  }
  PURCHASE {
    string who FK "phone, email, or a Shopee/Lazada buyer name"
    date day
    string from "sheet, chat or person"
    string order "the sheet's order number, if picked"
    number amount "RM, from the sheet or typed in; else none"
    string sheet
  }
  POST {
    string id PK
    string link
    string app "facebook or instagram"
  }
  ACTION {
    string id PK
    string connector "gmail, whatsapp, meta-dm, meta-post ..."
    string status "pending, done, failed, rejected ..."
    string proposedBy
    string decidedBy "a person, or AI auto-reply (fixed rules)"
  }
  TOPIC {
    string name PK "the business's own topic list"
  }
  GROUP {
    string name PK
  }
  LIBRARY_LINE {
    string id PK "F1, P1, C1, A1"
    string text
  }
```

| Record | File | Key | Links |
|---|---|---|---|
| Customer | `customers.json` | phone, email, or `app:name` | messages by the same key; purchases by phone, email or (on a sheet marked as from a shop app) `app:buyer name`; purchases added by hand are kept on the customer (`buys`) |
| Message | `inbox.json` | `id` | its customer (`replyTo`, `from`); its topic (`m:<id>` in `topics.json`); its reply (`actionId`, `auto.actionId`); a comment's post (`post.id`, `post.link`) |
| What they want | on each message (`needs`) | the message | the customer shows the newest value of each field, with the message it came from |
| Purchase | the owner's sales sheets, the customer's `buys`, and Inbox messages saying they paid | order number, else customer and day | the customer whose phone, email or buyer name is in the picked customer column |
| Action (a send) | `actions/<id>.json`, `logs/actions.log` | `id` | the post's draft, the message it answers, who prepared and approved it |
| Library line | `library.json` | F1, P1, C1, A1 (numbered when asked) | the facts an AI reply cites in `auto.uses` |

How the page joins them: `detailed()` in `customers.js` reads the customer
list, the Inbox and the sales rows. It matches each message and sale to its
customer by key, and keeps the newest need of each kind. Nothing is copied
between files, so changing a message's topic or a customer's stage shows
everywhere at once.

How purchases are counted (19 Dec 2026, `purchasesOf` in `customers.js`, fixed
rules, no model). One order is one purchase: the lines of one order number on
a sheet count once and their amounts add up; a sheet with no order number
counts one purchase a customer a day. Purchases added by hand count as typed.
A message saying they paid or ordered counts as one "from chat", unless a sheet
or hand-added purchase is within 2 days of it. Money is only what a sheet's
amount column (or a money sheet's number column) or a person gave; a purchase
without one has no amount, never 0. The usual gap is the middle gap between
buying days; once 1.5 times it has passed (gaps of 7 days or more, last
purchase within a year) the customer is due to buy again, which Needs you
shows. Two purchases or more moves Bought to Bought again, never over a status
a person picked.

Why not a database server: Marketing OS runs on the owner's own computer, and
`backup.js` copies the folder every day. Plain files that save safely
(`safe-write.js`) need nothing installed and can be read by hand. Moving to
SQLite stays an option if one business goes past a few thousand customers.
