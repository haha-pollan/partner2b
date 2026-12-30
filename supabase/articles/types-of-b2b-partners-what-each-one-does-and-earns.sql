-- Publish: Types of B2B partners: what each one does and earns
-- Run once in the Supabase SQL editor. Re-running replaces the article with the same slug.
begin;
delete from articles where slug = 'types-of-b2b-partners-what-each-one-does-and-earns';
insert into articles (slug, title, published_at, description, content_html, published)
values (
  'types-of-b2b-partners-what-each-one-does-and-earns',
  'Types of B2B partners: what each one does and earns',
  '2026-12-25',
  'Reseller, referral, MSP, technology, consulting and implementation and OEM partners compared: what each earns and needs, with data from 1,578 partner programs.',
  $article$<p><strong>TL;DR</strong> B2B partner programs group partners into six common types: reseller, referral, MSP, technology, consulting and implementation, and OEM or white label. They differ in who owns the customer, who sends the invoice and how the partner gets paid. In the Partner2B directory (1,578 programs with benefits filled in, 25 December 2026), consulting and implementation, referral, reseller and technology programs make up <mark>97%</mark> of the total. Most companies fit more than one type, so choose a type by the job you need done.</p>
<!--no-glance-->
<p class="byline">By Elena Zap, founder of Partner2B. Published 25 December 2026.</p>
<p>A <strong>partner type</strong> describes the role a partner plays for a vendor: how it reaches customers, who owns the relationship and how it earns. Programs sort partners into types so that each one gets terms that fit its business.</p>
<h2>Key findings</h2>
<p>Base: 1,578 published programs with benefits filled in, by primary type, 25 December 2026. Features are what listings show, based on public information.</p>
<table>
<thead><tr><th>Type</th><th>Programs</th><th>How it earns</th><th>What its programs list</th></tr></thead>
<tbody>
<tr><td><mark class="nm">Consulting and implementation</mark></td><td><mark>459</mark> (29%)</td><td>Its own project and retainer fees</td><td>52% training, 41% tiered benefits, 59% no commission model published</td></tr>
<tr><td><mark class="nm">Referral</mark></td><td><mark>412</mark> (26%)</td><td>A fee when an introduction becomes a customer</td><td>82% a referral fee, 3% deal registration</td></tr>
<tr><td><mark class="nm">Reseller</mark></td><td><mark>333</mark> (21%)</td><td>The spread between its price and the discounted price</td><td>50% a resale discount, 29% deal registration, 62% training</td></tr>
<tr><td><mark class="nm">Technology</mark></td><td><mark>332</mark> (21%)</td><td>Reach and joint customers, rarely a commission</td><td>70% no commission model published, 50% tiered benefits</td></tr>
<tr><td><mark class="nm">MSP</mark></td><td><mark>30</mark></td><td>Recurring service fees</td><td>10 a resale discount, 9 deal registration</td></tr>
<tr><td><mark class="nm">OEM or white label</mark></td><td><mark>12</mark></td><td>Sells the combined product under its own name</td><td>6 a partner portal, 4 a referral fee</td></tr>
</tbody>
</table>
<p>MSP and OEM are too small for shares, so the table shows counts.</p>
<img loading="lazy" src="/articles/types-of-b2b-partners/by-type.png" alt="Bar chart of 1,578 partner programs by primary type: consulting and implementation 459 (29%), referral 412 (26%), reseller 333 (21%), technology 332 (21%), MSP 30 (2%), OEM or white label 12 (1%)" width="2400" height="1600">
<h2>Reseller partners</h2>
<p>A reseller buys the product at a discount and sells it to its own customers. It usually sends the invoice and handles first-line support, so it owns the customer relationship. It earns the spread between what it pays the vendor and what the customer pays it. See <a href="/glossary/reseller">reseller</a> and <a href="/glossary/value-added-reseller">value-added reseller</a>.</p>
<p>A common range for software is a 20% to 30% discount off the list price. That is a discount, not the partner's margin, because the margin depends on the price the partner sets for the end customer (Partner Strategy Network podcast, 10 January 2022, so treat it as a rough guide). In our 22 November 2026 cut, the median resale discount was <mark>20%</mark> across the 21 programs that state a percentage.</p>
<p>Reseller programs list the most structure of any type. Of 333 reseller programs, 62% list training, 43% a partner portal and 29% deal registration. Resellers tend to suit products that need local selling or bundling with other software. The watch-out is channel conflict, which deal registration exists to manage (see <a href="/post/deal-registration-how-it-works-for-partner-programs">deal registration for partner programs</a>).</p>
<h2>Referral partners</h2>
<p>A referral partner introduces the vendor to buyers and does not sell, bill or support the product. It earns a fee when the introduction becomes a paying customer. See <a href="/glossary/referral-partner">referral partner</a>.</p>
<p>One vendor-side glossary says B2B SaaS companies commonly pay 10 to 25 percent of first-year contract value for partner referrals (Reditus, no publication date shown). The 2022 podcast above put about 10% as typical, on the final deal price and usually for the first year only. The directory sits higher: in our 22 November 2026 cut, the median referral fee was <mark>20%</mark> across the 37 programs that state a percentage.</p>
<p>Referral programs are the most open about pay. Of 412 referral programs, 337 (<mark>82%</mark>) list a referral fee, against 91 of 333 reseller programs (27%). Only 14 referral programs (3%) list deal registration. Referral partners are the lightest type to run, which suits a company without a partner team. The watch-outs are the attribution window and what counts as a qualified referral. See <a href="/post/b2b-partner-program-commission-rates">how to read a partner commission page</a>.</p>
<h2>Consulting and implementation partners</h2>
<p>Consulting and implementation partners deliver work around the product: implementation, consulting, training, custom integration. Agencies, consultancies and <a href="/glossary/system-integrator">systems integrators</a> belong here. They earn their own project and retainer fees, and some programs add a referral fee on top. Of 459 consulting and implementation programs, 125 (27%) list one.</p>
<p>This is the largest group in the directory, and the least likely to publish a commission model: 272 of 459 (<mark>59%</mark>) do not. Many list training (52%), tiered benefits (41%), a partner portal (39%) and co-marketing funds (33%). Consulting and implementation partners suit a product that needs setup or integration work before the customer sees value.</p>
<h2>Technology partners</h2>
<p>A technology partner builds an integration with the product, and both companies reach customers who use both. The reward is usually product reach and joint customers, not a commission. That fits the data: of 332 technology programs, 234 (<mark>70%</mark>) do not publish a commission model. See <a href="/glossary/technology-partner">technology partner</a>.</p>
<p>Half of them (165, 50%) list tiered benefits, and 30% list co-marketing funds. A technology partnership is often a co-marketing arrangement more than a revenue deal. It suits a product with natural integrations to the tools your buyers already use. See <a href="/post/co-marketing-and-co-selling-how-to-win-bigger-together-in-b2b">co-marketing and co-selling</a>.</p>
<h2>MSP partners</h2>
<p>A managed service provider runs technology for customers as an ongoing service. One channel glossary puts the difference with resellers briefly: a value-added reseller sells with services, while an MSP runs them continually (ZINFI, updated December 2026). The same page says MSPs need flexible usage-based pricing, tools for managing multiple clients and defined support levels.</p>
<p>The directory has 30 programs with MSP as the primary type, and 191 of 3,078 published listings (6%) name MSP as one of their types. Of the 30, 10 list a resale discount and 9 list deal registration. The base is small, so read these as counts, not shares.</p>
<h2>OEM and white label partners</h2>
<p>These are the least common. One glossary draws the line this way: white label usually rebrands a whole product, while OEM embeds a component into something the partner built (Reditus). In both cases the partner sells the combined result under its own name, and the customer often does not see the vendor. See <a href="/glossary/oem-partner">OEM partner</a>.</p>
<p>Only 12 programs have OEM or white label as the primary type, and 112 of 3,078 listings (4%) name it as one of their types. The vendor is usually paid through licensing or usage, so this type needs a contract more than a program page.</p>
<img loading="lazy" src="/articles/types-of-b2b-partners/earns.png" alt="Six cards: reseller 50% list a resale discount, referral 82% list a referral fee, consulting and implementation 59% publish no commission model, technology 70% publish no commission model, MSP 10 of 30 list a resale discount, OEM or white label 4 of 12 list a referral fee" width="2400" height="1600">
<h2>One company is usually several types</h2>
<p>Of 3,078 published listings, 1,999 (<mark>65%</mark>) list more than one type. Counting every listed type, not just the primary one:</p>
<ul>
<li>Consulting and implementation: 2,220 listings (72%)</li>
<li>Technology: 1,971 (64%)</li>
<li>Referral: 800 (26%)</li>
<li>Reseller: 789 (26%)</li>
<li>MSP: 191 (6%)</li>
<li>OEM or white label: 112 (4%)</li>
</ul>
<p>An agency can be a consulting and implementation partner, a reseller and a referral partner at once. So define the job you need done first, then check which terms fit it. The types are roles, not boxes.</p>
<h2>Which type to recruit first</h2>
<p>This table is Partner2B's view, not a measured result.</p>
<table>
<thead><tr><th>If this describes you</th><th>Start with</th><th>Why</th></tr></thead>
<tbody>
<tr><td>No partner team, little time</td><td><mark class="nm">Referral partners</mark></td><td>You pay only when a customer signs, and you do not manage deliveries</td></tr>
<tr><td>Customers need setup or integration help</td><td><mark class="nm">Consulting and implementation partners</mark></td><td>They already sell the work around your product</td></tr>
<tr><td>Your product is bought locally or bundled</td><td><mark class="nm">Resellers</mark></td><td>They own the customer relationship, so set discount and deal registration rules first</td></tr>
<tr><td>Your buyers run IT under a service contract</td><td><mark class="nm">MSP partners</mark></td><td>They run your product for many clients</td></tr>
<tr><td>Your product connects to tools your buyers use</td><td><mark class="nm">Technology partners</mark></td><td>You gain reach through shared customers</td></tr>
<tr><td>You want your technology inside other products</td><td><mark class="nm">OEM or white label</mark></td><td>It needs a license and a contract</td></tr>
</tbody>
</table>
<h2>Method and limits</h2>
<p>Numbers come from the Partner2B directory on 25 December 2026: 3,078 published listings, of which 1,578 have benefits filled in. Shares and features use the 1,578 and the primary type shown on each listing. The overlap figures use all 3,078. Features such as deal registration or a referral fee are what a listing shows, based on public information, and are not verified. An earlier spot check on the deal registration tag found some tags that the program pages did not confirm. The median fee and discount figures are from our 22 November 2026 cut, so they use a smaller base than the shares above. Outside ranges come from vendor and consultant guides and one 2022 podcast, and they differ by product and deal size.</p>
<h2>What to do next</h2>
<p>Browse the <a href="/directory">directory</a> by type to see real terms. Use the <a href="/program-builder">program builder</a> to draft a program for the types you choose. Then read <a href="/post/partner-program-tiers-how-many-and-what-to-name-them">partner program tiers</a> and <a href="/post/why-do-partners-go-quiet-after-signing">why partners go quiet</a>.</p>
<h2>FAQ</h2>
<h3>What are the main types of B2B partners?</h3>
<p>Reseller, referral, MSP, technology, consulting and implementation, and OEM or white label. In our directory of 1,578 programs, consulting and implementation (29%), referral (26%), reseller (21%) and technology (21%) account for 97%.</p>
<h3>What is the difference between a reseller and a referral partner?</h3>
<p>A reseller buys at a discount, sells to its own customers and usually invoices them. A referral partner only introduces the vendor and earns a fee when the introduction becomes a customer.</p>
<h3>What is the difference between an MSP and a reseller?</h3>
<p>A reseller sells the product, often with services. An MSP runs the technology for customers on an ongoing basis.</p>
<h3>What is the difference between OEM and white label?</h3>
<p>White label rebrands a whole product. OEM embeds a component inside a product the partner built.</p>
<h3>Which partner type should a startup recruit first?</h3>
<p>For a team with no partner manager, referral partners are the lightest to run, because the fee is paid only when a customer signs. If the product needs setup work, add consulting and implementation partners next.</p>
<h2>Sources</h2>
<ul>
<li>Reditus, Referral fee (glossary, no publication date shown): https://getreditus.com/resources/glossary/referral-fee</li>
<li>Reditus, OEM partnership (glossary): https://getreditus.com/resources/glossary/oem-partnership</li>
<li>Partner Strategy Network podcast, Ep. 12, What are typical partner incentive rates?, 10 January 2022: https://www.buzzsprout.com/1859464/episodes/9865826-ep-12-what-are-typical-partner-incentive-rates</li>
<li>ZINFI, What is an MSP partner program (updated December 2026): https://www.zinfi.com/glossary/what-is-an-msp-partner-program/</li>
</ul>$article$,
  true
);
commit;
