## MVP FEATURES

1. Foundation (auth, DB migrations, RBAC, menu)
2. Dashboard (KPI cards)
3. Master Data (categories, units, warehouses, items)
4. Contacts (customers + vendors)
5. Purchase Orders (list, create, receive stock)
6. Sales Orders (list, create, fulfill)
7. Invoices + Bills
8. Stock Adjustments
9. Reports (stock summary, low stock, stock movement)
10. Settings + Users (admin-only; company info form, profiles table with inline role/active controls, invite page)

## Post-MVP Feature Roadmap — Philippines Market

Vital (needed to be legally compliant and commercially usable)
1. BIR Tax Compliance

VAT computation on all invoices/bills (12% standard, 0% zero-rated, exempt)
Input VAT vs Output VAT tracking for quarterly BIR filing
Withholding tax fields on bills (Expanded Withholding Tax / EWT)
TIN field on contacts (required on official documents)
BIR-required fields on invoice printouts (TIN, registered address, etc.)

2. Official Receipt (OR) Generation

BIR distinguishes between Sales Invoice (goods) and Official Receipt (services) — both need BIR-approved series numbering
Print-ready PDF layout with serial number, TIN, address block
This is the #1 legal requirement for any PH business using software

3. PDF Export / Print

Purchase Orders, Sales Orders, Invoices, Bills all need printable/downloadable PDFs
Without this, the app can't replace paper-based workflows

4. Payment Recording

Record partial payments against invoices/bills
Track outstanding balance (amount due = total − amount paid)
Payment method field: Cash, Check, Bank Transfer, GCash, Maya

5. VAT Summary Report

Monthly summary of output VAT (from sales) and input VAT (from purchases)
Feeds into BIR Form 2550M (monthly VAT return)
Good to Have (competitive differentiators for PH market)

6. GCash / Maya Payment Links

Generate QR Ph payment link on invoices
Auto-mark invoice as paid via webhook

7. BIR e-Invoicing (EIRS) Export

BIR's Electronic Invoicing/Receipting System is being rolled out for large taxpayers, will eventually reach SMEs
Export invoices in BIR JSON format

8. Local Courier Integration

J&T Express, Ninja Van, LBC, 2GO tracking number field on SOs
Optional: API integration for booking pickups
9. Lazada / Shopee Order Sync

Pull orders from marketplace APIs, auto-deduct inventory
Huge for Philippine e-commerce sellers

10. Multi-Branch Support

Many PH SMEs run 2–5 branches (already partially handled by warehouses, but needs branch-level P&L)

11. Consignment Tracking

Very common in PH retail — goods placed at resellers without immediate sale
Separate stock state: on-hand vs on-consignment

12. SMS Notifications

Via Semaphore or Vonage PH — notify customers when orders ship, invoices are due
Email is unreliable for many PH customers; SMS is preferred

13. Barcode Scanning (Mobile)

PWA or mobile app for warehouse staff using phone camera as scanner
Critical for grocery, hardware, pharmacy verticals

14. Filipino Language (Tagalog) UI Option

Useful for staff-level users who aren't comfortable in English
Priority Order Recommendation

Phase 1 (make it legal):     VAT + OR/Invoice PDF + TIN on contacts
Phase 2 (make it complete):  Payment recording + VAT report
Phase 3 (make it modern):    GCash/Maya + courier tracking
Phase 4 (make it scalable):  Shopee/Lazada sync + multi-branch
Phase 1 and 2 are blockers for any real PH business to adopt the app — no business will go paperless without a BIR-compliant printout and VAT tracking.