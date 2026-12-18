# OrderPal Requirements (v1)

OrderPal is a mobile-first web app that helps home sellers manage pre-orders: who ordered what, for which date, how it is handed over, and whether it has been paid.

## Functional requirements

| ID | Requirement |
|---|---|
| **AUTH-1** | A seller can register with name, email and a password of at least 8 characters |
| **AUTH-2** | Registering with an email that already exists is rejected |
| **AUTH-3** | A seller can log in with email and password, and gets a session token |
| **AUTH-4** | A wrong email or wrong password gives the same generic error |
| **AUTH-5** | Protected pages and endpoints require login |
| **DATA-1** | A seller can only see and change their own items, orders and windows |
| **ITEM-1** | A seller can add, edit, delete and list items with a name and price (0 or more) |
| **ITEM-2** | An item can be marked unavailable |
| **ORD-1** | A seller can create an order with customer name, phone, one or more items with quantities (1 or more), and a pickup date |
| **ORD-2** | The order total is calculated automatically from item prices at the time of ordering |
| **ORD-3** | Fulfilment defaults to pickup, and pickup orders need no address |
| **ORD-4** | PickMe Flash and Uber Parcel orders require an address |
| **ORD-5** | A seller can change an order's status (new, confirmed, ready, delivered, cancelled) and payment status (unpaid, paid) |
| **WIN-1** | A seller can set a closing time and an optional maximum number of orders for a pickup date |
| **WIN-2** | An order placed after the closing time is saved and flagged "Past cutoff" |
| **WIN-3** | An order that goes over the maximum is saved and flagged "Over order limit" |
| **WIN-4** | Cancelled orders do not count towards the limit |
| **VIEW-1** | A seller can view orders for a date, upcoming orders, unpaid orders and flagged orders |
| **VIEW-2** | The weekly summary shows the order count, the amount received and the amount unpaid, excluding cancelled orders |
| **MSG-1** | The app generates confirmation, ready and payment-reminder messages with a WhatsApp link |
| **MSG-2** | Sri Lankan numbers starting with 0 are converted to the 94 format in WhatsApp links |

## Planned later (not in v1)

- Deadline and unpaid-order notifications (in-app, email, web push)
- Screenshot of a chat to a pre-filled order form, approved by the seller before saving
- Template-based status poster generation
- Item options (sizes, flavours) and descriptions
- Staff accounts with limited access

## Out of scope

- Online payments
- Customer accounts or a public ordering page
- Stock management
- Video generation