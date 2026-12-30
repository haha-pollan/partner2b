-- Publish: State of B2B partner programs 2026: what 1,625 list
-- Run once in the Supabase SQL editor. Re-running replaces the article with the same slug.
begin;
delete from articles where slug = 'state-of-b2b-partner-programs-2026-what-1625-list';
insert into articles (slug, title, published_at, description, content_html, published)
values (
  'state-of-b2b-partner-programs-2026-what-1625-list',
  'State of B2B partner programs 2026: what 1,625 list',
  '2026-12-30',
  'What 1,625 B2B partner programs list: types, commission models, tiers and benefits, from the Partner2B directory on 30 December 2026.',
  $article$<p><strong>TL;DR</strong> Most B2B partner programs recruit consulting and implementation partners, referral partners or resellers, and the least published fact is pay. Of 1,625 programs in the Partner2B directory with benefits filled in (30 December 2026), 707 (<mark>44%</mark>) state no commission model. Training is the most listed benefit (<mark>46%</mark>). Deal registration is listed by <mark>12%</mark>. Three tiers is the norm among programs that list tiers.</p>
<!--no-glance-->
<p class="byline">By Elena Zap, founder of Partner2B. Published 30 December 2026.</p>
<p>A <a href="/glossary/b2b-partner">B2B partner</a> program is a structured offer from a company that lets other businesses sell, refer, integrate with or service its product in return for pay, discounts, training and support. This report counts what programs publish on their own pages. It does not measure how well they work.</p>
<h2>Key findings</h2>
<p>Base: 1,625 published programs with benefits filled in, 30 December 2026, unless stated. Based on public information listed in the Partner2B directory.</p>
<table>
<thead><tr><th>Question</th><th>Answer</th><th>Base</th></tr></thead>
<tbody>
<tr><td>Largest partner type recruited</td><td><mark class="nm">Consulting and implementation</mark>, 459 programs (<mark>28%</mark>)</td><td>1,625</td></tr>
<tr><td>Recruit more than one kind of partner</td><td>1,487 of 2,131 (<mark>70%</mark>)</td><td>2,131 published</td></tr>
<tr><td>State no commission model</td><td>707 (<mark>44%</mark>)</td><td>1,625</td></tr>
<tr><td>List a referral fee</td><td>643 (<mark>40%</mark>)</td><td>1,625</td></tr>
<tr><td>List a discount on resale</td><td>326 (<mark>20%</mark>)</td><td>1,625</td></tr>
<tr><td>List training</td><td>743 (<mark>46%</mark>)</td><td>1,625</td></tr>
<tr><td>List deal registration</td><td>198 (<mark>12%</mark>)</td><td>1,625</td></tr>
<tr><td>Most common tier count, among programs with tiers</td><td>3 tiers, 416 of 936 (<mark>44%</mark>)</td><td>936</td></tr>
</tbody>
</table>
<h2>Which partners do programs recruit?</h2>
<p>Each program is classed by the main partner it is built for.</p>
<img loading="lazy" src="/articles/state-of-b2b-partner-programs-2026/by-type.png" alt="Bar chart of 1,625 partner programs by primary partner type: consulting and implementation 459 (28%), referral 438 (27%), reseller 353 (22%), technology 332 (20%), MSP 31 (2%), OEM or white label 12 (1%)" width="2400" height="1600">
<ul>
<li><mark class="nm">Consulting and implementation partners</mark>: 459 programs (<mark>28%</mark>). System integrators, consultancies and agencies that implement or support a vendor's product for customers.</li>
<li><mark class="nm">Referral partners</mark>: 438 (<mark>27%</mark>). Businesses and individuals who introduce leads and earn a fee.</li>
<li><mark class="nm">Resellers and VARs</mark>: 353 (<mark>22%</mark>). Partners who sell the product, often at a discount, and sometimes add their own services.</li>
<li><mark class="nm">Technology partners</mark>: 332 (<mark>20%</mark>). Software companies that integrate with the vendor's product.</li>
<li><mark class="nm">MSPs</mark>: 31 (<mark>2%</mark>). Providers that run customers' systems on an ongoing basis.</li>
<li><mark class="nm">OEM and white label partners</mark>: 12 (<mark>1%</mark>). Companies that embed or rebrand the product.</li>
</ul>
<p>Consulting and implementation partners lead because most vendors need people to implement and support what they sell.</p>
<p>The types overlap. 1,487 of 2,131 published programs (<mark>70%</mark>) recruit more than one kind of partner, so most vendors run several partner motions under one program. See <a href="/post/types-of-b2b-partners-what-each-one-does-and-earns">types of B2B partners</a> for what each one does and earns.</p>
<h2>How do programs pay partners?</h2>
<p>707 programs (<mark>44%</mark>) state no commission model. Among the rest, a referral fee is the most common model (643, <mark>40%</mark>), then discount on resale (326, <mark>20%</mark>) and revenue share (156, <mark>10%</mark>). A program can list more than one.</p>
<p>Pay is the least published fact in the directory, which is why partners often have to ask. For rates and how to read a commission page, see <a href="/post/b2b-partner-program-commission-rates">B2B partner program commission rates</a>.</p>
<h2>What do programs offer partners?</h2>
<img loading="lazy" src="/articles/state-of-b2b-partner-programs-2026/what-programs-list.png" alt="Bar chart of what 1,625 partner programs list: training 46%, tiered benefits 38%, partner portal 37%, co-marketing funds 26%, co-selling 16%, deal registration 12%, marketplace listing 11%, certification 10%" width="2400" height="1600">
<table>
<thead><tr><th>Benefit</th><th>Programs</th><th>Share</th></tr></thead>
<tbody>
<tr><td><mark class="nm">Training</mark></td><td>743</td><td><mark>46%</mark></td></tr>
<tr><td><mark class="nm">Tiered benefits</mark></td><td>619</td><td><mark>38%</mark></td></tr>
<tr><td><mark class="nm">Partner portal</mark></td><td>605</td><td><mark>37%</mark></td></tr>
<tr><td><mark class="nm">Co-marketing funds</mark></td><td>428</td><td><mark>26%</mark></td></tr>
<tr><td><mark class="nm">Co-selling</mark></td><td>259</td><td><mark>16%</mark></td></tr>
<tr><td><mark class="nm">Deal registration</mark></td><td>198</td><td><mark>12%</mark></td></tr>
<tr><td><mark class="nm">Marketplace listing</mark></td><td>185</td><td><mark>11%</mark></td></tr>
<tr><td><mark class="nm">Certification</mark></td><td>156</td><td><mark>10%</mark></td></tr>
</tbody>
</table>
<p>Training is the default. Protections for the partner's pipeline are rarer: only 1 in 8 programs lists deal registration. See <a href="/post/deal-registration-how-it-works-for-partner-programs">deal registration</a> for how it works.</p>
<h2>How many tiers do programs have?</h2>
<p>689 programs (<mark>42%</mark>) list no tiers. This reflects what the source pages say. Of the 936 that list tiers, 3 tiers is the norm (416, <mark>44%</mark>), followed by 4 tiers (178, <mark>19%</mark>) and 2 tiers (177, <mark>19%</mark>).</p>
<p>Names split into role names and level names. <mark class="nm">Technology Partner</mark> (135), <mark class="nm">Referral Partner</mark> (85), <mark class="nm">Technology Partners</mark> (54) and <mark class="nm">Reseller Partner</mark> (35) name a role. <mark class="nm">Gold</mark> (58), <mark class="nm">Silver</mark> (50), <mark class="nm">Platinum</mark> (26), <mark class="nm">Registered</mark> (24) and <mark class="nm">Bronze</mark> (21) name a level. See <a href="/post/partner-program-tiers-how-many-and-what-to-name-them">partner program tiers</a>.</p>
<h2>What to do next</h2>
<p>If you run a program: publish your pay model, because 44% of programs do not. List deal registration and a clear tier ladder. Check how a partner sees your program in the <a href="/directory">directory</a>. If partners sign and go quiet, see <a href="/post/why-do-partners-go-quiet-after-signing">why partners go quiet after signing</a>.</p>
<p>If you are choosing a program: compare pay, tiers and training side by side in the <a href="/directory">directory</a>, and ask any program that states no commission what it pays.</p>
<p>If you are building a program: start with the free <a href="/program-builder">Program builder</a>, and use <a href="/post/how-many-partners-do-you-need-to-hit-your-revenue-goal">how many partners you need</a> to size it.</p>
<h2>Method and limits</h2>
<p>Based on public information listed in the Partner2B directory on 30 December 2026. 2,131 programs are published; 1,625 have benefits filled in, and every percentage uses that base unless stated. The partner type split uses the primary type, and the directory files agencies under consulting and implementation. All programs carry "not verified" status. Counts differ from earlier Partner2B articles because the directory grew and was cleaned between them. This report counts what programs list, not how well they perform. The next edition will use the same method.</p>
<h2>FAQ</h2>
<h3>How many B2B partner programs are there?</h3>
<p>The Partner2B directory lists 2,131 published programs as of 30 December 2026. It is not every program in the world.</p>
<h3>Which partners do B2B programs recruit most often?</h3>
<p>Consulting and implementation partners (system integrators, consultancies and agencies), at 28% of the 1,625 programs with benefits filled in.</p>
<h3>What share of partner programs publish their commission?</h3>
<p>56%. The other 44% state no commission model.</p>
<h3>How many tiers does a partner program usually have?</h3>
<p>Three, among programs that list tiers (44% of 936).</p>
<h3>What benefits do partner programs offer most often?</h3>
<p>Training (46%), tiered benefits (38%) and a partner portal (37%).</p>
<h2>Sources</h2>
<ul>
<li>Partner2B directory, 30 December 2026: https://partner2b.com/directory</li>
<li>Partner2B, B2B partner (glossary): https://partner2b.com/glossary/b2b-partner</li>
</ul>
$article$,
  true
);
commit;
