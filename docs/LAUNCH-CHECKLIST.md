# Adelina site — launch checklist

The current site remains a demo and must stay marked `noindex` until the launch requirements below are completed. Do not remove the demo safeguards or publish unsupported claims.

## Confirmed public business details
- Phone number, email address, and working hours have been confirmed by the user as real. Keep these details; verify their displayed values and links across all pages before launch.
- The office address and public reviews are sourced from the business's Google Maps profile, as confirmed by the user. Preserve the address and Google Maps destination. Before launch, verify that the Place ID resolves to the correct current profile and that the pin/address match.
- Link visitors to the Google Maps profile for the current rating and full review list. Any copied review text or reviewer names must be checked against Google's current platform terms and applicable permissions before republication.
- The repository currently contains the phone and Viber links and working hours. An email address is confirmed by the user but was not found in the current page HTML; add it only after its exact public address is available.

## Still to confirm with Adelina
- Preferred public introduction and exact professional title/legally accurate wording.
- Education, qualifications, certificates, memberships, and years of experience.
- Services, client groups, therapeutic approach, and scope of practice.
- Session formats, duration, prices, payment methods, and cancellation policy.
- Direct booking profile URL and confirmation that online booking is enabled.
- Accessibility details for the office, if they are to be published.
- Approval for portrait and office photos.
- Permission/appropriate basis for republishing review text and reviewer names outside Google Maps.

## Technical tasks before launch
- Choose and connect the production domain; update canonical, Open Graph, sitemap, and structured data URLs.
- Keep robots noindex until all content and legal checks are complete.
- Configure a real booking/form endpoint or use a verified booking provider. Test delivery, spam protection, validation, and error states before collecting personal data.
- Publish a privacy notice explaining the controller, data collected, purposes, legal basis, recipients/processors, retention, and contact/rights process. Have the responsible business owner review it.
- Add cookie consent only if non-essential cookies/trackers are introduced.
- Verify mobile layout, keyboard navigation, contrast, screen-reader labels, and reduced-motion behavior.
- Add sitemap.xml and robots.txt for the production domain after launch approval.
- Validate all internal/external links, phone/email links, and booking flow.
- Validate structured data only against confirmed facts. Do not add review markup or aggregate ratings unless compliant with current Google structured-data policies and applicable platform terms.
- Test the wellbeing tools in real browsers and verify local-only storage behavior; mood-journal entries must not be transmitted without a reviewed privacy/security design.

## Changes in the site-safety branch
- Replaced the unconnected demo booking form with a clear notice and a verified phone contact; removed the fake “request received” behavior.
- Removed the unconfirmed sample price and session duration from the pricing page and pricing FAQ structured data.
- Removed aggregate rating, review markup, and sample price/offers from business structured data; the visible review areas link to the Google Maps profile.
- Replaced generic Superdoc homepage links with the confirmed phone contact until a direct, verified booking profile URL is supplied.
- Removed unverified article author and publication-date fields from BlogPosting structured data.
- Preserved the demo noindex safeguard and the confirmed address, phone, Viber, and working hours.

## SEO audit (20 December 2026)
See [SEO-AUDIT-2026-12-20.md](SEO-AUDIT-2026-12-20.md) for verified live findings and the updated 30/60/90-day plan. Before deploying the audit branch, back up D1 and review migration 0006. Keep GA_ID empty until the owner has reviewed the privacy restrictions and measurement settings. Run `npm run check:seo` and `npm run check:seo:runtime` (Node 22.15+). Once Adelina has approved launch, remove noindex from the public HTML and dynamic article template only, run `npm run check:seo -- --launch`, then confirm live responses before submitting the sitemap. Error and admin pages stay noindex.
