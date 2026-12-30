-- Publish: B2B partner program commission rates in 2026: what 622 programs publish
-- Run once in the Supabase SQL editor. Re-running replaces the article with the same slug.
begin;
delete from articles where slug = 'b2b-partner-program-commission-rates';
insert into articles (slug, title, published_at, description, content_html, published)
values (
  'b2b-partner-program-commission-rates',
  'B2B partner program commission rates in 2026: what 622 programs publish',
  '2026-11-22',
  '55% of 622 B2B partner programs do not publish how partners are paid. See commission models, median rates and who is most open, by program type.',
  $article$<p><strong>TL;DR</strong> Most B2B partner programs do not tell partners how they get paid. Of 622 programs in the Partner2B directory, 339 (55%) publish no commission model. Where a program states a commission rate, the median is 20% for referral fees, 20% for revenue share and 20% for resale discounts. Referral programs are the most open (87% publish a model). Technology programs are the least open (25%).</p>
<p class="byline">By Elena Zap, founder of Partner2B. Updated 22 November 2026.</p>
<h2>What is a partner program commission?</h2>
<p>A <a href="/glossary/partner-commission">partner program commission</a> is the payment a vendor makes to a partner for bringing in or closing business. In the programs we reviewed it takes three forms:</p>
<ul>
<li><strong>Referral fee:</strong> a payment to a partner who introduces a customer. Listed by 148 programs (24%). See <a href="/glossary/referral-program">referral program</a>.</li>
<li><strong>Discount on resale:</strong> a <a href="/glossary/reseller">reseller</a> buys at a reduced price and keeps the margin. Listed by 119 programs (19%).</li>
<li><strong>Revenue share:</strong> the partner receives a share of what the customer pays over time. Listed by 76 programs (12%). See <a href="/glossary/revenue-share">revenue share</a>.</li>
</ul>
<p>A program can list more than one model, so these counts overlap.</p>
<h2>How many partner programs publish their commission?</h2>
<p>Based on the public program pages listed in the <a href="/directory">Partner2B directory</a> on 22 November 2026, 283 of 622 programs (45%) publish how partners are paid. The other 339 (55%) do not.</p>
<p>The share changes a lot by program type. The primary type is the one the program is listed under.</p>
<table>
<thead><tr><th>Primary program type</th><th>Programs</th><th>Publish a commission model</th><th>Share</th></tr></thead>
<tbody>
<tr><td>Referral</td><td>102</td><td>89</td><td>87%</td></tr>
<tr><td>Reseller</td><td>92</td><td>49</td><td>53%</td></tr>
<tr><td>OEM or white label</td><td>8</td><td>4</td><td>50%</td></tr>
<tr><td>Consulting and implementation</td><td>192</td><td>83</td><td>43%</td></tr>
<tr><td>MSP</td><td>12</td><td>5</td><td>42%</td></tr>
<tr><td>Technology</td><td>216</td><td>53</td><td>25%</td></tr>
</tbody>
</table>
<p>Referral programs are built around one promise, a payment for an introduction, so the payment is the first thing they state. Technology programs are mostly about integrations and co-selling. Their economics are often agreed one partner at a time, which is a likely reason three in four say nothing. That is our reading of the numbers, not something the data proves.</p>
<p>For what each type does and needs beyond pay, see <a href="/post/types-of-b2b-partners-what-each-one-does-and-earns">types of B2B partners</a>.</p>
<h2>What are typical partner program commission rates?</h2>
<p>Only some programs state a percentage. Where they do, the picture is tighter than the ranges suggest.</p>
<table>
<thead><tr><th>Commission model</th><th>Programs stating a percentage</th><th>Median</th><th>Range</th></tr></thead>
<tbody>
<tr><td>Referral fee</td><td>37</td><td>20%</td><td>1.6% to 60%</td></tr>
<tr><td>Revenue share</td><td>15</td><td>20%</td><td>10% to 95%</td></tr>
<tr><td>Discount on resale</td><td>21</td><td>20%</td><td>0% to 40%</td></tr>
</tbody>
</table>
<p>Two cautions. The samples are small, and the 95% revenue share looks like an outlier, so use the medians and say "where published". Percentages were pulled from program descriptions by text search, so treat them as indicative, not exact.</p>
<h2>What does not publishing a commission cost a program?</h2>
<p>A partner deciding where to spend time compares programs. If one page says 20% and the next says nothing, the second one needs a call before it can be compared, and many partners will not make that call. The program that states its terms gets considered first.</p>
<p>Publishing does not mean giving up flexibility. A program can state a standard rate and say that larger partners can negotiate.</p>
<h2>How to read a partner program commission page</h2>
<ol>
<li>Find the model: referral fee, resale discount or revenue share.</li>
<li>Find the number, and what it applies to (first-year revenue, all revenue, one-time deals).</li>
<li>Check how long the payment lasts and when it is paid.</li>
<li>Look for tiers. 65% of programs in the directory have tiered benefits, so the rate you start at may not be the rate you can reach. See <a href="/glossary/partner-tiers">partner tiers</a>.</li>
<li>Check for deal registration. Only 13% of programs offer it, and it is what protects your commission when two partners reach the same customer. See <a href="/glossary/deal-registration">deal registration</a>.</li>
</ol>
<h2>Method and limits</h2>
<p>This article uses public information from the 622 published programs in the Partner2B directory, pulled on 22 November 2026. All programs are currently marked as not verified, so the figures describe what programs state publicly, not what they pay in practice. Commission data is mostly a label, not a number, and percentages are extracted from text. Region data is almost entirely "Global", so there is no regional comparison. The same method will be repeated each year so the numbers can be compared.</p>
<h2>FAQ</h2>
<h3>What are typical B2B partner program commission rates?</h3>
<p>Where programs state a percentage, the median is 20% across referral fees, revenue share and resale discounts. Individual programs range from under 2% to 60% for referral fees.</p>
<h3>Which type of partner program is most likely to publish its commission?</h3>
<p>Referral programs. 89 of 102 (87%) state how partners are paid.</p>
<h3>Why do so many technology partner programs not publish commission?</h3>
<p>Only 25% of technology programs state a model. Many of them are integration and co-selling arrangements where terms are agreed with each partner, so there is no standard rate to publish. That is an interpretation, not a finding.</p>
<h3>How should a vendor present commission on its program page?</h3>
<p>Name the model, give the rate or the range, say what it applies to and for how long, and say how tiers change it.</p>
<h3>Where can I compare partner program commissions?</h3>
<p>The <a href="/directory">Partner2B directory</a> lists 622 programs across 29 product categories, with commission models, tiers and features side by side. Vendors can <a href="/claim">claim a listing</a> for free and correct their terms.</p>$article$,
  true
);
commit;
